import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Package,
  ShieldCheck,
  Heart,
  Gem,
  Settings,
  LogOut,
  Loader2,
  Menu,
  X,
  Moon,
  HandHeart,
  Brain,
  Coins,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OrdersSection from '../components/dashboard/OrdersSection';
import DownloadsSection from '../components/dashboard/DownloadsSection';
import WishlistSection from '../components/dashboard/WishlistSection';
import SettingsSection from '../components/dashboard/SettingsSection';
import DuaProgramSection from '../components/dashboard/DuaProgramSection';
import WazifaSection from '../components/dashboard/WazifaSection';
import MuraqbaSection from '../components/dashboard/MuraqbaSection';
import HadiaGuideSection from '../components/dashboard/HadiaGuideSection';
import WalletSection from '../components/dashboard/WalletSection';

type DashboardTab = 'downloads' | 'duaProgram' | 'wazifa' | 'muraqba' | 'wishlist' | 'hadia' | 'wallet' | 'orders' | 'settings';

const DEFAULT_TAB: DashboardTab = 'downloads';

const NAV_ITEMS: { key: DashboardTab; label: string; icon: LucideIcon }[] = [
  { key: 'downloads', label: 'My Downloaded Taweez (Digital Vault)', icon: ShieldCheck },
  { key: 'duaProgram', label: '3-Day Special Dua Program', icon: Moon },
  { key: 'wazifa', label: 'Friday Sacred Dua & Wazifa Submission', icon: HandHeart },
  { key: 'muraqba', label: 'Daily Muraqba (Meditation)', icon: Brain },
  { key: 'wishlist', label: 'My Wishlist', icon: Heart },
  { key: 'hadia', label: 'Hadia & Usage Guide', icon: Coins },
  { key: 'wallet', label: 'Wallet', icon: Sparkles },
  { key: 'orders', label: 'Orders & Refund Policy', icon: Package },
];

// Rendered separately, directly above Logout, rather than inside NAV_ITEMS.
const SETTINGS_ITEM: { key: DashboardTab; label: string; icon: LucideIcon } = {
  key: 'settings',
  label: 'Account Settings',
  icon: Settings,
};

const ALL_TABS = [...NAV_ITEMS, SETTINGS_ITEM];

