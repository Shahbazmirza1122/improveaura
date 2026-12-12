import React, { useState } from "react";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { AdminSession, adminApiFetch } from "../lib/adminAuth";

interface ChangePasswordFormProps {
  session: AdminSession;
  onSuccess?: () => void;
  onNotification?: (msg: string) => void;
}

export const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ session, onSuccess, onNotification }) => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setIsLoading(true);
    try {
      await adminApiFetch("/api/admin/change-password", {
        method: "POST",
        token: session.token,
        body: { currentPassword, newPassword },
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onNotification && onNotification("Password updated successfully.");
      onSuccess && onSuccess();
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Current Password</label>
        <input
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">New Password</label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Confirm New Password</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-sm py-3 px-6 rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        <span>{isLoading ? "Saving..." : "Update Password"}</span>
      </button>
    </form>
  );
};

export default ChangePasswordForm;
