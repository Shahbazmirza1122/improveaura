import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Heart,
  Gem,
  Moon,
  Coins,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Play,
  HandHeart,
  ChevronRight,
  Download,
  Loader2,
  Calendar,
  ArrowUpRight,
  Sparkle,
  Brain,
  HelpCircle,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/pricing';
import { COIN_NAME, fetchCoinSettings, coinsToAmount, CoinSettings } from '../../lib/coins';
import { getSignedDownloadUrl, DASHBOARD_LINK_EXPIRY_SECONDS } from '../../lib/downloads';
import { QuranBoxProjectCard } from './QuranBoxProjectCard';
import { SponsorDuaVideoWidget } from './SponsorDuaVideoWidget';

interface HomeSectionProps {
  onNavigate: (tab: string) => void;
}

const PROGRAM_LENGTH_DAYS = 3;

const DAY_GUIDANCE: Record<number, { title: string; subtitle: string }> = {
  1: {
    title: 'Day 1 — Purification of Intention',
    subtitle: 'Wudu, sincere intention & Surah Al-Fatiha (7 times).',
  },
  2: {
    title: 'Day 2 — Seeking Clarity',
    subtitle: 'Ayat-ul-Kursi (3 times) & personal sacred supplication.',
  },
  3: {
    title: 'Day 3 — Gratitude & Completion',
    subtitle: 'Surah Al-Ikhlas (11 times) & prayer of heartfelt gratitude.',
  },
};

const isPaymentConfirmed = (status: string) => {
  const s = (status || '').toLowerCase();
  return s === 'paid' || s === 'shipped' || s === 'delivered';
};

