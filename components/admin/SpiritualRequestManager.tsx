import React, { useState, useEffect } from "react";
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Loader2,
  Trash2,
  MessageCircle,
  Mail,
  History,
  Users,
  LucideIcon,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  getSpiritualRequestsList,
  updateSpiritualRequestStatus,
  SpiritualSolutionRequest,
} from "../../services/spiritualRequestService";
import { getAllFormLeads, setFormLeadStatus } from "../../services/formLeadCategoriesService";
import { getRequestBucket, RequestBucket, RequestBucketTab } from "../../lib/leadStatus";
import { RequestStatusTabs } from "./RequestStatusTabs";
import { RequestEmailModal } from "./RequestEmailModal";
import { EmailSentPopup } from "./EmailSentPopup";
import { EmailHistoryPopup } from "./EmailHistoryPopup";

// Overview used to show only `_spiritual_request_` rows (one single form —
// the "Spiritual Solution Request" popup on the Blog page) and nothing
// else, so it could sit at "0 results" even while every per-category tab
// (Dua, Prayer Requests, ...) had real data — because that data lives under
// a completely different posts.category (`_form_lead_`). This view now
// aggregates both sources into one list, which is what "Overview" should
// actually mean.
interface OverviewRow {
  id: string;
  source: "spiritual_request" | "form_lead";
  category: string;
  name: string;
  email: string;
  summary: string;
  createdAt: string;
  bucket: RequestBucket;
}

const getSpiritualRequestBucket = (r: SpiritualSolutionRequest): RequestBucket => {
  const explicit = r.status === "resolved" ? "approved" : r.status === "in_progress" ? "pending" : undefined;
  return getRequestBucket(r.createdAt, explicit);
};

const BUCKET_BADGE: Record<RequestBucket, { label: string; className: string; icon: LucideIcon }> = {
  new: { label: "New", className: "bg-indigo-100 text-indigo-800", icon: Sparkles },
  pending: { label: "Pending", className: "bg-amber-100 text-amber-800", icon: Clock },
  approved: { label: "Approved", className: "bg-emerald-100 text-emerald-800", icon: CheckCircle2 },
};