const Dashboard: React.FC = () => {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('dashboard_sidebar_collapsed') === 'true';
    }
    return false;
  });

  const [headerOffset, setHeaderOffset] = useState<number>(115);

  useEffect(() => {
    const updateOffset = () => {
      const navEl = document.getElementById('main-fixed-nav-wrapper');
      if (navEl) {
        const rect = navEl.getBoundingClientRect();
        setHeaderOffset(Math.round(rect.bottom));
      }
    };
    updateOffset();
    window.addEventListener('resize', updateOffset);
    window.addEventListener('scroll', updateOffset, { passive: true });
    const interval = setInterval(updateOffset, 400);
    return () => {
      window.removeEventListener('resize', updateOffset);
      window.removeEventListener('scroll', updateOffset);
      clearInterval(interval);
    };
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('dashboard_sidebar_collapsed', String(next));
      return next;
    });
  };

  const initialTab = (searchParams.get('tab') as DashboardTab) || DEFAULT_TAB;
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    ALL_TABS.some((n) => n.key === initialTab) ? initialTab : DEFAULT_TAB
  );

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/dashboard' } } });
    }
  }, [loading, isAuthenticated, navigate]);

  const handleNavigate = (tab: string) => {
    setActiveTab(tab as DashboardTab);
    setSearchParams(tab === DEFAULT_TAB ? {} : { tab }, { replace: true });
    setMobileNavOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen pt-44 flex justify-center bg-spirit-50">
        <Loader2 className="animate-spin text-accent-500 w-10 h-10" />
      </div>
    );
  }

  const activeLabel = ALL_TABS.find((n) => n.key === activeTab)?.label || 'Dashboard';

  return (
    <div 
      className="min-h-screen bg-spirit-50 flex flex-col md:flex-row"
    >
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between bg-spirit-900 text-white px-4 py-3">
        <span className="font-sans font-extrabold text-sm uppercase tracking-wide">{activeLabel}</span>
        <button onClick={() => setMobileNavOpen((v) => !v)} aria-label="Toggle menu">
          {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Sidebar wrapper */}
      <div
        className={`shrink-0 transition-all duration-300 ${
          isCollapsed ? 'md:w-20' : 'md:w-64 lg:w-72'
        } ${mobileNavOpen ? 'block' : 'hidden'} md:block`}
      >
        {/* Sidebar */}
        <aside
          style={{
            top: `${headerOffset}px`,
            height: `calc(100vh - ${headerOffset}px)`,
          }}
          className={`w-full h-full bg-spirit-900 text-white md:sticky md:overflow-y-auto flex flex-col border-r border-white/5 select-none`}
        >
          <div className="p-3 pt-3 md:pt-4 space-y-1 flex-1">
            {/* User Profile Header (Desktop) */}
            <div className="hidden md:block mb-3">
              {!isCollapsed ? (
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/10 border border-white/15 shadow-sm">
                  <div className="w-9 h-9 rounded-xl bg-accent-500 text-white font-bold flex items-center justify-center shrink-0 shadow-sm text-sm">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">{user?.name || 'Account'}</p>
                    <p className="text-[10px] text-white/60 truncate">{user?.email}</p>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center py-1">
                  <div
                    className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white font-bold flex items-center justify-center shrink-0 shadow-sm text-sm"
                    title={`${user?.name || 'Account'} (${user?.email || ''})`}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                </div>
              )}
            </div>

            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => handleNavigate(item.key)}
                    title={item.label}
                    className={`group w-full flex items-center ${
                      isCollapsed ? 'justify-center px-2 py-3.5' : 'gap-3 px-4 py-3'
                    } rounded-xl font-sans font-extrabold text-sm transition-all cursor-pointer ${
                      isActive ? 'bg-accent-500 text-white shadow-md' : 'text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <item.icon size={20} className="shrink-0 transition-transform duration-200 group-hover:scale-125" />
                    {!isCollapsed && <span className="text-left leading-tight truncate">{item.label}</span>}
                  </button>
                );
              })}

              <Link
                to="/store"
                title="Spiritual Rings & Remedies (Shop)"
                className={`group w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2 py-3.5' : 'gap-3 px-4 py-3'
                } rounded-xl font-sans font-extrabold text-sm text-white/70 hover:bg-white/10 hover:text-white transition-all`}
              >
                <Gem size={20} className="shrink-0 transition-transform duration-200 group-hover:scale-125" />
                {!isCollapsed && <span className="truncate">Spiritual Rings &amp; Remedies (Shop)</span>}
              </Link>

              <button
                onClick={() => handleNavigate(SETTINGS_ITEM.key)}
                title={SETTINGS_ITEM.label}
                className={`group w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2 py-3.5' : 'gap-3 px-4 py-3'
                } rounded-xl font-sans font-extrabold text-sm transition-all cursor-pointer ${
                  activeTab === SETTINGS_ITEM.key ? 'bg-accent-500 text-white shadow-md' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <SETTINGS_ITEM.icon size={20} className="shrink-0 transition-transform duration-200 group-hover:scale-125" />
                {!isCollapsed && <span className="text-left leading-tight truncate">{SETTINGS_ITEM.label}</span>}
              </button>
            </nav>
          </div>

          <div className="p-3 pt-0 pb-6 border-t border-white/10">
            <button
              onClick={handleLogout}
              title="Logout"
              className={`group w-full flex items-center ${
                isCollapsed ? 'justify-center px-2 py-3.5' : 'gap-3 px-4 py-3'
              } rounded-xl font-sans font-extrabold text-sm text-red-300 hover:bg-white/10 hover:text-red-200 transition-all cursor-pointer`}
            >
              <LogOut size={20} className="shrink-0 transition-transform duration-200 group-hover:scale-125" />
              {!isCollapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>
      </div>

      {/* Main content - Fully Responsive Across Screen Sizes */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 lg:p-10 w-full overflow-y-auto">
        <div className="w-full max-w-7xl 2xl:max-w-[1600px] mx-auto">
          {activeTab === 'downloads' && <DownloadsSection />}
          {activeTab === 'duaProgram' && <DuaProgramSection />}
          {activeTab === 'wazifa' && <WazifaSection />}
          {activeTab === 'muraqba' && <MuraqbaSection />}
          {activeTab === 'wishlist' && <WishlistSection />}
          {activeTab === 'hadia' && <HadiaGuideSection />}
          {activeTab === 'wallet' && <WalletSection />}
          {activeTab === 'orders' && <OrdersSection />}
          {activeTab === 'settings' && <SettingsSection />}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