export const HomeSection: React.FC<HomeSectionProps> = ({ onNavigate }) => {
  const { user, coinBalance } = useAuth();
  const { wishlistIds } = useWishlist();

  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [totalPaid, setTotalPaid] = useState<number | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [virtualDownloads, setVirtualDownloads] = useState<any[]>([]);
  const [programDay, setProgramDay] = useState<number | null>(null);
  const [isProgramCompleted, setIsProgramCompleted] = useState(false);
  const [muraqbaCount, setMuraqbaCount] = useState<number | null>(null);
  const [lastMuraqbaAt, setLastMuraqbaAt] = useState<string | null>(null);
  const [totalWazifaCount, setTotalWazifaCount] = useState<number | null>(null);
  const [coinSettings, setCoinSettings] = useState<CoinSettings>({});
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    const loadAllDashboardData = async () => {
      setIsLoading(true);
      try {
        const [ordersRes, programRes, muraqbaRes, wazifaRes, settingsRes] = await Promise.allSettled([
          supabase
            .from('orders')
            .select('*', { count: 'exact' })
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('dua_program_enrollments')
            .select('enrolled_at')
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('muraqba_sessions')
            .select('created_at', { count: 'exact' })
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1),
          supabase
            .from('wazifa_submissions')
            .select('wazifa_count')
            .eq('user_id', user.id),
          fetchCoinSettings(),
        ]);

        if (!isMounted) return;

        // Process Orders & Downloads
        if (ordersRes.status === 'fulfilled' && !ordersRes.value.error) {
          const orders = ordersRes.value.data || [];
          setOrderCount(ordersRes.value.count ?? orders.length);
          setTotalPaid(orders.reduce((sum: number, o: any) => sum + (Number(o.total) || 0), 0));
          setRecentOrders(orders.slice(0, 3));

          // Flatten downloadable virtual items
          const downloads: any[] = [];
          orders.forEach((order: any) => {
            (order.items || []).forEach((item: any, idx: number) => {
              if (item?.isVirtual && item?.downloadFilePath) {
                downloads.push({
                  orderId: order.id,
                  idx,
                  name: item.name,
                  image: item.image,
                  category: item.category,
                  downloadFilePath: item.downloadFilePath,
                  isConfirmed: isPaymentConfirmed(order.status),
                  orderDate: order.created_at,
                });
              }
            });
          });
          setVirtualDownloads(downloads.slice(0, 4));
        }

        // Process Dua Program
        if (programRes.status === 'fulfilled' && !programRes.value.error && programRes.value.data) {
          const daysSince = Math.floor(
            (Date.now() - new Date(programRes.value.data.enrolled_at).getTime()) / (1000 * 60 * 60 * 24)
          );
          setProgramDay(Math.min(PROGRAM_LENGTH_DAYS, daysSince + 1));
          setIsProgramCompleted(daysSince >= PROGRAM_LENGTH_DAYS);
        } else {
          setProgramDay(null);
          setIsProgramCompleted(false);
        }

        // Process Muraqba
        if (muraqbaRes.status === 'fulfilled' && !muraqbaRes.value.error) {
          setMuraqbaCount(muraqbaRes.value.count ?? 0);
          if (muraqbaRes.value.data && muraqbaRes.value.data[0]) {
            setLastMuraqbaAt(muraqbaRes.value.data[0].created_at);
          }
        }

        // Process Wazifa
        if (wazifaRes.status === 'fulfilled' && !wazifaRes.value.error) {
          const wazifaItems = wazifaRes.value.data || [];
          const total = wazifaItems.reduce((acc: number, item: any) => acc + (Number(item.wazifa_count) || 0), 0);
          setTotalWazifaCount(total);
        }

        // Process Coin Settings
        if (settingsRes.status === 'fulfilled') {
          setCoinSettings(settingsRes.value || {});
        }
      } catch (e) {
        console.warn('Dashboard data fetch warning:', e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadAllDashboardData();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleDirectDownload = async (item: any) => {
    const key = `${item.orderId}-${item.idx}`;
    setDownloadingKey(key);
    try {
      const url = await getSignedDownloadUrl(item.downloadFilePath, DASHBOARD_LINK_EXPIRY_SECONDS);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert('Could not generate your download link right now. Please try again or contact support.');
      }
    } finally {
      setDownloadingKey(null);
    }
  };

  const usdValue = coinsToAmount(coinBalance, coinSettings, 'USD');
  const pkrValue = coinsToAmount(coinBalance, coinSettings, 'PKR');

  const stats = [
    {
      label: 'My Orders',
      value: orderCount ?? '0',
      icon: Package,
      tab: 'orders',
      color: 'text-blue-500 bg-blue-50',
      detail: orderCount === 1 ? '1 order placed' : `${orderCount || 0} orders placed`,
    },
    {
      label: 'Saved Wishlist',
      value: wishlistIds.length,
      icon: Heart,
      tab: 'wishlist',
      color: 'text-rose-500 bg-rose-50',
      detail: `${wishlistIds.length} saved spiritual items`,
    },
    {
      label: 'Total Hadia Paid',
      value: totalPaid !== null ? formatPrice(totalPaid, 'USD') : '$0.00',
      icon: Coins,
      tab: 'hadia',
      color: 'text-emerald-500 bg-emerald-50',
      detail: 'Spiritual service contribution',
    },
    {
      label: `${COIN_NAME} Balance`,
      value: coinBalance.toLocaleString(),
      icon: Sparkles,
      tab: 'wallet',
      color: 'text-amber-500 bg-amber-50',
      detail: `≈ ${formatPrice(usdValue, 'USD')} / ${formatPrice(pkrValue, 'PKR')}`,
    },
  ];

  return (
    <div className="space-y-6 w-full">
      {/* Welcome Banner - Modern, Full Width, Responsive */}
      <div className="bg-gradient-to-r from-spirit-900 via-spirit-800 to-accent-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-white/10">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-accent-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-20 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-accent-200 text-xs font-sans font-bold uppercase tracking-widest mb-3 backdrop-blur-sm border border-white/10">
              <Sparkle size={12} className="animate-spin-slow" /> Personal Spiritual Sanctuary
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
              Assalam-o-Alaikum, {user?.name || 'Beloved Seeker'}!
            </h1>
            <p className="text-white/80 text-sm sm:text-base mt-2 leading-relaxed">
              Welcome to your dedicated spiritual dashboard. Easily access your active prayers, daily muraqba, digital taweez vault, sacred wazifa logs, and orders all in one place.
            </p>
          </div>

          {/* Program Status Badge / Quick Action */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            {programDay !== null ? (
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 min-w-[200px] text-center lg:text-right">
                <span className="text-[10px] font-sans font-extrabold uppercase tracking-widest text-accent-300 block">
                  3-Day Dua Program
                </span>
                <p className="font-sans font-extrabold text-base text-white mt-0.5">
                  {isProgramCompleted ? 'Completed' : `Day ${programDay} of ${PROGRAM_LENGTH_DAYS} Active`}
                </p>
                <button
                  onClick={() => onNavigate('duaProgram')}
                  className="mt-2 text-xs font-bold text-accent-200 hover:text-white underline inline-flex items-center gap-1"
                >
                  View Today's Dua <ChevronRight size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate('duaProgram')}
                className="bg-accent-500 hover:bg-accent-400 text-white font-sans font-extrabold text-sm py-3.5 px-6 rounded-2xl shadow-lg shadow-accent-600/30 transition-all flex items-center justify-center gap-2"
              >
                <Moon size={16} /> Join 3-Day Dua Program
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4 Stat Metric Cards - Fully Responsive Across All Desktop Resoloutions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 w-full">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={() => onNavigate(stat.tab)}
            className="group relative overflow-hidden bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-100 hover:border-accent-300 hover:shadow-md transition-all flex flex-col justify-between text-left"
          >
            <div className="flex items-center justify-between w-full mb-3">
              <span className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wider">
                {stat.label}
              </span>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 ${stat.color}`}>
                <stat.icon size={20} />
              </div>
            </div>

            <div>
              <p className="text-2xl sm:text-3xl font-sans font-black text-spirit-900 tracking-tight">
                {stat.value}
              </p>
              <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-1 group-hover:text-accent-600 transition-colors">
                <span>{stat.detail}</span>
                <ChevronRight size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Main Responsive Grid Layout (Desktop 12-Column Split: 8 cols main, 4 cols sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        {/* Left / Main Column (lg:col-span-8) */}
        <div className="lg:col-span-8 space-y-6 w-full">
          {/* Sponsor or Share a Dua Video Widget */}
          <SponsorDuaVideoWidget />

          {/* Active Spiritual Practice: 3-Day Dua Program */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:border-slate-200 transition-all">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Moon size={20} />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-spirit-900">3-Day Special Dua Program</h3>
                  <p className="text-xs text-slate-500">Guided daily supplications for spiritual tranquility and clarity</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('duaProgram')}
                className="text-xs font-sans font-extrabold text-accent-600 hover:text-accent-700 inline-flex items-center gap-1 shrink-0"
              >
                <span>Full Program</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {/* 3 Days Steps Tracker */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[1, 2, 3].map((dayNum) => {
                const isCurrent = programDay === dayNum && !isProgramCompleted;
                const isPassed = programDay !== null && (programDay > dayNum || isProgramCompleted);
                const info = DAY_GUIDANCE[dayNum];

                return (
                  <div
                    key={dayNum}
                    className={`rounded-xl p-4 border transition-all ${
                      isCurrent
                        ? 'bg-accent-50/70 border-accent-300 ring-2 ring-accent-400/20'
                        : isPassed
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-slate-50/70 border-slate-200 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[10px] font-sans font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        isCurrent
                          ? 'bg-accent-600 text-white'
                          : isPassed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}>
                        Day {dayNum}
                      </span>
                      {isPassed ? (
                        <CheckCircle2 size={16} className="text-emerald-600" />
                      ) : isCurrent ? (
                        <Clock size={16} className="text-accent-600 animate-pulse" />
                      ) : (
                        <span className="text-[11px] text-slate-400 font-bold">Upcoming</span>
                      )}
                    </div>
                    <h4 className="font-sans font-bold text-xs text-spirit-900 line-clamp-1">{info.title}</h4>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">{info.subtitle}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                {programDay !== null
                  ? isProgramCompleted
                    ? 'Alhamdulillah, you have completed the 3-day spiritual sequence.'
                    : `Currently practicing: ${DAY_GUIDANCE[programDay]?.title || 'Day ' + programDay}`
                  : 'You have not joined this program yet. It is 100% free and open.'}
              </p>
              <button
                onClick={() => onNavigate('duaProgram')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-xs py-2.5 px-5 rounded-xl transition"
              >
                {programDay !== null ? 'Continue Daily Wazifa' : 'Join Program Now'}
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Daily Muraqba (Meditation) Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:border-slate-200 transition-all">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Brain size={20} />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-spirit-900">Daily Muraqba (Spiritual Meditation)</h3>
                  <p className="text-xs text-slate-500">Sukoon-e-Qalb — Calming recitation for deep spiritual stillness</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('muraqba')}
                className="text-xs font-sans font-extrabold text-accent-600 hover:text-accent-700 inline-flex items-center gap-1 shrink-0"
              >
                <span>Open Audio Session</span>
                <ChevronRight size={14} />
              </button>
            </div>

            <div className="bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-purple-100/60">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onNavigate('muraqba')}
                  className="w-12 h-12 rounded-full bg-spirit-900 hover:bg-accent-600 text-white flex items-center justify-center shadow-md transition-transform hover:scale-105 shrink-0"
                  aria-label="Play muraqba"
                >
                  <Play size={20} className="ml-1" />
                </button>
                <div>
                  <p className="font-sans font-extrabold text-sm text-spirit-900">Sukoon-e-Qalb Session</p>
                  <p className="text-xs text-slate-500">
                    {muraqbaCount !== null && muraqbaCount > 0
                      ? `Completed ${muraqbaCount} session${muraqbaCount === 1 ? '' : 's'}`
                      : 'Begin your 5-minute peace meditation'}
                    {lastMuraqbaAt && ` · Last session: ${new Date(lastMuraqbaAt).toLocaleDateString()}`}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigate('muraqba')}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-sans font-bold bg-white text-spirit-900 border border-slate-200 px-4 py-2.5 rounded-xl hover:bg-slate-50 shadow-sm transition"
              >
                <span>Start Meditation</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Digital Vault (Taweez Downloads) & Recent Orders */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:border-slate-200 transition-all">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-spirit-900">Digital Taweez Vault &amp; Orders</h3>
                  <p className="text-xs text-slate-500">Access and download your purchased digital files and items</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('downloads')}
                className="text-xs font-sans font-extrabold text-accent-600 hover:text-accent-700 inline-flex items-center gap-1 shrink-0"
              >
                <span>Vault Section</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {virtualDownloads.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {virtualDownloads.map((item) => {
                  const key = `${item.orderId}-${item.idx}`;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover bg-white shrink-0 border border-slate-200" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-accent-100 text-accent-700 flex items-center justify-center shrink-0 font-bold text-xs">
                            PDF
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-spirit-900 truncate">{item.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(item.orderDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {item.isConfirmed ? (
                        <button
                          type="button"
                          onClick={() => handleDirectDownload(item)}
                          disabled={downloadingKey === key}
                          className="shrink-0 inline-flex items-center gap-1 bg-accent-600 hover:bg-accent-700 text-white text-[11px] font-bold py-1.5 px-3 rounded-lg transition disabled:opacity-60"
                        >
                          {downloadingKey === key ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                          <span>{downloadingKey === key ? 'Loading' : 'Download'}</span>
                        </button>
                      ) : (
                        <span className="shrink-0 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded">
                          Pending
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {recentOrders.length > 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs font-sans font-bold text-slate-400 uppercase tracking-wider">Recent Orders</p>
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-white hover:bg-slate-50/80 transition gap-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <Package size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-spirit-900">
                          Order #{String(order.id).slice(0, 8)} &middot; {formatPrice(Number(order.total) || 0, 'USD')}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {new Date(order.created_at).toLocaleDateString()} &middot; {order.items?.length || 1} item(s)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        isPaymentConfirmed(order.status)
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {order.status || 'Pending'}
                      </span>
                      <button
                        onClick={() => onNavigate('orders')}
                        className="text-xs font-bold text-accent-600 hover:underline"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-50 rounded-xl p-5 text-center border border-slate-200/60">
                <p className="text-xs text-slate-500 mb-3">You don't have any orders or downloaded files yet.</p>
                <Link
                  to="/store"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-accent-600 hover:text-accent-700"
                >
                  <Gem size={14} /> Explore Spiritual Remedies &amp; Digital Taweez
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right / Sidebar Column (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6 w-full">
          {/* Qurani Auraq ki Hifazat (Quran Box Project) */}
          <QuranBoxProjectCard />

          {/* Noor Coins / Reward Wallet Card */}
          <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />

            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-sans font-extrabold uppercase tracking-widest text-amber-100 bg-white/20 px-2.5 py-1 rounded-full border border-white/20">
                Reward Currency
              </span>
              <Sparkles size={20} className="text-amber-200" />
            </div>

            <p className="text-xs text-amber-100 font-medium">Your {COIN_NAME}</p>
            <p className="text-3xl font-serif font-black text-white mt-1">
              {coinBalance.toLocaleString()}
            </p>
            <p className="text-xs text-amber-100/90 mt-1">
              Worth approx. {formatPrice(usdValue, 'USD')} &middot; {formatPrice(pkrValue, 'PKR')}
            </p>

            <div className="mt-5 pt-4 border-t border-white/20 flex items-center justify-between">
              <button
                onClick={() => onNavigate('wallet')}
                className="text-xs font-sans font-extrabold text-white underline hover:text-amber-100 flex items-center gap-1"
              >
                <span>Wallet Details</span>
                <ChevronRight size={14} />
              </button>
              <Link
                to="/cart"
                className="inline-flex items-center gap-1 bg-white text-amber-800 text-xs font-bold py-2 px-3.5 rounded-xl hover:bg-amber-50 shadow-sm transition"
              >
                <span>Redeem</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          {/* Friday Sacred Wazifa Recitation Card */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:border-slate-200 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <HandHeart size={18} />
              </div>
              <div>
                <h4 className="font-sans font-bold text-sm text-spirit-900">Friday Sacred Wazifa</h4>
                <p className="text-[11px] text-slate-400">Weekly collective dua submission</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-3">
              Recite your assigned dua or salawat every Friday and submit your count to participate in joint special prayers.
            </p>

            <div className="bg-slate-50 rounded-xl p-3 mb-3 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">Total Logged</span>
              <span className="font-sans font-black text-sm text-spirit-900">
                {(totalWazifaCount || 0).toLocaleString()} recitations
              </span>
            </div>

            <button
              onClick={() => onNavigate('wazifa')}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-xs py-2.5 px-4 rounded-xl transition"
            >
              <span>Submit Friday Recitation</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Quick Access Directory (All Sections at a glance) */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <h4 className="font-sans font-extrabold text-xs uppercase tracking-wider text-spirit-900 mb-3">
              Quick Section Directory
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onNavigate('downloads')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <ShieldCheck size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">Digital Vault</span>
              </button>
              <button
                onClick={() => onNavigate('duaProgram')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <Moon size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">3-Day Dua</span>
              </button>
              <button
                onClick={() => onNavigate('muraqba')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <Brain size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">Daily Muraqba</span>
              </button>
              <button
                onClick={() => onNavigate('wazifa')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <HandHeart size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">Friday Wazifa</span>
              </button>
              <button
                onClick={() => onNavigate('wishlist')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <Heart size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">My Wishlist</span>
              </button>
              <button
                onClick={() => onNavigate('hadia')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <Coins size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">Hadia Guide</span>
              </button>
              <button
                onClick={() => onNavigate('orders')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <Package size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">Orders &amp; Refund</span>
              </button>
              <button
                onClick={() => onNavigate('settings')}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-accent-50 text-spirit-900 hover:text-accent-700 text-xs font-bold transition text-left"
              >
                <Settings size={16} className="text-accent-500 shrink-0" />
                <span className="truncate">Settings</span>
              </button>
            </div>

            <Link
              to="/store"
              className="mt-3 flex items-center justify-between p-3 rounded-xl bg-spirit-900 hover:bg-accent-600 text-white text-xs font-bold transition"
            >
              <span className="flex items-center gap-2">
                <Gem size={16} /> Spiritual Remedies Shop
              </span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Spiritual Guidance & Support Box */}
          <div className="bg-gradient-to-br from-spirit-900 to-accent-900 rounded-2xl p-5 text-white shadow-sm border border-white/10">
            <div className="flex items-center gap-2 text-accent-300 text-xs font-bold uppercase tracking-wider mb-2">
              <HelpCircle size={16} /> Need Personal Guidance?
            </div>
            <p className="text-xs text-white/80 leading-relaxed mb-4">
              Have questions regarding your Istikhara, Naqsh, specific dua recitations, or orders? Our spiritual team is available to guide you.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-1.5 w-full bg-white/15 hover:bg-white/25 border border-white/20 text-white font-sans font-bold text-xs py-2.5 px-4 rounded-xl transition"
            >
              <span>Contact Spiritual Support</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeSection;
