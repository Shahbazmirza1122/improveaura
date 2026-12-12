import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HandHeart, Heart, Sparkles, MessageCircle, CheckCircle2,
  ArrowRight, Clock, Search, Check, Info, X
} from 'lucide-react';
import {
  fetchPrayCommunityPosts,
  interactAmeen,
  interactDuaDone,
  interactContributeWazifa,
  getUserActions,
  fetchLiveDuaCounter,
  incrementLiveDuaCounter,
  PrayCommunityPost
} from '../services/prayCommunityService';

export const PrayCommunityPage: React.FC = () => {
  const [posts, setPosts] = useState<PrayCommunityPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'urgent' | 'shifa' | 'attained'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeWazifaPost, setActiveWazifaPost] = useState<PrayCommunityPost | null>(null);
  const [customWazifaCount, setCustomWazifaCount] = useState<number>(100);
  const [wazifaSuccessToast, setWazifaSuccessToast] = useState<{ postTitle: string; count: number } | null>(null);
  const [activeWhatsappPost, setActiveWhatsappPost] = useState<PrayCommunityPost | null>(null);
  const [userActionsMap, setUserActionsMap] = useState<Record<string, { hasAmeen: boolean; hasDua: boolean; wazifaAdded: number }>>({});
  const [liveDuaCount, setLiveDuaCount] = useState<number>(0);

  useEffect(() => { loadPosts(); }, []);

  const loadPosts = async () => {
    setIsLoading(true);
    const [data, initialLiveCount] = await Promise.all([
      fetchPrayCommunityPosts(),
      fetchLiveDuaCounter()
    ]);
    setPosts(data);
    setLiveDuaCount(initialLiveCount);
    const actions: Record<string, any> = {};
    data.forEach(p => { actions[p.id] = getUserActions(p.id); });
    setUserActionsMap(actions);
    setIsLoading(false);
  };

  const handleJoinDuaClick = async () => {
    const hasJoined = sessionStorage.getItem('lumina_live_dua_joined');
    if (!hasJoined) {
      sessionStorage.setItem('lumina_live_dua_joined', '1');
      setLiveDuaCount(prev => prev + 1);
      setWazifaSuccessToast({ postTitle: 'اجتماعی دعا', count: 1 });
      setTimeout(() => setWazifaSuccessToast(null), 4000);
      await incrementLiveDuaCounter();
    }
    document.getElementById('community-posts-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAmeenClick = async (postId: string) => {
    if (userActionsMap[postId]?.hasAmeen) return;
    setPosts(curr => curr.map(p => p.id === postId ? { ...p, ameenCount: (p.ameenCount || 0) + 1 } : p));
    setUserActionsMap(curr => ({ ...curr, [postId]: { ...curr[postId], hasAmeen: true } }));
    await interactAmeen(postId);
  };

  const handleDuaDoneClick = async (postId: string) => {
    if (userActionsMap[postId]?.hasDua) return;
    setPosts(curr => curr.map(p => p.id === postId ? { ...p, duaDoneCount: (p.duaDoneCount || 0) + 1 } : p));
    setUserActionsMap(curr => ({ ...curr, [postId]: { ...curr[postId], hasDua: true } }));
    await interactDuaDone(postId);
  };

  const handleSubmitWazifa = async () => {
    if (!activeWazifaPost || customWazifaCount <= 0) return;
    const postId = activeWazifaPost.id;
    const count = Number(customWazifaCount);
    setPosts(curr => curr.map(p => p.id === postId ? { ...p, wazifaCompleted: (p.wazifaCompleted || 0) + count } : p));
    setUserActionsMap(curr => ({ ...curr, [postId]: { ...curr[postId], wazifaAdded: (curr[postId]?.wazifaAdded || 0) + count } }));
    setWazifaSuccessToast({ postTitle: activeWazifaPost.title, count });
    setTimeout(() => setWazifaSuccessToast(null), 4000);
    setActiveWazifaPost(null);
    await interactContributeWazifa(postId, count);
  };

  const filteredPosts = posts.filter(post => {
    if (activeTab === 'urgent' && !post.isUrgent) return false;
    if (activeTab === 'shifa' && post.status !== 'active') return false;
    if (activeTab === 'attained' && post.status !== 'shifa_attained') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return post.title.toLowerCase().includes(q) || post.patientName?.toLowerCase().includes(q) || post.description.toLowerCase().includes(q);
    }
    return true;
  });

  const totalAmeen = posts.reduce((s, p) => s + (p.ameenCount || 0), 0);
  const totalWazaif = posts.reduce((s, p) => s + (p.wazifaCompleted || 0), 0);
  const totalDuaDone = posts.reduce((s, p) => s + (p.duaDoneCount || 0), 0);
  const totalShifaAttained = posts.filter(p => p.status === 'shifa_attained').length;

  return (
    <div className="min-h-screen bg-[#f8f9fc] w-full">

      {/* ── Toast ── */}
      {wazifaSuccessToast && (
        <div className="fixed top-6 right-5 z-[999] max-w-sm bg-emerald-600 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 size={20} className="shrink-0 text-yellow-300" />
          <div>
            <p className="font-sans font-bold text-sm">جزاک اللہ خیراً!</p>
            <p className="font-sans text-xs text-emerald-100 mt-0.5">{wazifaSuccessToast.count.toLocaleString()} مرتبہ وظیفہ شامل ہو گیا</p>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════
          HERO BANNER (COMPACT & REAL LIVE COUNTER)
      ══════════════════════════════════════ */}
      <section className="relative bg-black text-white border-b border-white/10 overflow-hidden py-1.5 sm:py-2">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-center">

            {/* Left Column: Heading, Subtitle & Action Buttons */}
            <div className="lg:col-span-7 text-center lg:text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[10px] sm:text-[11px] font-semibold text-slate-200 mb-1.5 shadow-sm">
                <Sparkles size={12} className="text-amber-400 animate-pulse" />
                <span>Rohani Ilaj &amp; Collective Dua Portal</span>
              </div>

              {/* Main Heading */}
              <h1 className="text-lg sm:text-2xl lg:text-[26px] font-serif font-bold text-white mb-1 tracking-wide leading-tight uppercase">
                JOIN OUR PRAY COMMUNITY
              </h1>

              {/* Subtitle */}
              <p className="text-[11px] sm:text-xs text-slate-300 font-light leading-normal max-w-xl mb-2.5 mx-auto lg:mx-0">
                بیمار و پریشان حال بہن بھائیوں کے لیے خلوصِ دل سے اجتماعی دعا و وظائف کا مقدس پلیٹ فارم۔
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-2.5">
                <Link
                  to="/dua"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-1.5 px-4 sm:py-2 sm:px-5 rounded-full shadow-[0_8px_20px_rgba(158,22,74,0.35)] transition transform hover:scale-105 active:scale-95 text-xs cursor-pointer"
                >
                  <span>Dua Mein Shamil Hon</span>
                  <ArrowRight size={13} />
                </Link>
                <Link
                  to="/dua"
                  className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-bold py-1.5 px-4 sm:py-2 sm:px-5 rounded-full transition transform hover:scale-105 active:scale-95 text-xs cursor-pointer"
                >
                  اپنی دعا بھیجیں
                </Link>
              </div>
            </div>

            {/* Right Column: Odometer Counter Card */}
            <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-[390px]">
              <div className="bg-[#2b0a16] border border-[#4a1026]/60 rounded-2xl p-3 sm:p-3.5 shadow-xl relative overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-white/10 text-xs">
                  <div className="flex items-center gap-1.5 text-white font-bold uppercase tracking-wider text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]" />
                    <span>Live Dua Counter</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Real-Time
                  </span>
                </div>

                {/* Digit Boxes */}
                <div className="flex items-center justify-center gap-1.5 my-1.5">
                  {(() => {
                    const str = String(liveDuaCount);
                    const padded = str.length < 5 ? str.padStart(5, "0") : str;
                    const digits = padded.length <= 5
                      ? [padded[0], padded[1], ",", padded[2], padded[3], padded[4]]
                      : liveDuaCount.toLocaleString("en-US").split("");
                    return digits.map((ch, idx) =>
                      ch === "," ? (
                        <span key={idx} className="text-base sm:text-lg font-black text-white/60 pb-1 px-0.5 select-none font-mono">
                          ,
                        </span>
                      ) : (
                        <div
                          key={idx}
                          className="w-7 h-9 sm:w-8 sm:h-10 bg-white text-slate-900 rounded-lg shadow-sm border border-slate-300 flex items-center justify-center font-mono font-black text-base sm:text-lg select-none"
                        >
                          {ch}
                        </div>
                      )
                    );
                  })()}
                </div>

                {/* Message */}
                <p className="text-center text-[11px] text-slate-200 leading-relaxed my-1.5">
                  Ab tak <strong className="text-white font-bold">{liveDuaCount.toLocaleString()}</strong> afrad dua mein shamil ho chuke hain.
                </p>

                {/* CTA Button */}
                <Link
                  to="/dua"
                  className="flex items-center justify-center gap-1.5 w-full bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold uppercase tracking-wider text-[11px] sm:text-xs py-2 px-3 rounded-full shadow-md transition-all active:scale-95 cursor-pointer mt-1"
                >
                  <span>Dua Mein Shamil Hon</span>
                  <ArrowRight size={13} />
                </Link>

                {/* Footer Note */}
                <div className="flex items-center justify-center gap-3 mt-2 pt-1.5 border-t border-white/10 text-[9px] sm:text-[10px] text-slate-400 font-medium">
                  <span>✓ Muft Rohani Dua</span>
                  <span>•</span>
                  <span>✓ Quranic Wazaif</span>
                  <span>•</span>
                  <span>✓ 100% Ba-Pardah</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          FILTER + SEARCH
      ══════════════════════════════════════ */}
      <div className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="w-full px-4 sm:px-8 lg:px-12 py-3 flex flex-col sm:flex-row items-center gap-3">
          {/* Filter tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
            {[
              { key: 'all', label: `تمام (${posts.length})`, color: 'bg-[#9e164a] text-white' },
              { key: 'urgent', label: '⚠️ ہنگامی', color: 'bg-red-600 text-white' },
              { key: 'shifa', label: 'شفائے امراض', color: 'bg-[#9e164a] text-white' },
              { key: 'attained', label: '✓ شفایاب', color: 'bg-emerald-600 text-white' },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-sans font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === t.key ? t.color : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64 ml-auto">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="مریض یا بیماری تلاش کریں..."
              className="w-full pl-9 pr-3 py-2 text-xs font-sans rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-[#9e164a] focus:outline-none transition text-slate-700 placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
          COMMUNITY RULE NOTICE
      ══════════════════════════════════════ */}
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5">
        <div className="bg-accent-50 border border-accent-200 rounded-2xl px-5 py-3 flex items-start gap-3">
          <Info size={16} className="text-[#9e164a] shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-sans font-bold text-sm text-slate-800">دعائیہ کمیونٹی پالیسی</p>
            <p className="font-sans text-xs text-slate-500 mt-0.5 leading-relaxed">
              یہاں عام comments کی اجازت نہیں — صرف 4 متبرک بٹنز کے ذریعے دعا میں شریک ہوں۔ کوئی فضول گفتگو نہیں، صرف خالص دعا۔
            </p>
          </div>
          <Link to="/dua" className="shrink-0 text-xs font-sans font-bold text-[#9e164a] hover:underline flex items-center gap-1 mt-0.5">
            اپنی دعا <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* ══════════════════════════════════════
          POSTS GRID
      ══════════════════════════════════════ */}
      <div id="community-posts-section" className="w-full px-4 sm:px-6 lg:px-8 py-6 pb-16">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-8 h-8 border-4 border-[#9e164a] border-t-transparent rounded-full animate-spin" />
            <p className="font-sans text-sm text-slate-400">لوڈ ہو رہا ہے...</p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
            <div className="text-4xl mb-3">🤲</div>
            <h3 className="font-sans font-bold text-lg text-slate-700 mb-1">کوئی پوسٹ نہیں ملی</h3>
            <button onClick={() => { setActiveTab('all'); setSearchQuery(''); }} className="mt-4 px-5 py-2 bg-[#9e164a] text-white rounded-xl text-xs font-sans font-bold">
              تمام دعائیں دیکھیں
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4.5">
            {filteredPosts.map(post => {
              const ua = userActionsMap[post.id] || { hasAmeen: false, hasDua: false, wazifaAdded: 0 };
              const pct = Math.min(100, Math.round(((post.wazifaCompleted || 0) / (post.wazifaTarget || 1)) * 100));

              return (
                <article key={post.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#9e164a]/30 transition-all duration-200 overflow-hidden flex flex-col">

                  {/* ── Card Top Bar ── */}
                  <div className="flex items-center justify-between px-5 py-2.5 bg-slate-50 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      {post.status === 'shifa_attained' ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-[10px] font-sans font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 size={10} /> الحمدللہ شفایاب
                        </span>
                      ) : post.isUrgent ? (
                        <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 text-[10px] font-sans font-bold px-2.5 py-0.5 rounded-full border border-red-200 animate-pulse">
                          🔴 ہنگامی اپیل
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-accent-100 text-[#9e164a] text-[10px] font-sans font-bold px-2.5 py-0.5 rounded-full border border-accent-200">
                          🤲 دعائیہ اپیل
                        </span>
                      )}
                      {post.cityOrCountry && (
                        <span className="text-[11px] font-sans text-slate-400">📍 {post.cityOrCountry}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-sans text-slate-400">
                      <Clock size={11} />
                      {new Date(post.createdAt).toLocaleDateString('en-PK')}
                    </div>
                  </div>

                  {/* ── Card Body ── */}
                  <div className="p-5 flex flex-col flex-1 gap-4">

                    {/* Title + Patient */}
                    <div>
                      {post.patientName && (
                        <p className="text-[11px] font-sans font-bold text-[#9e164a] tracking-wide mb-1 leading-normal">
                          مریض: {post.patientName}
                        </p>
                      )}
                      <h2 className="font-sans font-bold text-sm sm:text-base text-slate-900 leading-normal">
                        {post.title}
                      </h2>
                    </div>

                    {/* Media */}
                    {post.mediaUrl && (
                      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                        {post.mediaType === 'video' ? (
                          <div className="aspect-video">
                            <iframe src={post.mediaUrl} title={post.title} className="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                          </div>
                        ) : (
                          <img src={post.mediaUrl} alt={post.title} className="w-full max-h-48 object-cover" />
                        )}
                      </div>
                    )}

                    {/* Description */}
                    <p className="font-sans text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {post.description}
                    </p>

                    {/* Wazifa Progress */}
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
                          <span className="font-sans text-xs font-bold text-slate-700">
                            وظیفہ: <span className="text-emerald-700">{post.wazifaName}</span>
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-[#9e164a]">
                          {pct}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-[#9e164a] rounded-full transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-sans text-slate-400 mt-1">
                        <span>{post.wazifaCompleted.toLocaleString()} مرتبہ</span>
                        <span>ہدف: {post.wazifaTarget.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* ── 4 Action Buttons ── */}
                    <div className="grid grid-cols-2 gap-2 mt-auto pt-2">

                      {/* 1. Ameen */}
                      <button
                        onClick={() => handleAmeenClick(post.id)}
                        className={`flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl text-xs font-sans font-bold transition-all cursor-pointer ${
                          ua.hasAmeen
                            ? 'bg-accent-50 border-2 border-[#9e164a] text-[#7d1139] shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-[#9e164a] hover:bg-accent-50/60 hover:text-[#7d1139]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <HandHeart size={14} className={ua.hasAmeen ? "text-[#9e164a] shrink-0" : "text-slate-400 shrink-0"} />
                          <span className="truncate">{ua.hasAmeen ? '✓ آمین' : 'آمین'}</span>
                        </div>
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 ${ua.hasAmeen ? 'bg-[#9e164a] text-white' : 'bg-slate-100 text-slate-600'}`}>
                          {post.ameenCount.toLocaleString()}
                        </span>
                      </button>

                      {/* 2. Dua Done */}
                      <button
                        onClick={() => handleDuaDoneClick(post.id)}
                        className={`flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl text-xs font-sans font-bold transition-all cursor-pointer ${
                          ua.hasDua
                            ? 'bg-rose-50 border-2 border-rose-500 text-rose-700 shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-rose-400 hover:bg-rose-50/60 hover:text-rose-700'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Heart size={14} className={ua.hasDua ? 'text-rose-500 fill-rose-500 shrink-0' : 'text-slate-400 shrink-0'} />
                          <span className="truncate">{ua.hasDua ? '✓ دعا کر دی' : 'دعا کر دی'}</span>
                        </div>
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 ${ua.hasDua ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          {post.duaDoneCount.toLocaleString()}
                        </span>
                      </button>

                      {/* 3. Wazifa (Website Royal Blue Gradient + Real Tasbih Vector) */}
                      <button
                        onClick={() => { setActiveWazifaPost(post); setCustomWazifaCount(100); }}
                        className="col-span-2 flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[11px] sm:text-xs font-sans font-bold bg-gradient-to-r from-[#45091f] via-[#7d1139] to-[#9e164a] hover:from-[#2c0714] hover:to-[#7d1139] text-white shadow-xs hover:shadow-md transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {/* Real Tasbih / Spiritual Beads SVG Vector */}
                          <svg className="w-4 h-4 shrink-0 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="4" r="1.5" fill="currentColor"/>
                            <circle cx="16" cy="6" r="1.5" fill="currentColor"/>
                            <circle cx="19" cy="9" r="1.5" fill="currentColor"/>
                            <circle cx="20" cy="13" r="1.5" fill="currentColor"/>
                            <circle cx="18" cy="17" r="1.5" fill="currentColor"/>
                            <circle cx="15" cy="20" r="1.5" fill="currentColor"/>
                            <circle cx="12" cy="21" r="1.5" fill="currentColor"/>
                            <circle cx="9" cy="20" r="1.5" fill="currentColor"/>
                            <circle cx="6" cy="17" r="1.5" fill="currentColor"/>
                            <circle cx="4" cy="13" r="1.5" fill="currentColor"/>
                            <circle cx="5" cy="9" r="1.5" fill="currentColor"/>
                            <circle cx="8" cy="6" r="1.5" fill="currentColor"/>
                            <path d="M12 21v2.5"/>
                          </svg>
                          <span className="truncate">وظیفہ کیا ہے — اللہ شفا دیں آمین</span>
                        </div>
                        {ua.wazifaAdded > 0 ? (
                          <span className="bg-amber-400 text-slate-900 font-extrabold px-2 py-0.5 rounded-full text-[10px] shrink-0 ml-1">+{ua.wazifaAdded.toLocaleString()}</span>
                        ) : (
                          <span className="bg-white/20 hover:bg-white/30 text-white px-2 py-0.5 rounded-lg text-[10px] shrink-0 ml-1">+ شامل</span>
                        )}
                      </button>

                      {/* 4. WhatsApp (Official WhatsApp SVG Logo & Color) */}
                      <button
                        onClick={() => setActiveWhatsappPost(post)}
                        className="col-span-2 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-[11px] sm:text-xs font-sans font-bold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-xs hover:shadow-md transition-all cursor-pointer"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 48 48"
                          className="h-4 w-4 fill-white shrink-0"
                        >
                          <path d="M24 4C12.954 4 4 12.954 4 24c0 3.566.938 6.918 2.576 9.818L4 44l10.418-2.541A19.9 19.9 0 0024 44c11.046 0 20-8.954 20-20S35.046 4 24 4zm0 36a16.013 16.013 0 01-8.188-2.258l-.587-.347-6.185 1.509 1.542-5.983-.382-.617A15.95 15.95 0 018 24c0-8.822 7.178-16 16-16s16 7.178 16 16-7.178 16-16 16zm8.779-11.773c-.482-.241-2.852-1.408-3.294-1.568-.441-.16-.762-.241-1.082.241-.321.482-1.243 1.568-1.524 1.889-.28.321-.561.361-1.042.12-.482-.24-2.034-.749-3.874-2.389-1.432-1.276-2.398-2.852-2.679-3.333-.281-.482-.03-.742.21-.981.217-.216.482-.561.722-.841.24-.28.321-.482.482-.802.16-.321.08-.601-.04-.842-.121-.24-1.083-2.609-1.483-3.572-.391-.938-.789-.811-1.082-.826a19.6 19.6 0 00-.922-.017c-.321 0-.842.12-1.283.601-.441.482-1.684 1.645-1.684 4.012s1.724 4.654 1.964 4.975c.241.321 3.393 5.183 8.222 7.267 1.148.496 2.044.792 2.742 1.013 1.152.366 2.201.315 3.03.191.924-.138 2.852-1.167 3.253-2.293.4-1.126.4-2.092.28-2.293-.12-.2-.44-.321-.922-.561z" />
                        </svg>
                        <span className="truncate">رابطہ مزید معلومات کے لیے WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════
          WAZIFA MODAL
      ══════════════════════════════════════ */}
      {activeWazifaPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={e => { if (e.target === e.currentTarget) setActiveWazifaPost(null); }}>
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="font-sans text-[11px] text-slate-400 uppercase tracking-widest">وظیفہ شمار</p>
                <h3 className="font-sans font-bold text-lg text-slate-900 mt-0.5">تعداد درج کریں</h3>
                <p className="font-sans text-xs text-slate-500 mt-1">
                  وظیفہ: <span className="text-amber-700 font-bold">{activeWazifaPost.wazifaName}</span>
                </p>
              </div>
              <button onClick={() => setActiveWazifaPost(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-600 transition cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {/* Quick chips */}
            <p className="font-sans text-xs font-bold text-slate-500 mb-2">تعداد منتخب کریں:</p>
            <div className="grid grid-cols-5 gap-2 mb-4">
              {[33, 100, 313, 500, 1000].map(cnt => (
                <button key={cnt} onClick={() => setCustomWazifaCount(cnt)}
                  className={`py-2 rounded-xl text-xs font-sans font-extrabold border transition cursor-pointer ${
                    customWazifaCount === cnt ? 'bg-amber-500 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}>
                  +{cnt}
                </button>
              ))}
            </div>

            {/* Custom input */}
            <input
              type="number" min="1"
              value={customWazifaCount}
              onChange={e => setCustomWazifaCount(Math.max(1, parseInt(e.target.value) || 0))}
              className="w-full text-center font-mono font-bold text-2xl py-3 rounded-2xl border-2 border-amber-300 focus:border-amber-500 focus:outline-none bg-amber-50/30 text-amber-900 mb-4"
            />

            <button onClick={handleSubmitWazifa} className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-sans font-extrabold rounded-2xl text-sm shadow-md transition cursor-pointer">
              اجتماعی وظیفے میں شامل کریں →
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════
          WHATSAPP MODAL
      ══════════════════════════════════════ */}
      {activeWhatsappPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={e => { if (e.target === e.currentTarget) setActiveWhatsappPost(null); }}>
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="font-sans text-[11px] text-slate-400 uppercase tracking-widest">رابطہ کریں</p>
                <h3 className="font-serif font-bold text-lg text-slate-900 mt-0.5">WhatsApp Support</h3>
              </div>
              <button onClick={() => setActiveWhatsappPost(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-600 transition cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <p className="font-sans text-xs text-slate-500 mb-4 leading-relaxed">
              مریض <strong className="text-slate-700">"{activeWhatsappPost.patientName || activeWhatsappPost.title}"</strong> کے بارے میں تازہ اپڈیٹ یا دعا کی رہنمائی کے لیے رابطہ کریں:
            </p>

            <div className="space-y-2.5 mb-5">
              {(activeWhatsappPost.whatsappNumbers || ['923284000000']).map((num, idx) => {
                const clean = num.replace(/[^0-9]/g, '');
                const msg = encodeURIComponent(`السلام علیکم! مریض "${activeWhatsappPost.patientName || activeWhatsappPost.title}" کی دعا کے بارے میں رابطہ کرنا چاہتا ہوں۔`);
                return (
                  <a key={num} href={`https://wa.me/${clean}?text=${msg}`} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between p-3.5 rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 bg-emerald-50 hover:bg-emerald-100 transition group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                        <MessageCircle size={15} />
                      </div>
                      <div>
                        <p className="font-mono font-bold text-xs text-emerald-900">+{clean}</p>
                        <p className="font-sans text-[10px] text-emerald-700">{idx === 0 ? 'Spiritual Scholar' : 'Support Line'}</p>
                      </div>
                    </div>
                    <span className="font-sans text-xs font-bold text-emerald-700 group-hover:translate-x-1 transition-transform">Chat →</span>
                  </a>
                );
              })}
            </div>

            <button onClick={() => setActiveWhatsappPost(null)} className="w-full font-sans text-xs font-bold text-slate-400 hover:text-slate-600 transition">
              بند کریں
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default PrayCommunityPage;
