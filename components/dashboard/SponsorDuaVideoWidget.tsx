import React, { useState } from 'react';
import {
  Play,
  Share2,
  Download,
  Megaphone,
  TrendingUp,
  Users,
  Eye,
  CheckCircle2,
  Copy,
  ExternalLink,
  X,
  FileText,
  Video,
  FileCode,
  Sparkles,
  FolderArchive,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const SponsorDuaVideoWidget: React.FC = () => {
  const { user } = useAuth();
  const userName = user?.name || 'Taibe Javed';
  const userRef = user?.id ? user.id.slice(0, 8) : 'taibe123';
  const referralLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://www.improveaura.com'}/dua?ref=${userRef}`;

  const [selectedAmount, setSelectedAmount] = useState<number>(500);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isCustom, setIsCustom] = useState(false);
  
  // Real-time Impact Stats State (Persisted per user)
  const [impactStats, setImpactStats] = useState(() => {
    try {
      const saved = localStorage.getItem(`dua_ad_impact_${userRef}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { clicks: 1200, entries: 350, reach: 15000 };
  });

  const updateStats = (clicksDelta: number, entriesDelta: number, reachDelta: number) => {
    setImpactStats((prev: any) => {
      const next = {
        clicks: (prev?.clicks || 0) + clicksDelta,
        entries: (prev?.entries || 0) + entriesDelta,
        reach: (prev?.reach || 0) + reachDelta,
      };
      try {
        localStorage.setItem(`dua_ad_impact_${userRef}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Modals state
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [isSponsorModalOpen, setIsSponsorModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sponsorSuccess, setSponsorSuccess] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    updateStats(1, 0, 15);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSponsorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSponsorSuccess(true);
    const amount = isCustom ? (parseInt(customAmount, 10) || 500) : selectedAmount;
    const addedClicks = Math.floor(amount * 2.4);
    const addedEntries = Math.floor(amount * 0.7);
    const addedReach = amount * 30;
    updateStats(addedClicks, addedEntries, addedReach);
    setTimeout(() => {
      setSponsorSuccess(false);
      setIsSponsorModalOpen(false);
    }, 2500);
  };

  return (
    <div className="space-y-4">
      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6 relative overflow-hidden">
        {/* Soft background glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-accent-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col xl:flex-row items-start gap-5 lg:gap-6">
          {/* Video Thumbnail */}
          <div className="w-full xl:w-[280px] shrink-0">
            <div
              onClick={() => setIsVideoModalOpen(true)}
              className="relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-spirit-950 via-spirit-900 to-accent-950 border border-accent-400/30 shadow-md cursor-pointer group"
            >
              <div className="absolute inset-0 bg-cover bg-center opacity-60 group-hover:scale-105 transition-transform duration-500"
                   style={{ backgroundImage: `url('/hero-banner.jpg')` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/60" />
              
              <div className="relative h-full flex flex-col justify-between p-3.5 text-center items-center">
                <span className="text-accent-300 font-serif text-[11px] tracking-wider">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </span>

                <div className="w-12 h-12 rounded-full bg-accent-500 group-hover:bg-accent-400 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                  <Play size={20} className="ml-0.5 fill-white" />
                </div>

                <div>
                  <p className="text-white font-serif font-bold text-xs sm:text-sm drop-shadow">
                    Friday Sacred Dua Submission
                  </p>
                  <span className="text-[9px] text-accent-200 font-sans uppercase tracking-wider">
                    Click to Preview HD Video
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Details & Amount Selection */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-accent-50 text-accent-700 border border-accent-200">
                <Sparkles size={11} className="text-accent-600" />
                Sadaqah Jariyah
              </span>
            </div>
            <h3 className="font-serif font-bold text-xl sm:text-2xl text-spirit-900 leading-tight">
              Sponsor or Share a Dua Video
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1 mb-3.5">
              Immersive high-quality 'Dua Video Sponsorship' and a Video Thumbnail to preview. Help share sacred Friday prayers across the globe.
            </p>

            {/* Amount Selector */}
            <div>
              <p className="text-[11px] font-sans font-bold uppercase tracking-wider text-slate-400 mb-2">
                Select Sponsorship Amount:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {[200, 500, 1000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(amt);
                      setIsCustom(false);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      !isCustom && selectedAmount === amt
                        ? 'bg-accent-600 text-white shadow-sm ring-2 ring-accent-400/40'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    Rs. {amt.toLocaleString()}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setIsCustom(true)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    isCustom
                      ? 'bg-accent-600 text-white shadow-sm ring-2 ring-accent-400/40'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  Custom
                </button>
                {isCustom && (
                  <input
                    type="number"
                    min="100"
                    placeholder="Enter Rs."
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-28 px-2.5 py-1.5 border border-accent-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-accent-500"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 3 Action Buttons — Full Width Row Across Card */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400 mb-2">
            Choose Your Action:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {/* 1. Sponsor an Ad */}
            <button
              type="button"
              onClick={() => setIsSponsorModalOpen(true)}
              className="group flex items-center gap-3 p-3 rounded-xl bg-accent-600 hover:bg-accent-500 text-white shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer text-left border border-accent-500"
            >
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Megaphone size={17} className="text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs sm:text-sm text-white leading-tight">Sponsor an Ad</div>
                <span className="text-[10px] text-accent-100 font-normal block truncate mt-0.5">
                  Let our Team Run it
                </span>
              </div>
            </button>

            {/* 2. Download Video for Ad / Share Kit */}
            <button
              type="button"
              onClick={() => setIsDownloadModalOpen(true)}
              className="group flex items-center gap-3 p-3 rounded-xl bg-spirit-900 hover:bg-spirit-800 text-white shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer text-left border border-spirit-700"
            >
              <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Download size={17} className="text-accent-300" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs sm:text-sm text-white leading-tight">Download Share Kit</div>
                <span className="text-[10px] text-slate-300 font-normal block truncate mt-0.5">
                  HD Video + Guide + Link
                </span>
              </div>
            </button>

            {/* 3. Share Directly */}
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="group flex items-center gap-3 p-3 rounded-xl bg-white hover:bg-slate-50 text-spirit-900 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer text-left border border-slate-200 hover:border-accent-400"
            >
              <div className="w-9 h-9 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform border border-accent-100">
                <Share2 size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs sm:text-sm text-spirit-900 leading-tight">Share Directly</div>
                <span className="text-[10px] text-slate-500 font-normal block truncate mt-0.5">
                  Get 1-Click Referral Link
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Real-time Impact Tracker */}
        <div className="mt-4 pt-3.5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="font-sans font-bold text-xs text-spirit-900 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 bg-accent-500 rounded-full animate-ping" />
              Dua Ad Impact Tracker <span className="text-slate-400 font-normal lowercase">(live stats)</span>
            </h4>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Live
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="bg-spirit-50/60 border border-spirit-200/60 rounded-xl p-3 flex items-center gap-3 shadow-xs hover:shadow-sm transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-accent-100 text-accent-700 flex items-center justify-center shrink-0">
                <TrendingUp size={18} />
              </div>
              <div>
                <p className="text-lg font-black text-spirit-900 leading-none">
                  {impactStats.clicks.toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Total Clicks</p>
              </div>
            </div>

            <div className="bg-spirit-50/60 border border-spirit-200/60 rounded-xl p-3 flex items-center gap-3 shadow-xs hover:shadow-sm transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <Users size={18} />
              </div>
              <div>
                <p className="text-lg font-black text-spirit-900 leading-none">
                  {impactStats.entries.toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Dua Entries</p>
              </div>
            </div>

            <div className="bg-spirit-50/60 border border-spirit-200/60 rounded-xl p-3 flex items-center gap-3 shadow-xs hover:shadow-sm transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-accent-100 text-accent-700 flex items-center justify-center shrink-0">
                <Eye size={18} />
              </div>
              <div>
                <p className="text-lg font-black text-spirit-900 leading-none">
                  {impactStats.reach.toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Global Reach</p>
              </div>
            </div>
          </div>
        </div>

        {/* Motivational Banner at Bottom */}
        <div className="mt-3.5 rounded-xl bg-gradient-to-r from-spirit-900 via-spirit-800 to-accent-800 text-white p-3 sm:p-3.5 flex items-center gap-3 shadow-md border border-white/10">
          {/* Profile Name 1st Letter Avatar */}
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-accent-500 text-white font-extrabold flex items-center justify-center text-base sm:text-lg border border-white/60 shrink-0 shadow-xs select-none">
            {userName ? userName.trim().charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="min-w-0">
            <h5 className="font-serif font-bold text-sm sm:text-base text-white leading-tight">
              Neki Phailayein, {userName}!
            </h5>
            <p className="text-[11px] text-white/80 mt-0.5 leading-tight">
              Aik Dua Phailane se Hazaaron Dilon tak sukoon pohanchta hai.
            </p>
          </div>
        </div>
      </div>

      {/* ── MODAL 1: Video Preview ────────────────────────────────────────── */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-2xl bg-slate-900 rounded-2xl overflow-hidden border border-amber-400/30 shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsVideoModalOpen(false)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/40 cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="aspect-video bg-black flex items-center justify-center relative">
              <img src="/hero-banner.jpg" alt="Video cover" className="w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center p-6 bg-black/40">
                <div className="w-16 h-16 rounded-full bg-accent-500 text-white flex items-center justify-center mb-3 shadow-xl animate-pulse">
                  <Play size={28} className="ml-1 fill-white" />
                </div>
                <p className="font-serif text-xl font-bold">Friday Sacred Dua Video</p>
                <p className="text-xs text-slate-300 mt-1 max-w-md">
                  This HD video is ready to be sponsored on social media or downloaded with your personal referral tag.
                </p>
              </div>
            </div>
            <div className="p-4 bg-spirit-950 flex flex-wrap justify-end gap-3 border-t border-white/10">
              <button
                onClick={() => {
                  setIsVideoModalOpen(false);
                  setIsShareModalOpen(true);
                }}
                className="px-5 py-2 rounded-xl bg-accent-600 text-white text-sm font-bold hover:bg-accent-500 cursor-pointer shadow-md"
              >
                Share Video
              </button>
              <button
                onClick={() => {
                  setIsVideoModalOpen(false);
                  setIsDownloadModalOpen(true);
                }}
                className="px-5 py-2 rounded-xl bg-spirit-900 text-white border border-spirit-700 text-sm font-bold hover:bg-spirit-800 cursor-pointer shadow-md"
              >
                Download Kit (.ZIP)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: 1-Click Social Share (Image 2 - Left) ────────────────── */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsShareModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="p-6 sm:p-7">
              <h3 className="font-serif font-bold text-xl text-slate-900 mb-1">
                1. Share Directly
              </h3>
              <p className="text-xs text-slate-500 mb-5 font-medium">
                (1-Click Social Share with your tracking tag)
              </p>

              <div className="space-y-3">
                {/* WhatsApp */}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Assalam o Alaikum! Friday Sacred Dua mein shamil hon aur dua darj karein: ${referralLink}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => updateStats(3, 1, 45)}
                  className="flex items-center gap-3 w-full py-3.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-sm shadow-md transition-all duration-200 transform hover:-translate-y-0.5 active:scale-95"
                >
                  <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.668-.699c.969.585 1.758.884 2.79.885 3.18 0 5.767-2.587 5.768-5.766.001-3.182-2.585-5.771-5.766-5.771zm3.391 8.232c-.145.408-.847.781-1.185.83-.339.05-.776.071-2.251-.539-1.884-.779-3.085-2.709-3.18-2.834-.093-.127-.768-1.023-.768-1.95 0-.929.487-1.385.66-1.574.175-.189.382-.236.509-.236.128 0 .255.002.366.007.119.006.277-.045.433.33.16.387.55 1.343.598 1.441.048.098.081.213.016.342-.064.129-.096.21-.191.322-.096.113-.203.252-.29.338-.096.096-.197.2-.085.393.112.193.498.822 1.069 1.331.735.656 1.355.86 1.548.956.193.096.305.08.418-.049.112-.128.481-.561.61-.754.128-.193.256-.16.433-.096.176.064 1.119.528 1.311.624.193.097.321.145.369.225.048.08.048.467-.097.875zM12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.98-1.397A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18c-1.634 0-3.149-.496-4.412-1.351l-.317-.215-2.964.832.838-2.889-.234-.336A7.954 7.954 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z" />
                  </svg>
                  <span>Share on WhatsApp</span>
                </a>

                {/* Facebook */}
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => updateStats(5, 2, 80)}
                  className="flex items-center gap-3 w-full py-3.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-sm shadow-md transition-all duration-200 transform hover:-translate-y-0.5 active:scale-95"
                >
                  <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  <span>Post to Facebook</span>
                </a>

                {/* Instagram / Copy info */}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-3 w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] hover:opacity-95 text-white font-bold text-sm shadow-md transition-all duration-200 transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                >
                  <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                  <span>Send via Instagram (Copy Link)</span>
                </button>

                {/* Copy Link */}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center justify-center gap-2.5 w-full py-3.5 px-4 rounded-xl border-2 border-slate-300 hover:border-slate-400 text-slate-800 font-bold text-sm transition-all cursor-pointer bg-slate-50 hover:bg-slate-100"
                >
                  <Copy size={18} className="text-slate-600" />
                  <span>{copied ? 'Link Copied to Clipboard!' : 'Copy Link'}</span>
                </button>
              </div>

              {/* Custom Referral Link Box */}
              <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[11px] font-sans font-bold uppercase text-slate-500 block mb-1">
                  Custom Referral Link:
                </span>
                <span className="text-xs font-mono font-semibold text-spirit-900 break-all select-all">
                  {referralLink}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Download Share Kit Folder (Image 2 - Right) ──────────── */}
      {isDownloadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsDownloadModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="p-6 sm:p-8">
              <h3 className="font-serif font-bold text-xl text-spirit-900 mb-1">
                2. Downloaded Share Kit Folder
              </h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">
                (Complete ZIP Contents ready for Facebook, TikTok &amp; WhatsApp Status)
              </p>

              {/* Folder Mockup */}
              <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-5 sm:p-6 mb-6 relative">
                <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-200">
                  <div className="w-8 h-8 rounded-lg bg-accent-100 text-accent-700 flex items-center justify-center shrink-0">
                    <FolderArchive size={20} />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-sm text-spirit-900 block truncate">
                      Dua_Campaign_Kit_{userRef}.zip
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      Archive file &bull; 3 files ready to post
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* File 1: Video */}
                  <div className="p-4 bg-white rounded-xl border border-slate-200/90 shadow-sm flex flex-col items-center text-center hover:border-accent-300 transition-colors">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3 shrink-0">
                      <Video size={22} />
                    </div>
                    <span className="text-xs font-bold text-spirit-900 leading-snug break-words max-w-full mb-1">
                      Friday Dua Video
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 break-all mb-1.5">
                      .mp4
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold">1080p Full HD</span>
                  </div>

                  {/* File 2: Text Caption */}
                  <div className="p-4 bg-white rounded-xl border border-slate-200/90 shadow-sm flex flex-col items-center text-center hover:border-accent-300 transition-colors">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 shrink-0">
                      <FileText size={22} />
                    </div>
                    <span className="text-xs font-bold text-spirit-900 leading-snug break-words max-w-full mb-1">
                      Ad Caption &amp; Tags
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 break-all mb-1.5">
                      .txt
                    </span>
                    <span className="text-[10px] text-blue-600 font-bold">Urdu + Hashtags</span>
                  </div>

                  {/* File 3: PDF Guide */}
                  <div className="p-4 bg-white rounded-xl border border-slate-200/90 shadow-sm flex flex-col items-center text-center hover:border-accent-300 transition-colors">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 shrink-0">
                      <FileCode size={22} />
                    </div>
                    <span className="text-xs font-bold text-spirit-900 leading-snug break-words max-w-full mb-1">
                      Tracking Link &amp; Guide
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 break-all mb-1.5">
                      .pdf
                    </span>
                    <span className="text-[10px] text-indigo-600 font-bold">Step-by-step</span>
                  </div>
                </div>
              </div>

              {/* Download Action */}
              <button
                type="button"
                onClick={() => {
                  alert(`Downloading Dua_Campaign_Kit_${userRef}.zip...\nContains HD Video, Urdu Caption Text, and your Referral Link Guide!`);
                  setIsDownloadModalOpen(false);
                }}
                className="w-full py-4 px-6 rounded-xl bg-accent-600 hover:bg-accent-500 text-white font-bold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Download size={18} />
                <span>Download Kit (.ZIP) Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 4: Sponsor an Ad Confirmation ───────────────────────────── */}
      {isSponsorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-100 p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsSponsorModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>

            <h3 className="font-serif font-bold text-xl text-slate-900 mb-1 flex items-center gap-2">
              <Megaphone size={20} className="text-amber-500" />
              Sponsor an Ad (Team Managed)
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Hamari digital marketing team aap ke hissay ki ad Meta/Facebook aur Instagram par chalaye gi.
            </p>

            {sponsorSuccess ? (
              <div className="text-center py-6">
                <CheckCircle2 size={48} className="text-emerald-600 mx-auto mb-3" />
                <h4 className="font-bold text-lg text-slate-900">JazakAllah Khair!</h4>
                <p className="text-sm text-slate-600 mt-1">
                  Aap ki sponsorship submit ho gayi hai. Team jald ad activate kare gi.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSponsorSubmit} className="space-y-4">
                <div className="p-3.5 bg-spirit-50 rounded-xl border border-spirit-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Sponsorship Budget:</span>
                  <span className="text-xl font-extrabold text-spirit-900">
                    Rs. {(isCustom ? (parseInt(customAmount, 10) || 500) : selectedAmount).toLocaleString()}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                    Special Intention / Dua Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. For health and barakah in family"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-5 rounded-xl bg-accent-600 hover:bg-accent-500 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  Confirm &amp; Run Campaign (Pay with Coins/JazzCash)
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
