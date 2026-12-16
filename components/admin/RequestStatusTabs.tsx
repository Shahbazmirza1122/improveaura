import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, ListOrdered, Clock, CheckCircle2, Search, X, LucideIcon } from 'lucide-react';
import { RequestBucketTab } from '../../lib/leadStatus';

const TABS: { key: RequestBucketTab; label: string; icon: LucideIcon }[] = [
  { key: 'new', label: 'New Requests', icon: Sparkles },
  { key: 'all', label: 'All Requests', icon: ListOrdered },
  { key: 'pending', label: 'Pending Requests', icon: Clock },
  { key: 'approved', label: 'Approved Requests', icon: CheckCircle2 },
];

interface RequestStatusTabsProps {
  active: RequestBucketTab;
  onChange: (tab: RequestBucketTab) => void;
  counts: Record<RequestBucketTab, number>;
  // Optional — when passed, a search icon renders at the end of the same
  // tab pill; clicking it opens a small popup with the actual input instead
  // of taking up permanent space in the row.
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
}

// The "New Requests / All Requests / Pending Requests / Approved Requests"
// tab row shown at the top of every Spiritual Requests view (Overview and
// each per-service category). Kept as one shared component so the sequence
// and styling can't drift between the two places that render it.
//
// Sticky by default: Admin's content area (`<main>`, bg-gray-50) is the
// scrolling ancestor these pages render inside, so `sticky top-0` pins this
// bar to the top of that view as the request list scrolls underneath it.
// The bg-gray-50 + padding on the outer wrapper gives it an opaque backdrop
// (matching the page background) so rows scrolling past don't show through.
export const RequestStatusTabs: React.FC<RequestStatusTabsProps> = ({ active, onChange, counts, search }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSearchOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    searchInputRef.current?.focus();
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isSearchOpen]);

  const hasActiveSearch = !!search?.value.trim();

  return (
    <div className="sticky top-0 z-20 bg-gray-50 py-3 -my-3">
      <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1.5 rounded-xl border border-gray-200 shadow-sm">
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                isActive ? 'bg-white text-spirit-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
              <span
                className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  isActive ? 'bg-spirit-50 text-spirit-700' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}

        {search && (
          <div className="relative ml-auto" ref={searchBoxRef}>
            <button
              type="button"
              onClick={() => setIsSearchOpen((open) => !open)}
              title="Search"
              className={`flex items-center justify-center w-9 h-9 rounded-lg transition cursor-pointer ${
                hasActiveSearch || isSearchOpen
                  ? 'bg-white text-spirit-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-white/60'
              }`}
            >
              <Search size={16} />
            </button>

            {isSearchOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 max-w-[85vw] bg-white rounded-xl border border-gray-200 shadow-lg p-2.5 z-30">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={search.placeholder || 'Search...'}
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:border-spirit-700 transition"
                  />
                  {search.value && (
                    <button
                      type="button"
                      onClick={() => search.onChange('')}
                      title="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-0.5 rounded-full cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RequestStatusTabs;
