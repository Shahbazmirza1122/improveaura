import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Loader2,
  Trash2,
  MessageCircle,
  Users,
  ListOrdered,
} from "lucide-react";
import {
  getSpiritualRequestsList,
  updateSpiritualRequestStatus,
  deleteSpiritualRequest,
  SpiritualSolutionRequest,
} from "../../services/spiritualRequestService";

export const SpiritualRequestManager: React.FC = () => {
  const [requests, setRequests] = useState<SpiritualSolutionRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "in_progress" | "resolved">("all");

  const loadData = async () => {
    setIsLoading(true);
    const data = await getSpiritualRequestsList();
    setRequests(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (id: string, newStatus: "pending" | "in_progress" | "resolved") => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
    await updateSpiritualRequestStatus(id, newStatus);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this request?")) return;
    setRequests((prev) => prev.filter((r) => r.id !== id));
    await deleteSpiritualRequest(id);
  };

  const filteredRequests = requests.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      r.fullName.toLowerCase().includes(q) ||
      (r.email || "").toLowerCase().includes(q) ||
      r.motherName.toLowerCase().includes(q) ||
      r.purpose.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* Top Banner / Header */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-spirit-50 border border-spirit-200 text-spirit-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles size={13} className="text-spirit-700" />
            <span>Spiritual Solution Requests</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Spiritual Request Manager
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Review and respond to personalized spiritual solution requests submitted from the website.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-gray-100 p-1.5 rounded-xl self-start md:self-auto border border-gray-200">
          <span className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-white text-gray-900 shadow-sm">
            <ListOrdered size={16} />
            <span>Requests ({requests.length})</span>
          </span>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">
              Total Requests
            </span>
            <span className="text-2xl font-bold text-spirit-900 font-mono mt-1 block">
              {requests.length}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-spirit-50 text-spirit-700 flex items-center justify-center shrink-0">
            <Users size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">
              Pending Review
            </span>
            <span className="text-2xl font-bold text-amber-600 font-mono mt-1 block">
              {pendingCount}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={22} />
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">
              Resolved
            </span>
            <span className="text-2xl font-bold text-emerald-600 font-mono mt-1 block">
              {requests.filter((r) => r.status === "resolved").length}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, mother's name, or purpose..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:border-spirit-700 transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-gray-500 font-medium flex items-center gap-1 shrink-0">
            <Filter size={14} /> Filter:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 outline-none focus:bg-white focus:border-spirit-700 cursor-pointer"
          >
            <option value="all">All Requests ({requests.length})</option>
            <option value="pending">Pending ({pendingCount})</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-2">
            <Loader2 className="animate-spin text-spirit-800" size={32} />
            <span className="text-sm">Loading requests...</span>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Sparkles size={40} className="mx-auto mb-2 text-gray-300" />
            <p className="text-sm font-bold text-gray-600">No spiritual solution requests found</p>
            <p className="text-xs text-gray-400 mt-1">
              When visitors submit a request from the blog page, their details will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Full Name &amp; Mother's Name</th>
                  <th className="py-3.5 px-4">Date of Birth</th>
                  <th className="py-3.5 px-4">Purpose</th>
                  <th className="py-3.5 px-4">Message</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-gray-900 block text-sm">{r.fullName}</span>
                      {r.email && <span className="text-gray-500 block mt-0.5">{r.email}</span>}
                      <span className="text-gray-500 block mt-0.5">Mother: {r.motherName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600">{r.dob}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block text-[10px] font-bold text-spirit-800 bg-spirit-50 border border-spirit-200 rounded-full px-2 py-0.5">
                        {r.purpose}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-gray-700 line-clamp-3">{r.message}</p>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 text-xs">
                      {new Date(r.createdAt).toLocaleDateString("en-GB")}
                      <br />
                      <span className="text-[10px] text-gray-400">
                        {new Date(r.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          r.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : r.status === "in_progress"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.status === "resolved" ? (
                          <CheckCircle2 size={12} />
                        ) : r.status === "in_progress" ? (
                          <MessageCircle size={12} />
                        ) : (
                          <Clock size={12} />
                        )}
                        <span className="capitalize">{r.status.replace("_", " ")}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {r.status !== "in_progress" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(r.id, "in_progress")}
                            title="Mark as In Progress"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <MessageCircle size={18} />
                          </button>
                        )}
                        {r.status !== "resolved" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(r.id, "resolved")}
                            title="Mark as Resolved"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          title="Delete Request"
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpiritualRequestManager;
