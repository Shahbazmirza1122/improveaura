import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import {
  type NavMenuItem,
  type NavMenuSection,
  fetchPublicNavMenu,
  getNavIcon,
  resolveItemHref,
} from '../lib/navMenuData';

// Every header mega-menu's items are searchable from one box, whether they
// resolve to a hand-set href or a generated /menu/:slug page.
const SEARCHABLE_SECTIONS: NavMenuSection[] = [
  'spiritual_services_categories',
  'spiritual_services_grid',
  'aura_healing',
  'our_impact',
  'contact_links',
];

const SECTION_LABELS: Record<string, string> = {
  spiritual_services_categories: 'Spiritual Services',
  spiritual_services_grid: 'Spiritual Services',
  aura_healing: 'Aura Healing',
  our_impact: 'Our Impact',
  contact_links: 'Contact Us',
};

interface MenuSearchProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

const MenuSearch: React.FC<MenuSearchProps> = ({ variant = 'desktop', onNavigate }) => {
  const isMobile = variant === 'mobile';
  const [isOpen, setIsOpen] = useState(isMobile);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<NavMenuItem[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [topOffset, setTopOffset] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const ensureLoaded = async () => {
    if (items !== null || isLoading) return;
    setIsLoading(true);
    try {
      const results = await Promise.all(SEARCHABLE_SECTIONS.map((s) => fetchPublicNavMenu(s)));
      setItems(results.flat());
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isMobile) ensureLoaded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile]);

  useEffect(() => {
    if (isMobile) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobile]);

  // Full-width popup sits flush under the fixed header/announcement bar,
  // whatever its current height (it can change with scroll/announcement state).
  useEffect(() => {
    if (isMobile) return;
    const updateOffset = () => {
      const wrapper = document.getElementById('main-fixed-nav-wrapper');
      if (wrapper) setTopOffset(wrapper.getBoundingClientRect().bottom);
    };
    updateOffset();
    if (!isOpen) return;
    window.addEventListener('resize', updateOffset);
    window.addEventListener('scroll', updateOffset, true);
    return () => {
      window.removeEventListener('resize', updateOffset);
      window.removeEventListener('scroll', updateOffset, true);
    };
  }, [isMobile, isOpen]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !items) return [];
    return items
      .filter((item) => !!resolveItemHref(item))
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [items, query]);

  const handleSelect = (item: NavMenuItem) => {
    navigate(resolveItemHref(item));
    setQuery('');
    if (!isMobile) setIsOpen(false);
    onNavigate?.();
  };

  const resultsPanel = (
    <>
      {isLoading ? (
        <p className="text-xs text-slate-400 px-4 py-3">Loading...</p>
      ) : !query.trim() ? (
        <p className="text-xs text-slate-400 px-4 py-3">Start typing to search every menu item &amp; page.</p>
      ) : matches.length === 0 ? (
        <p className="text-xs text-slate-400 px-4 py-3">No matches found.</p>
      ) : (
        matches.map((item) => <SearchResultRow key={item.id} item={item} onClick={() => handleSelect(item)} />)
      )}
    </>
  );

  if (isMobile) {
    return (
      <div className="relative">
        <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3.5 py-2.5 border border-slate-200">
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-700 shrink-0">
              <X size={15} />
            </button>
          )}
        </div>
        {query.trim() && (
          <div className="mt-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
            {resultsPanel}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setIsOpen((v) => !v);
          ensureLoaded();
        }}
        className="p-2 rounded-full transition-colors text-white/70 hover:text-white hover:bg-white/10"
        aria-label="Search menu"
      >
        <Search size={19} />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-x-0 bottom-0 z-[95] bg-black/40 animate-fade-in"
            style={{ top: topOffset }}
            onClick={() => setIsOpen(false)}
          />
          <div
            style={{ top: topOffset, height: '20vh' }}
            className="fixed left-1/2 -translate-x-1/2 w-[60%] z-[96] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.18)] animate-fade-in flex items-center overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute top-0.5 right-0.5 text-slate-400 bg-slate-100 hover:text-white hover:bg-spirit-700 p-1 rounded-full transition-colors z-10"
              aria-label="Close search"
            >
              <X size={15} />
            </button>

            <div className="w-full max-w-3xl mx-auto pl-[5%] pr-12">
              <div className="flex items-center gap-3 bg-slate-50/40 border-2 border-slate-200/40 focus-within:border-spirit-600 focus-within:bg-white rounded-xl px-4 py-3 transition-colors">
                <Search size={20} className="text-spirit-700 shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search"
                  className="w-full bg-transparent text-base sm:text-lg font-semibold text-slate-900 outline-none placeholder:text-slate-400 placeholder:font-medium"
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const SearchResultRow: React.FC<{ item: NavMenuItem; onClick: () => void }> = ({ item, onClick }) => {
  const Icon = getNavIcon(item.iconName);
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition"
    >
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
        style={{ backgroundColor: item.bgColor }}
      >
        {item.iconImageUrl ? (
          <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <Icon size={14} color={item.iconColor} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-slate-800 truncate">{item.title}</p>
        <p className="text-[10px] text-slate-400 truncate">{SECTION_LABELS[item.section] || item.section}</p>
      </div>
    </button>
  );
};

export default MenuSearch;
