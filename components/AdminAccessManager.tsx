import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Pencil,
  Ban,
  RotateCcw,
  X,
  Check,
  Copy,
  Crown,
  Loader2,
  AlertCircle,
  Mail,
} from "lucide-react";
import { sendCustomEmail } from "../services/sheetService";
import { ADMIN_TAB_OPTIONS, ADMIN_USERS_TABLE_SQL, AdminSession, adminApiFetch } from "../lib/adminAuth";

interface AdminUserRow {
  id: string;
  email: string;
  is_owner: boolean;
  full_access: boolean;
  permissions: string[];
  status: "active" | "disabled";
  created_at: string;
}

interface AdminAccessManagerProps {
  session: AdminSession;
  onNotification?: (msg: string) => void;
}

const emptyInvite = { email: "", fullAccess: true, permissions: [] as string[] };

export const AdminAccessManager: React.FC<AdminAccessManagerProps> = ({ session, onNotification }) => {
  const [admins, setAdmins] = useState<AdminUserRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState(emptyInvite);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  const [lastInvite, setLastInvite] = useState<{ email: string; tempPassword: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyInvite);
  const [deleteConfirm, setDeleteConfirm] = useState<AdminUserRow | null>(null);

  const notify = (msg: string) => onNotification && onNotification(msg);

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    setIsLoading(true);
    try {
      const data = await adminApiFetch("/api/admin/users", { token: session.token });
      setTableMissing(false);
      setAdmins(data.admins || []);
    } catch (e: any) {
      const missing = String(e?.message || "").includes("does not exist");
      setTableMissing(missing);
      if (!missing) console.warn("Failed to load admin users:", e);
      setAdmins([]);
    } finally {
      setIsLoading(false);
    }
  };

  const copySql = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_USERS_TABLE_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {}
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteForm.email.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setInviteError("Enter a valid email address.");
      return;
    }
    if (admins.some((a) => a.email.toLowerCase() === email)) {
      setInviteError("An admin with this email already exists.");
      return;
    }
    if (!inviteForm.fullAccess && inviteForm.permissions.length === 0) {
      setInviteError("Pick at least one tab, or switch on Full Access.");
      return;
    }
    setInviteError(null);
    setIsInviting(true);
    try {
      const result = await adminApiFetch("/api/admin/users", {
        method: "POST",
        token: session.token,
        body: { email, fullAccess: inviteForm.fullAccess, permissions: inviteForm.permissions },
      });
      const tempPassword = result.tempPassword as string;

      const loginUrl = `${window.location.origin}/admin`;
      await sendCustomEmail(
        [email],
        "You've been added as an admin — Improveaura",
        `<p>As-salamu alaykum,</p>
         <p>You've been given admin access to the Improveaura dashboard.</p>
         <p><strong>Login page:</strong> <a href="${loginUrl}">${loginUrl}</a><br/>
         <strong>Email:</strong> ${email}<br/>
         <strong>Temporary password:</strong> ${tempPassword}</p>
         <p>Please log in and change your password as soon as possible.</p>`,
      );

      setLastInvite({ email, tempPassword });
      setInviteForm(emptyInvite);
      setIsInviteOpen(false);
      await loadAdmins();
      notify(`Admin account created for ${email}.`);
    } catch (err: any) {
      setInviteError(err.message || "Something went wrong.");
    } finally {
      setIsInviting(false);
    }
  };

  const openEdit = (admin: AdminUserRow) => {
    setEditingId(admin.id);
    setEditForm({ email: admin.email, fullAccess: admin.full_access, permissions: admin.permissions });
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    if (!editForm.fullAccess && editForm.permissions.length === 0) {
      notify("Pick at least one tab, or switch on Full Access.");
      return;
    }
    try {
      await adminApiFetch(`/api/admin/users/${editingId}`, {
        method: "PATCH",
        token: session.token,
        body: { fullAccess: editForm.fullAccess, permissions: editForm.permissions },
      });
      setEditingId(null);
      await loadAdmins();
      notify("Admin access updated.");
    } catch (e: any) {
      notify("Failed to update access: " + (e.message || "Something went wrong."));
    }
  };

  const toggleStatus = async (admin: AdminUserRow) => {
    try {
      await adminApiFetch(`/api/admin/users/${admin.id}/status`, { method: "PATCH", token: session.token });
      await loadAdmins();
      notify(
        admin.status === "active" ? `${admin.email} has been disabled.` : `${admin.email} has been re-enabled.`,
      );
    } catch (e: any) {
      notify("Failed to update status: " + (e.message || "Something went wrong."));
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await adminApiFetch(`/api/admin/users/${deleteConfirm.id}`, { method: "DELETE", token: session.token });
      notify(`Removed ${deleteConfirm.email}.`);
      await loadAdmins();
    } catch (e: any) {
      notify("Failed to remove admin: " + (e.message || "Something went wrong."));
    }
    setDeleteConfirm(null);
  };

  if (tableMissing) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-amber-200 shadow-sm p-8 text-center">
        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-xl font-serif font-bold text-gray-800 mb-2">One-time setup needed</h2>
        <p className="text-sm text-gray-500 mb-5">
          The <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">admin_users</code> table doesn't exist yet.
          Paste this into your Supabase SQL editor once, then reload this page.
        </p>
        <div className="relative text-left">
          <pre className="bg-gray-900 text-emerald-300 text-[11px] rounded-xl p-4 overflow-x-auto whitespace-pre-wrap">
            {ADMIN_USERS_TABLE_SQL}
          </pre>
          <button
            onClick={copySql}
            className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"
          >
            <Copy size={13} /> {sqlCopied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5 text-spirit-700" />
            </span>
            <div>
              <h1 className="text-2xl font-serif font-bold text-gray-900">Admin Access</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Invite other admins by email and choose exactly which tabs they can see.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setInviteForm(emptyInvite);
              setInviteError(null);
              setIsInviteOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-sm transition shrink-0"
          >
            <UserPlus size={16} />
            <span>Invite Admin</span>
          </button>
        </div>

        {lastInvite && (
          <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex flex-col gap-1">
            <p className="font-bold flex items-center gap-1.5">
              <Mail size={14} /> Invite sent to {lastInvite.email}
            </p>
            <p className="text-xs">
              If the email doesn't arrive, share this temporary password manually:{" "}
              <code className="bg-white px-1.5 py-0.5 rounded border border-emerald-200 font-bold">
                {lastInvite.tempPassword}
              </code>
            </p>
          </div>
        )}

        <div className="mt-5">
          {isLoading ? (
            <div className="py-10 flex justify-center text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] font-bold uppercase text-gray-400 border-b border-gray-100">
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Access</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <tr key={admin.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-3 pr-4 font-medium text-gray-800">{admin.email}</td>
                      <td className="py-3 pr-4">
                        {admin.is_owner ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Crown size={11} /> Owner
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                            Admin
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-gray-600">
                        {admin.is_owner || admin.full_access
                          ? "Full Access"
                          : admin.permissions.length > 0
                            ? `${admin.permissions.length} tab${admin.permissions.length > 1 ? "s" : ""}`
                            : "No access yet"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            admin.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-gray-100 text-gray-500 border border-gray-200"
                          }`}
                        >
                          {admin.status === "active" ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        {!admin.is_owner && (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(admin)}
                              title="Edit access"
                              className="p-1.5 text-gray-400 hover:text-spirit-900 hover:bg-slate-100 rounded-lg transition"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleStatus(admin)}
                              title={admin.status === "active" ? "Disable" : "Re-enable"}
                              className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                            >
                              {admin.status === "active" ? <Ban size={15} /> : <RotateCcw size={15} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(admin)}
                              title="Remove"
                              className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {admins.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400 text-sm">
                        No admin accounts yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsInviteOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full shadow-2xl border border-spirit-200 z-10 p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <h3 className="font-serif font-bold text-xl text-spirit-950">Invite Admin</h3>
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-5">
              {inviteError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{inviteError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email *</label>
                <input
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                  placeholder="teammate@example.com"
                />
              </div>

              <PermissionPicker form={inviteForm} setForm={setInviteForm} />

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isInviting}
                  className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isInviting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  <span>{isInviting ? "Creating..." : "Create Admin"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Access Modal */}
      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setEditingId(null)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full shadow-2xl border border-spirit-200 z-10 p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <h3 className="font-serif font-bold text-xl text-spirit-950">Edit Access — {editForm.email}</h3>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-5">
              <PermissionPicker form={editForm} setForm={setEditForm} />
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2"
                >
                  <Check size={16} /> Save Access
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-2xl max-w-sm w-full shadow-2xl z-10 p-6 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="font-bold text-gray-900 mb-1">Remove this admin?</h3>
            <p className="text-sm text-gray-500 mb-6">
              <strong>{deleteConfirm.email}</strong> will immediately lose access to the admin panel.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 transition"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PermissionPicker: React.FC<{
  form: typeof emptyInvite;
  setForm: (f: typeof emptyInvite) => void;
}> = ({ form, setForm }) => (
  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
    <label className="flex items-center justify-between cursor-pointer">
      <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Full Access (all tabs)</span>
      <input
        type="checkbox"
        checked={form.fullAccess}
        onChange={(e) => setForm({ ...form, fullAccess: e.target.checked })}
        className="w-4 h-4 rounded text-spirit-600 focus:ring-spirit-500"
      />
    </label>

    {!form.fullAccess && (
      <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl bg-white p-2 space-y-0.5">
        {ADMIN_TAB_OPTIONS.map((opt) => (
          <label
            key={opt.key}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={form.permissions.includes(opt.key)}
              onChange={() =>
                setForm({
                  ...form,
                  permissions: form.permissions.includes(opt.key)
                    ? form.permissions.filter((p) => p !== opt.key)
                    : [...form.permissions, opt.key],
                })
              }
              className="w-3.5 h-3.5 rounded text-spirit-600 focus:ring-spirit-500"
            />
            <span className="text-xs text-slate-700">{opt.label}</span>
          </label>
        ))}
      </div>
    )}
  </div>
);

export default AdminAccessManager;
