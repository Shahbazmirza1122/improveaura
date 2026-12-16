
import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, ShoppingCart, User as UserIcon, LogOut, Package,
  ChevronDown, ChevronRight, ArrowRight, ArrowUpRight, Sparkles, Moon, Compass, Star,
  LayoutGrid, AppWindow, Ruler, Wand2, Scissors, ScrollText,
  Megaphone, Code2, Image as ImageIcon, SlidersHorizontal,
  MousePointerClick, Feather, Gem, Landmark, Leaf,
  HeartPulse, HeartHandshake, TrendingUp, ShieldCheck,
  Mail, MessageCircle, Wrench, FileText, ShoppingBag,
  Pill, HandHeart, Crown, Plane, Brain, Gift, BookOpen, Heart,
  Briefcase, Baby, Stethoscope, Wind, Home, Sun, Eraser, type LucideIcon
} from 'lucide-react';
import DailyDuaa from './DailyDuaa';
import AnnouncementBar from './AnnouncementBar';
import AutoTranslateNotice from './AutoTranslateNotice';
import DonationModal from './DonationModal';
import LanguageSwitcher from './LanguageSwitcher';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  type NavMenuItem,
  type NavMenuCategory,
  fetchPublicNavMenu,
  groupIntoCategories,
  getNavIcon,
  hexToRgba,
  resolveItemHref,
} from '../lib/navMenuData';
import MenuSearch from './MenuSearch';
import { CHAT_WIDGET_VISIBLE_KEY, fetchSiteSetting } from '../lib/siteSettings';

const WhatsAppIcon: React.FC<{ size?: number; className?: string }> = ({ size = 16, className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size} className={className} aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413" />
  </svg>
);

const ALL_TALISMANS_LINK = { label: 'All Talismans', icon: Sparkles, href: '/services' };

const PRODUCTS_GRID = [
  { label: 'Qurani Taweezat', desc: 'Authentic Hand-Written Taweez & Naqsh', icon: ScrollText, gradient: 'from-purple-500 to-indigo-600', text: 'text-purple-700', href: '/store?category=Qurani%20Taweezat' },
  { label: 'Hikmat Medicines', desc: 'Traditional Herbal & Unani Remedies', icon: Pill, gradient: 'from-teal-400 to-emerald-600', text: 'text-teal-700', href: '/store?category=Hikmat%20Medicines' },
  { label: 'Spiritual Rings', desc: 'Energized Aqeeq, Feroza & Taweez Rings', icon: Gem, gradient: 'from-blue-500 to-indigo-600', text: 'text-blue-700', badge: 'Featured', href: '/store?category=Spiritual%20Rings' },
  { label: 'Irani Products', desc: 'Authentic Stones, Attar & Sacred Gifts', icon: Landmark, gradient: 'from-amber-500 to-orange-500', text: 'text-amber-700', href: '/store?category=Irani%20Products' },
  { label: 'Dua & Wazaif', desc: 'Daily Spiritual Practices & Supplications', icon: HandHeart, gradient: 'from-green-400 to-emerald-600', text: 'text-green-700', href: '/dua' },
  { label: 'UK Products', desc: 'Imported Wellness & Specialty Spiritual Items', icon: Plane, gradient: 'from-slate-700 to-slate-900', text: 'text-slate-800', href: '/store?category=UK%20Products' },
  { label: 'Isme Azam', desc: 'Sacred Names & Guided Recitations', icon: Crown, gradient: 'from-cyan-400 to-sky-500', text: 'text-cyan-700', href: '/ism-e-azam' },
  { label: 'Chinese Products', desc: 'Traditional Healing Herbs & Health Essentials', icon: Leaf, gradient: 'from-orange-400 to-amber-500', text: 'text-orange-600', href: '/store?category=Chinese%20Products' },
  { label: 'Muraqba', desc: 'Deep Spiritual Meditation & Focus', icon: Brain, gradient: 'from-sky-400 to-indigo-500', text: 'text-sky-600', badge: 'Guided', href: '/dashboard?tab=muraqba' },
  { label: 'Spiritual Kits', desc: 'Complete Packages for Peace & Protection', icon: Gift, gradient: 'from-pink-500 to-fuchsia-600', text: 'text-pink-700', href: '/store?category=Spiritual%20Kits' },
];

// Fallback shown only if the 'contact_links' nav menu section hasn't synced
// yet / is empty (e.g. table not migrated). Normally these come from
// fetchPublicNavMenu('contact_links') so admins can edit them like any
// other menu section.
const CONTACT_LINKS_FALLBACK = [
  {
    title: 'Get In Touch',
    desc: 'Send us a message and our team will respond within 24 hours',
    icon: Mail,
    circleBg: 'bg-[#9e164a]',
    shadowColor: 'shadow-[0_6px_16px_rgba(158,22,74,0.45)]',
    titleColor: 'text-[#9e164a]',
    href: '/contact',
  },
  {
    title: 'Chat With Us',
    desc: 'Start a live conversation with our support team',
    icon: MessageCircle,
    circleBg: 'bg-[#10b981]',
    shadowColor: 'shadow-[0_6px_16px_rgba(16,185,129,0.45)]',
    titleColor: 'text-[#10b981]',
    href: '/contact',
  },
  {
    title: 'Orders & Billing',
    desc: 'Track your orders, invoices, and payment status',
    icon: Package,
    circleBg: 'bg-[#f97316]',
    shadowColor: 'shadow-[0_6px_16px_rgba(249,115,22,0.45)]',
    titleColor: 'text-[#f97316]',
    href: '/orders',
  },
  {
    title: 'Consultation Support',
    desc: 'Get personal guidance from our spiritual consultation team',
    icon: Wrench,
    circleBg: 'bg-[#8b3dff]',
    shadowColor: 'shadow-[0_6px_16px_rgba(139,61,255,0.45)]',
    titleColor: 'text-[#8b3dff]',
    href: '/contact',
  },
  {
    title: 'FAQs & Guides',
    desc: 'Find answers to common questions and helpful how-to guides',
    icon: FileText,
    circleBg: 'bg-[#64748b]',
    shadowColor: 'shadow-[0_6px_16px_rgba(100,116,139,0.45)]',
    titleColor: 'text-[#64748b]',
    href: '/faq',
  },
];

