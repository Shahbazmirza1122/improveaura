import React, { useState, useEffect } from "react";
import {
  Heart,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Eye,
  X,
  ExternalLink,
  MessageCircle,
  Save,
  Loader2,
  Smartphone,
  Landmark,
  CreditCard,
  Settings,
  ListOrdered,
  DollarSign,
  Users,
  Check,
} from "lucide-react";
import {
  getDonationsList,
  getDonationSettings,
  saveDonationSettings,
  updateDonationStatus,
  deleteDonation,
  DonationSubmission,
  DonationSettings,
  DEFAULT_DONATION_SETTINGS,
} from "../../services/donationService";

export const DonationManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"records" | "settings">("records");
  const [donations, setDonations] = useState<DonationSubmission[]>([]);
  const [settings, setSettings] = useState<DonationSettings>(DEFAULT_DONATION_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "verified" | "rejected">("all");
  const [selectedProofImg, setSelectedProofImg] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    const [donationsData, settingsData] = await Promise.all([
      getDonationsList(),
      getDonationSettings(),
    ]);
    setDonations(donationsData);
    setSettings(settingsData);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (id: string, newStatus: "pending" | "verified" | "rejected") => {
    setDonations((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d))
    );
    await updateDonationStatus(id, newStatus);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this donation record?")) return;
    setDonations((prev) => prev.filter((d) => d.id !== id));
    await deleteDonation(id);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setSaveSuccessMsg("");

    const success = await saveDonationSettings(settings);
    setIsSavingSettings(false);

    if (success) {
      setSaveSuccessMsg("Account numbers and payment settings saved successfully!");
      setTimeout(() => setSaveSuccessMsg(""), 4000);
    }
  };

  // Filtered donations
  const filteredDonations = donations.filter((d) => {
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      d.donorName.toLowerCase().includes(q) ||
      d.phone.toLowerCase().includes(q) ||
      (d.transactionId && d.transactionId.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  // Calculate statistics
  const totalVerifiedPKR = donations
    .filter((d) => d.status === "verified" && d.currency === "PKR")
    .reduce((sum, d) => sum + (parseFloat(String(d.amount)) || 0), 0);

  const totalVerifiedUSD = donations
    .filter((d) => d.status === "verified" && d.currency === "USD")
    .reduce((sum, d) => sum + (parseFloat(String(d.amount)) || 0), 0);

  const pendingCount = donations.filter((d) => d.status === "pending").length;

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* Top Banner / Header */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Heart size={13} className="fill-current text-emerald-600" />
            <span>Donations &amp; Sadaqah Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Donation Manager
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Track donor contributions, verify payment receipts, and manage donation accounts.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 bg-gray-100 p-1.5 rounded-xl self-start md:self-auto border border-gray-200">
          <button
            onClick={() => setActiveTab("records")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "records"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            <ListOrdered size={16} />
            <span>Donations List ({donations.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "settings"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            <Settings size={16} />
            <span>Account Settings</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════
          TAB 1: DONATIONS RECORDS
      ══════════════════════════════════════ */}
      {activeTab === "records" && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">
                  Verified Donations
                </span>
                <span className="text-2xl font-bold text-gray-900 font-mono mt-1 block">
                  Rs. {totalVerifiedPKR.toLocaleString()}
                  {totalVerifiedUSD > 0 && ` + $${totalVerifiedUSD.toLocaleString()}`}
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <DollarSign size={22} />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider block">
                  Pending Verifications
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
                  Total Donors
                </span>
                <span className="text-2xl font-bold text-spirit-900 font-mono mt-1 block">
                  {donations.length}
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-spirit-50 text-spirit-700 flex items-center justify-center shrink-0">
                <Users size={22} />
              </div>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-96">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by donor name, phone, or TRX ID..."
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
                <option value="all">All Donations ({donations.length})</option>
                <option value="pending">Pending Review ({pendingCount})</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Donations Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-2">
                <Loader2 className="animate-spin text-spirit-800" size={32} />
                <span className="text-sm">Loading donations...</span>
              </div>
            ) : filteredDonations.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                <Heart size={40} className="mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-bold text-gray-600">No donation records found</p>
                <p className="text-xs text-gray-400 mt-1">
                  When donors submit donations through the website, their details and receipts will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Donor Name &amp; Phone</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-4">Payment Method</th>
                      <th className="py-3.5 px-4">Receipt Proof</th>
                      <th className="py-3.5 px-4">Date &amp; Time</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredDonations.map((d) => (
                      <tr key={d.id} className="hover:bg-gray-50/70 transition">
                        {/* Donor Info */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-gray-900 block text-sm">{d.donorName}</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-gray-500">{d.phone}</span>
                            {d.phone && (
                              <a
                                href={`https://wa.me/${d.phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Chat on WhatsApp"
                                className="text-[#25D366] hover:opacity-80 transition"
                              >
                                <MessageCircle size={14} />
                              </a>
                            )}
                          </div>
                          {d.purpose && (
                            <span className="inline-block text-[10px] font-bold text-spirit-800 bg-spirit-50 border border-spirit-200 rounded-full px-2 py-0.5 mt-1">
                              {d.purpose}
                            </span>
                          )}
                          {d.transactionId && (
                            <span className="text-[11px] text-gray-400 font-mono block mt-0.5">
                              TRX: {d.transactionId}
                            </span>
                          )}
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold font-mono text-gray-900 text-sm">
                            {d.currency === "PKR" ? "Rs. " : "$"}
                            {typeof d.amount === "number" ? d.amount.toLocaleString() : d.amount}
                          </span>
                        </td>

                        {/* Method */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              d.paymentMethod === "jazzcash"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : d.paymentMethod === "easypaisa"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : d.paymentMethod === "bank"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                            }`}
                          >
                            {d.paymentMethod}
                          </span>
                        </td>

                        {/* Receipt Screenshot Preview */}
                        <td className="py-3.5 px-4">
                          {d.proofScreenshot ? (
                            <button
                              type="button"
                              onClick={() => setSelectedProofImg(d.proofScreenshot || null)}
                              className="group relative flex items-center gap-2 p-1 rounded-lg border border-gray-200 bg-white hover:border-spirit-700 hover:shadow-xs transition cursor-pointer"
                            >
                              <img
                                src={d.proofScreenshot}
                                alt="Receipt thumbnail"
                                className="w-9 h-9 object-cover rounded-md"
                              />
                              <span className="text-xs font-semibold text-spirit-800 group-hover:underline flex items-center gap-1 pr-2">
                                <Eye size={13} />
                                View
                              </span>
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400 italic">No Image</span>
                          )}
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-4 text-gray-600 text-xs">
                          {new Date(d.createdAt).toLocaleDateString("en-GB")}
                          <br />
                          <span className="text-[10px] text-gray-400">
                            {new Date(d.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              d.status === "verified"
                                ? "bg-emerald-100 text-emerald-800"
                                : d.status === "rejected"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {d.status === "verified" ? (
                              <CheckCircle2 size={12} />
                            ) : d.status === "rejected" ? (
                              <XCircle size={12} />
                            ) : (
                              <Clock size={12} />
                            )}
                            <span className="capitalize">{d.status}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {d.status !== "verified" && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(d.id, "verified")}
                                title="Mark as Verified"
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                              >
                                <CheckCircle2 size={18} />
                              </button>
                            )}
                            {d.status !== "rejected" && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(d.id, "rejected")}
                                title="Mark as Rejected"
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                              >
                                <XCircle size={18} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(d.id)}
                              title="Delete Record"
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
      )}

      {/* ══════════════════════════════════════
          TAB 2: PAYMENT SETTINGS (EDIT ACCOUNTS & NUMBERS)
      ══════════════════════════════════════ */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-200 space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Settings size={20} className="text-spirit-800" />
              Donation Accounts &amp; Payment Settings
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Configure the account numbers, titles, and payment methods shown to donors when clicking &quot;Donate Now&quot;.
            </p>
          </div>

          {saveSuccessMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. JazzCash Settings */}
            <div className="bg-red-50/40 border border-red-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-red-700 font-bold text-sm border-b border-red-200 pb-2">
                <Smartphone size={18} />
                <span>JazzCash Configuration</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  JazzCash Mobile Number:
                </label>
                <input
                  type="text"
                  required
                  value={settings.jazzcashNumber}
                  onChange={(e) => setSettings({ ...settings, jazzcashNumber: e.target.value })}
                  placeholder="0300 1234567"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-mono outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  JazzCash Account Title:
                </label>
                <input
                  type="text"
                  required
                  value={settings.jazzcashTitle}
                  onChange={(e) => setSettings({ ...settings, jazzcashTitle: e.target.value })}
                  placeholder="Improveaura"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Till ID (Optional):
                </label>
                <input
                  type="text"
                  value={settings.jazzcashTillId || ""}
                  onChange={(e) => setSettings({ ...settings, jazzcashTillId: e.target.value })}
                  placeholder="982408323"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-mono outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                />
              </div>
            </div>

            {/* 2. EasyPaisa Settings */}
            <div className="bg-emerald-50/40 border border-emerald-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm border-b border-emerald-200 pb-2">
                <Smartphone size={18} />
                <span>EasyPaisa Configuration</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  EasyPaisa Mobile Number:
                </label>
                <input
                  type="text"
                  required
                  value={settings.easypaisaNumber}
                  onChange={(e) => setSettings({ ...settings, easypaisaNumber: e.target.value })}
                  placeholder="0300 7654321"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-mono outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  EasyPaisa Account Title:
                </label>
                <input
                  type="text"
                  required
                  value={settings.easypaisaTitle}
                  onChange={(e) => setSettings({ ...settings, easypaisaTitle: e.target.value })}
                  placeholder="Improveaura"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* 3. Bank Account Settings */}
            <div className="bg-blue-50/40 border border-blue-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-blue-700 font-bold text-sm border-b border-blue-200 pb-2">
                <Landmark size={18} />
                <span>Bank Account Configuration</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Bank Name:
                </label>
                <input
                  type="text"
                  required
                  value={settings.bankName}
                  onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                  placeholder="Meezan Bank Limited"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Account Title:
                </label>
                <input
                  type="text"
                  required
                  value={settings.bankAccountTitle}
                  onChange={(e) => setSettings({ ...settings, bankAccountTitle: e.target.value })}
                  placeholder="Improveaura Trust"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  IBAN / Account Number:
                </label>
                <input
                  type="text"
                  required
                  value={settings.bankIban}
                  onChange={(e) => setSettings({ ...settings, bankIban: e.target.value })}
                  placeholder="PK00MEZN0000001234567890"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-mono outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* 4. WhatsApp & Card Support */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-gray-800 font-bold text-sm border-b border-gray-200 pb-2">
                <MessageCircle size={18} className="text-[#25D366]" />
                <span>WhatsApp Contact &amp; Card Options</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  WhatsApp Number for Receipt Verification (with country code):
                </label>
                <input
                  type="text"
                  required
                  value={settings.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  placeholder="923001234567"
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-mono outline-none focus:border-spirit-800 focus:ring-1 focus:ring-spirit-800"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.cardEnabled}
                    onChange={(e) => setSettings({ ...settings, cardEnabled: e.target.checked })}
                    className="w-4 h-4 accent-spirit-800 rounded"
                  />
                  <span className="text-xs font-semibold text-gray-800">
                    Enable Overseas Credit / Debit Card Option (International Donors)
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Donor Instructions &amp; Notes:
                </label>
                <textarea
                  rows={3}
                  value={settings.instructionsUrdu}
                  onChange={(e) => setSettings({ ...settings, instructionsUrdu: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-spirit-800 leading-relaxed"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold px-7 py-3 rounded-xl text-sm shadow-sm hover:shadow transition cursor-pointer"
            >
              {isSavingSettings ? (
                <>
                  <Loader2 className="animate-spin w-4 h-4" />
                  <span>Saving Settings...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Save Settings</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ══════════════════════════════════════
          LIGHTBOX MODAL FOR PAYMENT PROOF SCREENSHOT
      ══════════════════════════════════════ */}
      {selectedProofImg && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in font-sans">
          <div className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50">
              <span className="text-sm font-bold text-gray-900">
                Payment Proof Receipt
              </span>
              <button
                type="button"
                onClick={() => setSelectedProofImg(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-200/50 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-gray-100">
              <img
                src={selectedProofImg}
                alt="Full Payment Proof"
                className="max-h-[70vh] object-contain rounded-lg shadow-sm"
              />
            </div>
            <div className="p-3 bg-white border-t border-gray-100 flex justify-end">
              <a
                href={selectedProofImg}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition"
              >
                <ExternalLink size={14} />
                <span>Open in New Tab</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonationManager;