export const SpiritualRequestManager: React.FC = () => {
  const [rows, setRows] = useState<OverviewRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<RequestBucketTab>("all");
  const [emailTarget, setEmailTarget] = useState<OverviewRow | null>(null);
  const [sentPopupName, setSentPopupName] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<OverviewRow | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    const [spiritualRequests, formLeads] = await Promise.all([getSpiritualRequestsList(), getAllFormLeads()]);

    const fromSpiritual: OverviewRow[] = spiritualRequests.map((r) => ({
      id: r.id,
      source: "spiritual_request",
      category: "Spiritual Solution Request",
      name: r.fullName,
      email: r.email,
      summary: r.message || r.purpose,
      createdAt: r.createdAt,
      bucket: getSpiritualRequestBucket(r),
    }));

    const fromLeads: OverviewRow[] = formLeads.map((l) => ({
      id: l.id,
      source: "form_lead",
      category: l.category,
      name: l.name,
      email: l.email,
      summary: l.summary,
      createdAt: l.createdAt,
      bucket: l.bucket,
    }));

    const combined = [...fromSpiritual, ...fromLeads].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setRows(combined);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateRowBucket = (id: string, bucket: RequestBucket) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, bucket } : r)));
  };

  const handleMarkPending = async (row: OverviewRow) => {
    updateRowBucket(row.id, "pending");
    if (row.source === "spiritual_request") await updateSpiritualRequestStatus(row.id, "in_progress");
    else await setFormLeadStatus(row.id, "pending");
  };

  const handleMarkApproved = async (row: OverviewRow) => {
    updateRowBucket(row.id, "approved");
    if (row.source === "spiritual_request") await updateSpiritualRequestStatus(row.id, "resolved");
    else await setFormLeadStatus(row.id, "approved");
  };

  const handleDelete = async (row: OverviewRow) => {
    if (!window.confirm("Are you sure you want to permanently delete this request?")) return;
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    try {
      await supabase.from("posts").delete().eq("id", row.id);
    } catch (e) {
      console.warn("Failed to delete request", e);
    }
  };

  const counts: Record<RequestBucketTab, number> = { new: 0, all: rows.length, pending: 0, approved: 0 };
  rows.forEach((r) => {
    counts[r.bucket]++;
  });

  const filteredRows = rows.filter((r) => {
    const matchesTab = activeTab === "all" || r.bucket === activeTab;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* Top Banner / Header */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-spirit-50 border border-spirit-200 text-spirit-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles size={13} className="text-spirit-700" />
            <span>Spiritual Requests</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Spiritual Request Manager
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Every spiritual request submitted from the site, across every form, in one place.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-gray-100 p-1.5 rounded-xl self-start md:self-auto border border-gray-200">
          <span className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-white text-gray-900 shadow-sm">
            <Users size={16} />
            <span>Requests ({rows.length})</span>
          </span>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">
              Total Requests
            </span>
            <span className="text-2xl font-bold text-spirit-900 font-mono mt-1 block">{rows.length}</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-spirit-50 text-spirit-700 flex items-center justify-center shrink-0">
            <Users size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">New</span>
            <span className="text-2xl font-bold text-indigo-600 font-mono mt-1 block">{counts.new}</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">Pending</span>
            <span className="text-2xl font-bold text-amber-600 font-mono mt-1 block">{counts.pending}</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">Approved</span>
            <span className="text-2xl font-bold text-emerald-600 font-mono mt-1 block">{counts.approved}</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      <RequestStatusTabs
        active={activeTab}
        onChange={setActiveTab}
        counts={counts}
        search={{
          value: searchQuery,
          onChange: setSearchQuery,
          placeholder: "Search by name, email, category, or message...",
        }}
      />

      {/* Requests Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-2">
            <Loader2 className="animate-spin text-spirit-800" size={32} />
            <span className="text-sm">Loading requests...</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Sparkles size={40} className="mx-auto mb-2 text-gray-300" />
            <p className="text-sm font-bold text-gray-600">No spiritual requests found</p>
            <p className="text-xs text-gray-400 mt-1">
              When visitors submit any spiritual request form on the site, it'll appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-auto max-h-[70vh]">
            <table className="w-full text-left text-xs">
              {/* Sticky header: position:sticky lives on each <th> (not
                  <tr>/<thead>) since that's the only form browsers support
                  reliably inside a table, and it sticks to the top of this
                  div's own scrollport — which only works because this div
                  itself scrolls (max-h + overflow-auto). Plain overflow-x-auto
                  silently breaks sticky here, since it forces overflow-y to
                  "auto" too, handing stickiness to this div instead of the
                  page's scroller. */}
              <thead className="text-gray-500 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 py-2 px-2.5">Category</th>
                  <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 py-2 px-2.5">Name &amp; Email</th>
                  <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 py-2 px-2.5">Details</th>
                  <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 py-2 px-2.5">Date &amp; Time</th>
                  <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 py-2 px-2.5">Status</th>
                  <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 py-2 px-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRows.map((r) => {
                  const badge = BUCKET_BADGE[r.bucket];
                  const BadgeIcon = badge.icon;
                  return (
                    <tr key={r.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-2 px-2.5">
                        <span className="inline-block text-[10px] font-bold text-spirit-800 bg-spirit-50 border border-spirit-200 rounded-full px-2 py-0.5 whitespace-nowrap">
                          {r.category === "IsmeAzam" ? "Ism-e-Azam" : r.category}
                        </span>
                      </td>
                      <td className="py-2 px-2.5">
                        <span className="font-bold text-gray-900 block text-sm">{r.name}</span>
                        {r.email && <span className="text-gray-500 block mt-0.5">{r.email}</span>}
                      </td>
                      <td className="py-2 px-2.5 max-w-[220px]">
                        <p className="text-gray-700 line-clamp-3">{r.summary || "-"}</p>
                      </td>
                      <td className="py-2 px-2.5 text-gray-600 text-xs whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString("en-GB")}
                        <br />
                        <span className="text-[10px] text-gray-400">
                          {new Date(r.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.className}`}
                        >
                          <BadgeIcon size={12} />
                          <span>{badge.label}</span>
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setEmailTarget(r)}
                            title="Email this requester"
                            className="p-1.5 rounded-lg text-spirit-700 hover:bg-spirit-50 transition cursor-pointer"
                          >
                            <Mail size={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(r)}
                            title="View email history"
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition cursor-pointer"
                          >
                            <History size={18} />
                          </button>
                          {r.bucket !== "pending" && (
                            <button
                              type="button"
                              onClick={() => handleMarkPending(r)}
                              title="Mark as Pending"
                              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                            >
                              <MessageCircle size={18} />
                            </button>
                          )}
                          {r.bucket !== "approved" && (
                            <button
                              type="button"
                              onClick={() => handleMarkApproved(r)}
                              title="Mark as Approved"
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                            >
                              <CheckCircle2 size={18} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            title="Delete Request"
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RequestEmailModal
        isOpen={!!emailTarget}
        onClose={() => setEmailTarget(null)}
        onSent={() => {
          if (emailTarget) {
            handleMarkApproved(emailTarget);
            setSentPopupName(emailTarget.name);
          }
        }}
        recipientName={emailTarget?.name || ""}
        recipientEmail={emailTarget?.email || ""}
      />

      <EmailSentPopup recipientName={sentPopupName} onClose={() => setSentPopupName(null)} />

      <EmailHistoryPopup
        isOpen={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        recipientName={historyTarget?.name || ""}
        recipientEmail={historyTarget?.email || ""}
      />
    </div>
  );
};

export default SpiritualRequestManager;