const WHATSAPP_BASE = 'https://wa.me';
const WHATSAPP_MSG = '?text=Assalam%20o%20Alaikum';

const WHATSAPP_LINKS = {
  spiritualMale: `${WHATSAPP_BASE}/447308702445${WHATSAPP_MSG}`,
  spiritualFemale: `${WHATSAPP_BASE}/447308703883${WHATSAPP_MSG}`,
  sales: `${WHATSAPP_BASE}/923009999999${WHATSAPP_MSG}`,
};

// "Chat With Us" in the Contact Us menu opens the Live Chat widget (see
// components/ChatBox.tsx, which listens for this event) instead of
// navigating to a page.
const isChatWithUs = (title: string) => title?.trim().toLowerCase() === 'chat with us';
const openLiveChat = () => window.dispatchEvent(new Event('open-live-chat'));

const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
  const [impactPopupItem, setImpactPopupItem] = useState<NavMenuItem | null>(null);
  const [talismanCategories, setTalismanCategories] = useState<NavMenuCategory[]>([]);
  const [servicesGridItems, setServicesGridItems] = useState<NavMenuItem[]>([]);
  const [auraHealingItems, setAuraHealingItems] = useState<NavMenuItem[]>([]);
  const [impactItems, setImpactItems] = useState<NavMenuItem[]>([]);
  const [contactLinkItems, setContactLinkItems] = useState<NavMenuItem[]>([]);
  const [chatWidgetVisible, setChatWidgetVisible] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [navWrapperHeight, setNavWrapperHeight] = useState(0);
  const [primaryHeaderHeight, setPrimaryHeaderHeight] = useState(0);
  const navWrapperRef = useRef<HTMLDivElement>(null);
  const primaryHeaderRef = useRef<HTMLElement>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const [openTalismanCategory, setOpenTalismanCategory] = useState<string | null>(null);
  const [prayMenuOpen, setPrayMenuOpen] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(false);
  const [contactMenuOpen, setContactMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { cartCount } = useCart();
  const { user, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Admin-editable mega-menu content (Spiritual Services categories + grid,
  // Aura Healing, Our Impact) — falls back to the site's current content if
  // the table isn't set up yet or is empty.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [categoryItems, gridItems, auraItems, impactItemsData, contactItems] = await Promise.all([
        fetchPublicNavMenu('spiritual_services_categories'),
        fetchPublicNavMenu('spiritual_services_grid'),
        fetchPublicNavMenu('aura_healing'),
        fetchPublicNavMenu('our_impact'),
        fetchPublicNavMenu('contact_links'),
      ]);
      if (cancelled) return;
      setTalismanCategories(groupIntoCategories(categoryItems));
      setServicesGridItems(gridItems);
      setAuraHealingItems(auraItems);
      setImpactItems(impactItemsData);
      setContactLinkItems(contactItems);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Admin can hide the live chat icon from Appearance settings — when off,
  // also hide "Chat With Us" here since there'd be nothing for it to open.
  useEffect(() => {
    fetchSiteSetting(CHAT_WIDGET_VISIBLE_KEY, true).then(setChatWidgetVisible);
  }, []);

  useEffect(() => {
    document.body.style.paddingTop = `${barHeight + navWrapperHeight}px`;
    return () => {
      document.body.style.paddingTop = '0px';
    };
  }, [barHeight, navWrapperHeight]);

  // Measure the fixed nav wrapper height dynamically
  useEffect(() => {
    if (!navWrapperRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        setNavWrapperHeight(Math.round(entry.contentRect.height));
      }
    });
    ro.observe(navWrapperRef.current);
    // Initial measurement
    setNavWrapperHeight(navWrapperRef.current.getBoundingClientRect().height);
    return () => ro.disconnect();
  }, []);

  // Measure just the primary nav bar height (excludes the ticker bar below it)
  useEffect(() => {
    if (!primaryHeaderRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        setPrimaryHeaderHeight(Math.round(entry.contentRect.height));
      }
    });
    ro.observe(primaryHeaderRef.current);
    setPrimaryHeaderHeight(primaryHeaderRef.current.getBoundingClientRect().height);
    return () => ro.disconnect();
  }, []);

  const servicesCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prayCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const productsCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contactCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const talismanCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openTalismanFlyout = (categoryId: string) => {
    if (talismanCloseTimer.current) clearTimeout(talismanCloseTimer.current);
    talismanCloseTimer.current = null;
    setOpenTalismanCategory(categoryId);
  };
  const scheduleCloseTalismanFlyout = () => {
    talismanCloseTimer.current = setTimeout(() => {
      setOpenTalismanCategory(null);
    }, 150);
  };

  const closeAllMenusExcept = (keep: string) => {
    if (keep !== 'services') setServicesMenuOpen(false);
    if (keep !== 'pray') setPrayMenuOpen(false);
    if (keep !== 'products') setProductsMenuOpen(false);
    if (keep !== 'contact') setContactMenuOpen(false);
  };

  const openServicesMenu = () => {
    if (servicesCloseTimer.current) clearTimeout(servicesCloseTimer.current);
    servicesCloseTimer.current = null;
    closeAllMenusExcept('services');
    setServicesMenuOpen(true);
  };
  const scheduleCloseServicesMenu = () => {
    servicesCloseTimer.current = setTimeout(() => {
      setServicesMenuOpen(false);
    }, 200);
  };

  const openPrayMenu = () => {
    if (prayCloseTimer.current) clearTimeout(prayCloseTimer.current);
    prayCloseTimer.current = null;
    closeAllMenusExcept('pray');
    setPrayMenuOpen(true);
  };
  const scheduleClosePrayMenu = () => {
    prayCloseTimer.current = setTimeout(() => {
      setPrayMenuOpen(false);
    }, 200);
  };

  const openProductsMenu = () => {
    if (productsCloseTimer.current) clearTimeout(productsCloseTimer.current);
    productsCloseTimer.current = null;
    closeAllMenusExcept('products');
    setProductsMenuOpen(true);
  };
  const scheduleCloseProductsMenu = () => {
    productsCloseTimer.current = setTimeout(() => {
      setProductsMenuOpen(false);
    }, 200);
  };

  const openContactMenu = () => {
    if (contactCloseTimer.current) clearTimeout(contactCloseTimer.current);
    contactCloseTimer.current = null;
    closeAllMenusExcept('contact');
    setContactMenuOpen(true);
  };
  const scheduleCloseContactMenu = () => {
    contactCloseTimer.current = setTimeout(() => {
      setContactMenuOpen(false);
    }, 200);
  };

  const toggleServicesMenu = () => setServicesMenuOpen(!servicesMenuOpen);
  const togglePrayMenu = () => setPrayMenuOpen(!prayMenuOpen);
  const toggleProductsMenu = () => setProductsMenuOpen(!productsMenuOpen);
  const toggleContactMenu = () => setContactMenuOpen(!contactMenuOpen);

  const navLinks = [
    { label: 'Spiritual Services', path: '/#services' },
    { label: 'Aura Healing', path: '/#pray-for' },
    { label: 'Our Impact', path: '/store' },
    { label: 'Contact Us', path: '/contact' },
    { label: 'Blog', path: '/blog' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (path.startsWith('/#')) {
      const hash = path.substring(1); 
      const id = hash.substring(1);   

      if (location.pathname === '/') {
        e.preventDefault();
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        } else if (id === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    }
    setIsOpen(false);
    setServicesMenuOpen(false);
    setPrayMenuOpen(false);
    setProductsMenuOpen(false);
    setContactMenuOpen(false);
  };

  useEffect(() => {
    if (!servicesMenuOpen) setOpenTalismanCategory(null);
  }, [servicesMenuOpen]);

  useEffect(() => {
    setServicesMenuOpen(false);
    setPrayMenuOpen(false);
    setProductsMenuOpen(false);
    setContactMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleLogout = async () => {
    await logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  return (
    <>
      <AnnouncementBar onHeightChange={setBarHeight} />
      <div
        id="main-fixed-nav-wrapper"
        ref={navWrapperRef}
        className="fixed w-full z-50 flex flex-col transition-all duration-300"
        style={{ top: barHeight }}
      >
      <AutoTranslateNotice />
      {/* Primary Navigation Bar */}
      <header
        ref={primaryHeaderRef}
        className={`relative z-[60] w-full transition-shadow duration-300 border-b bg-black border-white/10 font-sans py-1 md:py-1.5 ${
          scrolled ? 'shadow-lg' : ''
        }`}
      >
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <Link to="/" onClick={(e) => handleNavClick(e, '/#top')} className="flex items-center group">
              <img
                src="/logo.png"
                alt="Improveaura Logo"
                className="h-11 md:h-14 -my-1 transition-transform group-hover:scale-105"
              />
            </Link>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-3 lg:space-x-5">
              <nav className="flex items-center space-x-0.5 lg:space-x-1.5">
                {navLinks.map((link) => {
                  const isHashLink = link.path.startsWith('/#');
                  const isActive = isHashLink ? false : location.pathname.startsWith(link.path);
                  const isServices = link.label === 'Spiritual Services';
                  const isPray = link.label === 'Aura Healing';
                  const isProducts = link.label === 'Our Impact';
                  const isContact = link.label === 'Contact Us';
                  const hasDropdown = isServices || isPray || isProducts || isContact;

                  const isMenuOpen = 
                    isServices ? servicesMenuOpen :
                    isPray ? prayMenuOpen :
                    isProducts ? productsMenuOpen :
                    isContact ? contactMenuOpen : false;

                  const onMouseEnter = 
                    isServices ? openServicesMenu :
                    isPray ? openPrayMenu :
                    isProducts ? openProductsMenu :
                    isContact ? openContactMenu : undefined;

                  const onMouseLeave = 
                    isServices ? scheduleCloseServicesMenu :
                    isPray ? scheduleClosePrayMenu :
                    isProducts ? scheduleCloseProductsMenu :
                    isContact ? scheduleCloseContactMenu : undefined;

                  const toggle = 
                    isServices ? toggleServicesMenu :
                    isPray ? togglePrayMenu :
                    isProducts ? toggleProductsMenu :
                    isContact ? toggleContactMenu : undefined;

                  return (
                    <div
                      key={link.label}
                      className="relative group/nav shrink-0"
                      onMouseEnter={onMouseEnter}
                      onMouseLeave={onMouseLeave}
                    >
                      {hasDropdown ? (
                        <button
                          onClick={toggle}
                          className="text-[11px] lg:text-[12px] xl:text-[13px] font-sans font-extrabold uppercase tracking-wider transition-colors flex items-center px-2 py-1 lg:px-2.5 lg:py-1.5 text-white whitespace-nowrap cursor-pointer shrink-0"
                        >
                          <span className="relative inline-block pb-0.5 whitespace-nowrap">
                            {link.label}
                            <span
                              className={`absolute left-0 -bottom-0.5 h-0.5 bg-white transition-all duration-300 ease-out ${
                                isActive || isMenuOpen ? 'w-full' : 'w-0 group-hover/nav:w-full'
                              }`}
                            />
                          </span>
                          <ChevronDown size={13} className={`ml-1 transition-transform duration-200 shrink-0 ${isMenuOpen ? 'rotate-180 text-[#9e164a]' : ''}`} />
                        </button>
                      ) : (
                        <Link
                          to={link.path}
                          onClick={(e) => handleNavClick(e, link.path)}
                          className="text-[11px] lg:text-[12px] xl:text-[13px] font-sans font-extrabold uppercase tracking-wider transition-colors flex items-center px-2 py-1 lg:px-2.5 lg:py-1.5 text-white whitespace-nowrap shrink-0"
                        >
                          <span className="relative inline-block pb-0.5 whitespace-nowrap">
                            {link.label}
                            <span
                              className={`absolute left-0 -bottom-0.5 h-0.5 bg-white transition-all duration-300 ease-out ${
                                isActive ? 'w-full' : 'w-0 group-hover/nav:w-full'
                              }`}
                            />
                          </span>
                        </Link>
                      )}

                      {/* Contact Us Dropdown directly under Contact Us button */}
                      {isContact && contactMenuOpen && (
                        <div
                          onMouseEnter={openContactMenu}
                          onMouseLeave={scheduleCloseContactMenu}
                          style={{ top: barHeight + primaryHeaderHeight }}
                          className="hidden md:block fixed left-1/2 -translate-x-1/2 w-[760px] max-w-[95vw] z-[80] animate-fade-in origin-top"
                        >
                          <div className="bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-100 p-6 sm:p-7">
                            {/* WhatsApp Quick Chat */}
                            <div className="group/wa bg-slate-50 border border-slate-200/80 rounded-xl p-4 mb-5 flex items-center justify-between gap-5 transition-colors duration-300 hover:bg-emerald-50/70 hover:border-emerald-300">
                              <h4 className="font-sans font-extrabold text-sm text-slate-500 uppercase tracking-wider shrink-0 inline-block origin-left animate-text-pulse transition-colors duration-300 group-hover/wa:text-emerald-800">
                                WhatsApp Support
                              </h4>
                              <div className="flex items-center gap-2">
                                <a
                                  href={WHATSAPP_LINKS.spiritualMale}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 rounded-lg bg-white hover:bg-emerald-600 text-slate-700 hover:text-white py-3 px-4 border border-emerald-200 text-sm font-bold transition-colors duration-200"
                                >
                                  <WhatsAppIcon size={16} />
                                  <span>Male</span>
                                </a>
                                <a
                                  href={WHATSAPP_LINKS.spiritualFemale}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 rounded-lg bg-white hover:bg-emerald-600 text-slate-700 hover:text-white py-3 px-4 border border-emerald-200 text-sm font-bold transition-colors duration-200"
                                >
                                  <WhatsAppIcon size={16} />
                                  <span>Female</span>
                                </a>
                                <a
                                  href={WHATSAPP_LINKS.sales}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 rounded-lg bg-white hover:bg-emerald-600 text-slate-700 hover:text-white py-3 px-4 border border-emerald-200 text-sm font-bold transition-colors duration-200"
                                >
                                  <WhatsAppIcon size={16} />
                                  <span>Sales</span>
                                </a>
                              </div>
                            </div>

                            {/* Navigation Links */}
                            <div className="space-y-2.5">
                              {contactLinkItems.length > 0 ? (
                                contactLinkItems
                                  .filter((item) => chatWidgetVisible || !isChatWithUs(item.title))
                                  .map((item) => {
                                  const Icon = getNavIcon(item.iconName);
                                  const content = (
                                    <>
                                      <div
                                        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden"
                                        style={{ backgroundColor: item.bgColor, boxShadow: `0 6px 16px ${hexToRgba(item.bgColor, 0.45)}` }}
                                      >
                                        {item.iconImageUrl ? (
                                          <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                          <Icon size={16} color={item.iconColor} />
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <span
                                          className="font-sans font-extrabold text-[12px] tracking-wider uppercase leading-snug block"
                                          style={{ color: item.textColor }}
                                        >
                                          {item.title}
                                        </span>
                                        <p className="text-slate-500 text-xs font-normal leading-snug mt-0">
                                          {item.description}
                                        </p>
                                      </div>
                                    </>
                                  );

                                  if (isChatWithUs(item.title)) {
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                          setContactMenuOpen(false);
                                          openLiveChat();
                                        }}
                                        className="w-full flex items-center gap-3 group cursor-pointer transition hover:translate-x-1 text-left"
                                      >
                                        {content}
                                      </button>
                                    );
                                  }

                                  return (
                                    <Link
                                      key={item.id}
                                      to={resolveItemHref(item)}
                                      onClick={() => setContactMenuOpen(false)}
                                      className="w-full flex items-center gap-3 group cursor-pointer transition hover:translate-x-1 text-left"
                                    >
                                      {content}
                                    </Link>
                                  );
                                })
                              ) : (
                                CONTACT_LINKS_FALLBACK
                                  .filter((link) => chatWidgetVisible || !isChatWithUs(link.title))
                                  .map((link) => {
                                  const content = (
                                    <>
                                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 ${link.circleBg} ${link.shadowColor} group-hover:scale-105 transition-transform`}>
                                        <link.icon size={16} className="text-white" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <span className={`font-sans font-extrabold text-[12px] tracking-wider uppercase leading-snug block ${link.titleColor}`}>
                                          {link.title}
                                        </span>
                                        <p className="text-slate-500 text-xs font-normal leading-snug mt-0">
                                          {link.desc}
                                        </p>
                                      </div>
                                    </>
                                  );

                                  if (isChatWithUs(link.title)) {
                                    return (
                                      <button
                                        key={link.title}
                                        type="button"
                                        onClick={() => {
                                          setContactMenuOpen(false);
                                          openLiveChat();
                                        }}
                                        className="w-full flex items-center gap-3 group cursor-pointer transition hover:translate-x-1 text-left"
                                      >
                                        {content}
                                      </button>
                                    );
                                  }

                                  return (
                                    <Link
                                      key={link.title}
                                      to={link.href}
                                      onClick={() => setContactMenuOpen(false)}
                                      className="w-full flex items-center gap-3 group cursor-pointer transition hover:translate-x-1 text-left"
                                    >
                                      {content}
                                    </Link>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Products Dropdown directly under Products button */}
                      {isProducts && productsMenuOpen && (
                        <div
                          onMouseEnter={openProductsMenu}
                          onMouseLeave={scheduleCloseProductsMenu}
                          className="hidden md:block absolute left-1/2 -translate-x-1/2 top-full pt-2 w-[760px] max-w-[95vw] z-[80] animate-fade-in origin-top"
                        >
                          <div className="bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-100 p-7 sm:p-8">
                            <div className="space-y-4">
                              {impactItems.map((item) => {
                                const Icon = getNavIcon(item.iconName);
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                      setProductsMenuOpen(false);
                                      if (item.pageEnabled && item.slug) {
                                        navigate(resolveItemHref(item));
                                      } else {
                                        setImpactPopupItem(item);
                                      }
                                    }}
                                    className="w-full flex items-center gap-5 group cursor-pointer transition hover:translate-x-1 text-left"
                                  >
                                    <div
                                      className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden"
                                      style={{ backgroundColor: item.bgColor, boxShadow: `0 4px 14px ${hexToRgba(item.bgColor, 0.4)}` }}
                                    >
                                      {item.iconImageUrl ? (
                                        <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
                                      ) : (
                                        <Icon size={24} color={item.iconColor} />
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="relative pr-11">
                                        <span
                                          className="font-sans font-extrabold text-[14px] tracking-wider uppercase leading-snug block whitespace-nowrap"
                                          style={{ color: item.textColor }}
                                        >
                                          {item.title}
                                        </span>
                                        <div
                                          className="absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-transparent nav-arrow-hover transition-colors duration-200"
                                          style={{ ['--hover-bg' as any]: hexToRgba(item.bgColor, 0.15) }}
                                        >
                                          <ArrowUpRight size={20} className="opacity-70 group-hover:opacity-100 transition-opacity" style={{ color: item.textColor }} />
                                        </div>
                                      </div>
                                      <p className="text-slate-500 text-sm font-normal leading-snug mt-0">
                                        {item.description}
                                      </p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Pray For Dropdown directly under Pray For button */}
                      {isPray && prayMenuOpen && (
                        <div
                          onMouseEnter={openPrayMenu}
                          onMouseLeave={scheduleClosePrayMenu}
                          style={{ top: barHeight + primaryHeaderHeight }}
                          className="hidden md:block fixed left-1/2 -translate-x-1/2 w-[760px] max-w-[95vw] z-[80] animate-fade-in origin-top"
                        >
                          <div className="bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-100 p-7 sm:p-8">
                            <div className="space-y-6">
                              {auraHealingItems.map((item) => {
                                const Icon = getNavIcon(item.iconName);
                                return (
                                  <Link
                                    key={item.id}
                                    to={resolveItemHref(item)}
                                    onClick={() => setPrayMenuOpen(false)}
                                    className="w-full flex items-center gap-5 group cursor-pointer transition hover:translate-x-1 text-left"
                                  >
                                    <div
                                      className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden"
                                      style={{ backgroundColor: item.bgColor, boxShadow: `0 4px 14px ${hexToRgba(item.bgColor, 0.4)}` }}
                                    >
                                      {item.iconImageUrl ? (
                                        <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
                                      ) : (
                                        <Icon size={24} color={item.iconColor} />
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <span
                                        className="font-sans font-extrabold text-[14px] tracking-wider uppercase leading-snug block"
                                        style={{ color: item.textColor }}
                                      >
                                        {item.title}
                                      </span>
                                      <p className="text-slate-500 text-sm font-normal leading-snug mt-0">
                                        {item.description}
                                      </p>
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Services Dropdown directly under Services button */}
                      {isServices && servicesMenuOpen && (
                        <div
                          onMouseEnter={openServicesMenu}
                          onMouseLeave={scheduleCloseServicesMenu}
                          style={{ top: barHeight + primaryHeaderHeight }}
                          className="hidden md:block fixed left-1/2 -translate-x-1/2 w-[930px] lg:w-[980px] max-w-[95vw] z-[80] animate-fade-in origin-top"
                        >
                          <div className="bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-100 p-6 flex gap-6">
                            {/* Left Sidebar Panel */}
                            <div className="w-[258px] shrink-0 pr-5 border-r border-slate-100">
                              <h4 className="font-sans font-extrabold text-xs text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-3">
                                Spiritual Services
                              </h4>
                              <nav className="flex flex-col space-y-1">
                                <Link
                                  to={ALL_TALISMANS_LINK.href}
                                  onClick={(e) => {
                                    setServicesMenuOpen(false);
                                    handleNavClick(e, ALL_TALISMANS_LINK.href);
                                  }}
                                  className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg text-[12.5px] font-sans font-bold tracking-wider uppercase text-slate-500 hover:text-[#9e164a] hover:bg-slate-50 transition group"
                                >
                                  <ALL_TALISMANS_LINK.icon size={13} className="text-slate-400 group-hover:text-[#9e164a] group-hover:scale-125 transition-transform duration-200 shrink-0" />
                                  <span className="truncate">{ALL_TALISMANS_LINK.label}</span>
                                </Link>

                                {talismanCategories.map((category) => {
                                  const expanded = openTalismanCategory === category.id;
                                  const CategoryIcon = getNavIcon(category.iconName);
                                  return (
                                    <div
                                      key={category.id}
                                      className="relative"
                                      onMouseEnter={() => openTalismanFlyout(category.id)}
                                      onMouseLeave={scheduleCloseTalismanFlyout}
                                    >
                                      <button
                                        type="button"
                                        className={`w-full flex items-center gap-2.5 py-1.5 px-2 rounded-lg text-[12.5px] font-sans font-bold tracking-wider uppercase transition group cursor-pointer ${
                                          expanded ? 'bg-slate-50' : 'text-slate-500 hover:bg-slate-50'
                                        }`}
                                        style={expanded ? { color: category.textColor } : undefined}
                                      >
                                        {category.iconImageUrl ? (
                                          <img src={category.iconImageUrl} alt="" className="w-[13px] h-[13px] rounded-full object-cover shrink-0" />
                                        ) : (
                                          <CategoryIcon
                                            size={13}
                                            className="shrink-0 transition-transform duration-200 group-hover:scale-125"
                                            style={{ color: expanded ? category.textColor : undefined }}
                                          />
                                        )}
                                        <span className="flex-1 text-left truncate">{category.title}</span>
                                        <ChevronRight
                                          size={12}
                                          className={`shrink-0 transition-transform ${expanded ? 'translate-x-0.5' : 'text-slate-400'}`}
                                          style={{ color: expanded ? category.textColor : undefined }}
                                        />
                                      </button>

                                      {expanded && (
                                        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-[90] w-[460px] bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.25)] border-2 border-slate-200 p-5 animate-fade-in">
                                          <h5
                                            className="font-sans font-extrabold text-[11px] uppercase tracking-wider pb-2.5 mb-3 border-b border-slate-100"
                                            style={{ color: category.textColor }}
                                          >
                                            {category.title}
                                          </h5>
                                          <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                                            {category.items.map((item) => {
                                              const ItemIcon = getNavIcon(item.iconName);
                                              return (
                                                <Link
                                                  key={item.id}
                                                  to={resolveItemHref(item)}
                                                  onClick={(e) => {
                                                    setServicesMenuOpen(false);
                                                    setOpenTalismanCategory(null);
                                                    handleNavClick(e, resolveItemHref(item));
                                                  }}
                                                  className="flex items-center gap-3 group/item cursor-pointer transition hover:translate-x-1"
                                                >
                                                  <div
                                                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 group-hover/item:scale-105 transition-transform overflow-hidden"
                                                    style={{ backgroundColor: item.bgColor, boxShadow: `0 4px 14px ${hexToRgba(item.bgColor, 0.4)}` }}
                                                  >
                                                    {item.iconImageUrl ? (
                                                      <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                      <ItemIcon size={18} color={item.iconColor} />
                                                    )}
                                                  </div>
                                                  <span
                                                    className="font-sans font-extrabold text-[12px] tracking-wide uppercase leading-snug"
                                                    style={{ color: item.textColor }}
                                                  >
                                                    {item.title}
                                                  </span>
                                                </Link>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </nav>
                            </div>

                            {/* Right Main Grid */}
                            <div
                              className={`flex-1 min-w-0 transition-all duration-200 ${
                                openTalismanCategory ? 'blur-sm opacity-60 pointer-events-none select-none' : ''
                              }`}
                            >
                              <h4 className="font-sans font-extrabold text-xs text-slate-400 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4">
                                Spiritual Products & Services
                              </h4>

                              {/* 2-Column Grid matching Divi screenshot */}
                              <div className="grid grid-cols-2 gap-x-6 gap-y-3.5">
                                {servicesGridItems.map((item) => {
                                  const Icon = getNavIcon(item.iconName);
                                  return (
                                    <Link
                                      key={item.id}
                                      to={resolveItemHref(item)}
                                      onClick={() => setServicesMenuOpen(false)}
                                      className="flex items-center gap-3 group cursor-pointer transition hover:translate-x-1 text-left"
                                    >
                                      <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden"
                                        style={{ backgroundColor: item.bgColor, boxShadow: `0 4px 14px ${hexToRgba(item.bgColor, 0.4)}` }}
                                      >
                                        {item.iconImageUrl ? (
                                          <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                          <Icon size={18} color={item.iconColor} />
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span
                                            className="font-sans font-extrabold text-[12px] tracking-wider uppercase leading-snug"
                                            style={{ color: item.textColor }}
                                          >
                                            {item.title}
                                          </span>
                                          {item.badgeText && (
                                            <span
                                              className="text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-tight"
                                              style={{ backgroundColor: item.badgeColor || item.bgColor }}
                                            >
                                              {item.badgeText}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-slate-500 text-[11px] font-normal leading-tight mt-0.5 truncate">
                                          {item.description}
                                        </p>
                                      </div>
                                    </Link>
                                  );
                                })}
                              </div>

                              {/* Bottom Full-Width Pill Button */}
                              <Link
                                to="/services"
                                onClick={() => setServicesMenuOpen(false)}
                                className="w-full py-3.5 px-6 rounded-full text-white font-sans font-extrabold text-xs uppercase tracking-widest text-center shadow-lg bg-[#9e164a] hover:bg-[#7d1139] shadow-[0_8px_20px_rgba(158,22,74,0.35)] transition-all block mt-5"
                              >
                                EXPLORE ALL SERVICES & SOLUTIONS
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              <div className="flex items-center gap-3 border-l border-white/10 pl-4 sm:pl-6 shrink-0">
                  {/* Site Search (menu items & pages) */}
                  <MenuSearch />

                  {/* Language Switcher */}
                  <LanguageSwitcher />

                  {/* Cart Icon (Desktop) */}
                  <Link to="/cart" className="relative p-2 transition-colors text-white/70 hover:text-white">
                    <ShoppingCart size={24} />
                    {cartCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-md border-2 border-white">
                        {cartCount}
                      </span>
                    )}
                  </Link>

                  {/* Auth Menu (Desktop) */}
                  {isAuthenticated && user ? (
                    <div className="relative">
                      <button 
                        onClick={() => setUserMenuOpen(!userMenuOpen)}
                        className={`flex items-center gap-2 font-bold text-sm transition-transform text-white ${userMenuOpen ? 'scale-110' : ''}`}
                      >
                         <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white border-2 transition-colors ${userMenuOpen ? 'border-accent-300 bg-accent-600' : 'border-transparent bg-accent-500'}`}>
                            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                         </div>
                      </button>
                      
                      {/* Dropdown Menu */}
                      {userMenuOpen && (
                         <>
                           <div className="fixed inset-0 z-[90]" onClick={() => setUserMenuOpen(false)} />
                           <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] border border-slate-100 overflow-hidden animate-fade-in z-[100] origin-top-right ring-1 ring-black/5">
                              <div className="px-5 py-4 border-b border-slate-50 bg-slate-50/50">
                                 <p className="text-sm font-bold text-spirit-900 truncate">{user.name}</p>
                                 <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
                              </div>
                              <div className="p-2">
                                <Link
                                  to="/dashboard"
                                  onClick={() => setUserMenuOpen(false)}
                                  className="w-full text-left px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 hover:text-spirit-900 rounded-xl flex items-center gap-3 transition-colors font-medium mb-1"
                                >
                                   <LayoutGrid size={16} />
                                   <span>My Dashboard</span>
                                </Link>
                                <Link
                                  to="/dashboard?tab=orders"
                                  onClick={() => setUserMenuOpen(false)}
                                  className="w-full text-left px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 hover:text-spirit-900 rounded-xl flex items-center gap-3 transition-colors font-medium mb-1"
                                >
                                   <Package size={16} />
                                   <span>My Orders</span>
                                </Link>
                                <Link
                                  to="/cart"
                                  onClick={() => setUserMenuOpen(false)}
                                  className="w-full text-left px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 hover:text-spirit-900 rounded-xl flex items-center gap-3 transition-colors font-medium mb-1"
                                >
                                   <ShoppingCart size={16} />
                                   <span>Cart</span>
                                </Link>
                                <button
                                  onClick={handleLogout}
                                  className="w-full text-left px-4 py-3 text-sm text-red-500 hover:bg-red-50 hover:text-red-700 rounded-xl flex items-center gap-3 transition-colors font-medium"
                                >
                                   <LogOut size={16} />
                                   <span>Sign Out</span>
                                </button>
                              </div>
                           </div>
                         </>
                      )}
                    </div>
                  ) : (
                    <Link
                        to="/login"
                        className="text-xs font-bold px-5 py-1.5 rounded-full transition-all bg-[#9e164a] text-white hover:bg-[#7d1139] shadow-sm"
                    >
                        Login
                    </Link>
                  )}
              </div>
            </div>

            {/* Mobile Actions */}
            <div className="flex md:hidden items-center gap-2.5">
               {/* Mobile Donate Now */}
               <button
                 onClick={() => setIsDonationModalOpen(true)}
                 className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold uppercase bg-gradient-to-r from-[#9e164a] to-[#7d1139] text-white shadow-sm whitespace-nowrap cursor-pointer"
               >
                 <Heart size={12} className="fill-current" />
                 <span>Donate</span>
               </button>

               {/* Cart Icon (Mobile) */}
               <Link to="/cart" className="relative p-2 transition-colors text-white/70">
                <ShoppingCart size={24} />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-md border-2 border-white">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Mobile Menu Button */}
              <button
                className="p-2 rounded-lg transition-colors text-white hover:bg-white/10"
                onClick={() => setIsOpen(!isOpen)}
              >
                {isOpen ? <X size={28} /> : <Menu size={28} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {isOpen && (
          <div className="md:hidden bg-white absolute top-full left-0 w-full shadow-2xl border-t border-slate-100 animate-fade-in-up max-h-[calc(100vh-80px)] overflow-y-auto">
            <div className="flex flex-col py-6 px-6 space-y-5">
              <MenuSearch variant="mobile" onNavigate={() => setIsOpen(false)} />

              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.path}
                  onClick={(e) => handleNavClick(e, link.path)}
                  className="text-lg font-serif font-bold text-spirit-900 hover:text-[#9e164a] flex items-center justify-between group py-0.5"
                >
                  {link.label}
                  <div className="w-2 h-2 rounded-full bg-[#9e164a] opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </Link>
              ))}
              
              {/* Instant WhatsApp Support on Mobile */}
              <div className="border-t border-slate-100 pt-3">
                {/* Box 1: Spiritual Person */}
                <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-2xl p-2.5 mb-2.5 shadow-sm">
                  <p className="text-[11px] font-sans font-extrabold uppercase tracking-wider text-emerald-800 mb-2 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-emerald-600" />
                    <span>Chat With Spiritual Person</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={WHATSAPP_LINKS.spiritualMale}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-emerald-600 hover:text-white px-3 py-2 transition-all border border-emerald-200 shadow-sm"
                    >
                      <UserIcon size={14} className="text-emerald-700" />
                      <span className="text-xs font-bold text-slate-800">Male</span>
                    </a>
                    <a
                      href={WHATSAPP_LINKS.spiritualFemale}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-emerald-600 hover:text-white px-3 py-2 transition-all border border-emerald-200 shadow-sm"
                    >
                      <UserIcon size={14} className="text-emerald-700" />
                      <span className="text-xs font-bold text-slate-800">Female</span>
                    </a>
                  </div>
                </div>

                {/* Box 2: Sales Person Highlighted Box */}
                <div className="bg-accent-50/80 border-2 border-accent-200 rounded-2xl p-2.5 shadow-sm">
                  <p className="text-[11px] font-sans font-extrabold uppercase tracking-wider text-[#7d1139] mb-1.5 flex items-center gap-1.5">
                    <ShoppingBag size={13} className="text-[#9e164a]" />
                    <span>Store Orders Support</span>
                  </p>
                  <a
                    href={WHATSAPP_LINKS.sales}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-[#9e164a] hover:text-white px-3 py-2 transition-all border border-accent-200 shadow-sm w-full"
                  >
                    <ShoppingBag size={14} className="text-[#9e164a]" />
                    <span className="text-xs font-bold text-slate-800">Chat with Sales Person</span>
                  </a>
                </div>
              </div>

              {/* Embossed Categories in Mobile Menu */}
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Popular Categories</p>
                <div className="grid grid-cols-2 gap-2">
                  {PRODUCTS_GRID.slice(0, 6).map((item) => (
                    <Link
                      key={item.label}
                      to="/store"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200 shadow-[0_2px_8px_rgba(0,0,0,0.06)] active:scale-95 transition-all"
                    >
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-gradient-to-br ${item.gradient} text-white shadow-sm`}>
                        <item.icon size={14} />
                      </div>
                      <span className="text-xs font-bold text-slate-800 truncate">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                  <Link 
                    to="/cart"
                    onClick={() => setIsOpen(false)}
                    className="text-lg font-serif font-bold text-spirit-900 hover:text-accent-600 flex items-center justify-between group"
                  >
                    Shopping Cart
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-sans text-slate-500">({cartCount})</span>
                      <ShoppingCart size={20} />
                    </div>
                  </Link>

                  {isAuthenticated && user ? (
                     <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-full bg-accent-500 flex items-center justify-center text-white font-bold">
                              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                           </div>
                           <div>
                               <p className="font-bold text-spirit-900">{user.name}</p>
                               <p className="text-xs text-slate-500">Logged In</p>
                           </div>
                        </div>
                        <Link to="/dashboard" onClick={() => setIsOpen(false)} className="text-spirit-600 font-bold flex items-center gap-2"><LayoutGrid size={18}/> My Dashboard</Link>
                        <Link to="/dashboard?tab=orders" onClick={() => setIsOpen(false)} className="text-spirit-600 font-bold flex items-center gap-2"><Package size={18}/> My Orders</Link>
                        <button onClick={handleLogout} className="text-red-500 font-bold text-sm text-left flex items-center gap-2"><LogOut size={18}/> Logout</button>
                     </div>
                  ) : (
                    <Link 
                        to="/login"
                        onClick={() => setIsOpen(false)}
                        className="block w-full text-center bg-[#9e164a] text-white font-bold py-3 rounded-full"
                    >
                        Login / Sign Up
                    </Link>
                  )}

                  {/* Mobile Drawer Language Switcher */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Language</span>
                    <LanguageSwitcher variant="mobile" onNavigate={() => setIsOpen(false)} />
                  </div>

                  {/* Mobile Drawer Donate Button */}
                  <button
                    onClick={() => { setIsOpen(false); setIsDonationModalOpen(true); }}
                    className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-[#9e164a] to-[#7d1139] text-white font-bold py-3 rounded-full text-sm shadow-md cursor-pointer mt-3"
                  >
                    <Heart size={16} className="fill-current" />
                    <span>Donate Now (Sadaqah)</span>
                  </button>
              </div>
            </div>
          </div>
        )}

        {/* Our Impact — Cause Detail Popup */}
        {impactPopupItem && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 animate-fade-in">
            <div
              className="absolute inset-0 bg-spirit-900/80 backdrop-blur-sm"
              onClick={() => setImpactPopupItem(null)}
            ></div>
            <div className="bg-white rounded-3xl w-full max-w-md relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100">
              <button
                onClick={() => setImpactPopupItem(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors bg-slate-100 hover:bg-slate-200 p-1.5 rounded-full z-10"
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <div className="p-6 sm:p-7">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 mb-4 overflow-hidden"
                  style={{ backgroundColor: impactPopupItem.bgColor, boxShadow: `0 6px 16px ${hexToRgba(impactPopupItem.bgColor, 0.45)}` }}
                >
                  {impactPopupItem.iconImageUrl ? (
                    <img src={impactPopupItem.iconImageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    React.createElement(getNavIcon(impactPopupItem.iconName), { size: 26, color: impactPopupItem.iconColor })
                  )}
                </div>
                <h3
                  className="font-sans font-extrabold text-base uppercase tracking-wide leading-snug mb-3 pr-6"
                  style={{ color: impactPopupItem.textColor }}
                >
                  {impactPopupItem.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                  {impactPopupItem.message}
                </p>
                <div
                  className="rounded-xl border px-4 py-3 mb-6"
                  style={{ backgroundColor: hexToRgba(impactPopupItem.bgColor, 0.1), borderColor: hexToRgba(impactPopupItem.bgColor, 0.25) }}
                >
                  <p className="font-sans font-extrabold text-sm leading-snug" style={{ color: impactPopupItem.textColor }}>
                    {impactPopupItem.contributionText}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setImpactPopupItem(null);
                    setIsDonationModalOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-full text-white font-sans font-extrabold text-xs uppercase tracking-widest text-center shadow-lg bg-[#9e164a] hover:bg-[#7d1139] shadow-[0_8px_20px_rgba(158,22,74,0.35)] transition-all"
                >
                  <Heart size={14} className="fill-current" />
                  <span>Contribute Now</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Global Donation Modal */}
        <DonationModal
          isOpen={isDonationModalOpen}
          onClose={() => setIsDonationModalOpen(false)}
        />

      </header>

      {/* Daily Duaa Bar */}
      <div className="w-full">
        <DailyDuaa />
      </div>
      </div>
    </>
  );
};

export default Header;
