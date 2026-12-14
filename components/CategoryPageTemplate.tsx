import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Phone, PanelLeftClose, PanelLeftOpen, Book, ArrowRight } from 'lucide-react';
import { getNavIcon } from '../lib/navMenuData';
import { type CategoryPageExtras, DEFAULT_PAGE_EXTRAS } from '../lib/categoryPageExtras';
import { type BlogPost } from '../types';
import { getBlogPostUrl } from '../lib/slug';
import SpotlightArticle from './SpotlightArticle';
import { TypewriterText } from './TypewriterText';

const TYPEWRITER_SPEED_MAP: Record<string, number> = { fast: 20, slow: 80, 'very-slow': 150, normal: 50 };

const BLOCK_GRID_COLS = 8;
const BLOCK_GRID_ROWS = 4;

// Admin picks a column count (1-4); each maps to a responsive grid so it
// still reflows sensibly on smaller screens.
const ARTICLE_COLUMN_CLASSES: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export interface CategoryGridItem {
  id: string;
  title: string;
  iconName?: string;
  href?: string;
}

interface CategoryPageTemplateProps {
  title: React.ReactNode;
  description?: string;
  heroImageUrl?: string;
  heroBgColor?: string;
  heroTextColor?: string;
  gridItems: CategoryGridItem[];
  extras?: CategoryPageExtras;
  /** Other categories to list in the collapsible sidebar below the hero
   * (admin-managed in future — for now, passed in by each page). */
  categories?: CategoryGridItem[];
  categoriesLabel?: string;
  currentCategoryId?: string;
  /** Resolved articles to show (admin picks which ones; layout comes from
   * extras.articles.columns/rows). Already filtered/ordered by the caller. */
  articles?: BlogPost[];
  children?: React.ReactNode;
}

// Shared "category landing page" layout: dark hero, an optional collapsible
// sidebar listing other categories, a grid of the category's sub-items, an
// optional CTA strip, and an optional numbered process section — used by
// pages/MenuItemPage.tsx (nav menu categories) and
// pages/ServiceCategoryPage.tsx (service_categories) so both look identical.
export const CategoryPageTemplate: React.FC<CategoryPageTemplateProps> = ({
  title,
  description,
  heroImageUrl,
  heroBgColor,
  heroTextColor,
  gridItems,
  extras,
  categories = [],
  categoriesLabel = 'Categories',
  currentCategoryId,
  articles = [],
  children,
}) => {
  const cta = extras?.cta;
  const process = extras?.process;
  const articlesConfig = extras?.articles;
  const visibleArticles =
    articlesConfig?.enabled && articles.length > 0
      ? articles.slice(0, (articlesConfig.columns || 3) * (articlesConfig.rows || 2))
      : [];
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const hasSidebar = categories.length > 0;

  // Hero entrance animation (admin-configurable — see
  // lib/categoryPageExtras.ts CategoryPageHero). Gated by `mounted` so CSS
  // transitions (zoom/fade/slide) actually have a "before" state to animate
  // from; keyframe-based effects (headingAnimation/textAnimation/blocks) just
  // play once on mount regardless.
  const hero = { ...DEFAULT_PAGE_EXTRAS.hero, ...(extras?.hero || {}) };
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const imageTransition = hero.imageTransition || 'none';
  let imageClass = 'opacity-100';
  switch (imageTransition) {
    case 'zoom':
      imageClass = `transform transition-transform duration-[8000ms] ease-out ${mounted ? 'scale-110' : 'scale-100'}`;
      break;
    case 'fade':
      imageClass = `transition-opacity duration-1000 ease-out ${mounted ? 'opacity-100' : 'opacity-0'}`;
      break;
    case 'slide-left':
      imageClass = `transform transition-transform duration-1000 ease-out ${mounted ? 'translate-x-0' : 'translate-x-full'}`;
      break;
    case 'slide-right':
      imageClass = `transform transition-transform duration-1000 ease-out ${mounted ? 'translate-x-0' : '-translate-x-full'}`;
      break;
    default:
      imageClass = 'opacity-100';
  }

  const headingAnimation = hero.headingAnimation || 'fade-in-up';
  let headingAnimClass = 'opacity-0';
  let isHeadingTypewriter = false;
  if (headingAnimation === 'none') headingAnimClass = 'opacity-100';
  else if (headingAnimation === 'typewriter') {
    isHeadingTypewriter = true;
    headingAnimClass = 'opacity-100';
  } else headingAnimClass = `animate-${headingAnimation}`;

  const textAnimation = hero.textAnimation || 'fade-in-up';
  let textAnimClass = 'opacity-0';
  let isTextTypewriter = false;
  if (textAnimation === 'none') textAnimClass = 'opacity-100';
  else if (textAnimation === 'typewriter') {
    isTextTypewriter = true;
    textAnimClass = 'opacity-100';
  } else textAnimClass = `animate-${textAnimation}`;

  const typewriterSpeed = TYPEWRITER_SPEED_MAP[hero.typewriterSpeed] ?? 50;
  const heroTitleText = typeof title === 'string' ? title : '';

  const mainContent = (
    <div className="flex-1 min-w-0 flex flex-col px-4 sm:px-6 lg:px-10">
      {/* Sub-item grid */}
      {gridItems.length > 0 && (
        <div className="w-full py-14 sm:py-16">
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {gridItems.map((item) => {
              const Icon = getNavIcon(item.iconName || '');
              // Same color-swap hover treatment as the "Free Worldwide
              // Shipping / Secure Checkout / Authentic & Blessed" trust
              // badges on the home page (components/ShopByCategorySection.tsx).
              const Card = (
                <div className="group h-full bg-[#2b0a16] hover:bg-[#ffd4df] border border-[#2b0a16] hover:border-[#9e164a] rounded-2xl px-4 py-8 flex flex-col items-center justify-center text-center gap-3 shadow-lg transition-all duration-300 hover:-translate-y-1">
                  <div className="w-12 h-12 rounded-xl bg-white/10 group-hover:bg-[#9e164a]/10 flex items-center justify-center transition-colors duration-300">
                    <Icon size={22} className="text-white group-hover:text-[#7d1139] transition-colors duration-300" strokeWidth={1.75} />
                  </div>
                  <span className="text-white group-hover:text-[#7d1139] font-sans font-bold text-sm leading-snug transition-colors duration-300">
                    {item.title}
                  </span>
                </div>
              );
              return item.href ? (
                <Link key={item.id} to={item.href} className="block h-full">
                  {Card}
                </Link>
              ) : (
                <div key={item.id} className="h-full">
                  {Card}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CTA strip */}
      {cta?.enabled && (
        <div className="w-full relative z-10">
          <div className="bg-gradient-to-r from-[#9e164a] to-[#7d1139] rounded-2xl shadow-[0_15px_40px_rgba(158,22,74,0.35)] p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
            {cta.phone && (
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                  <Phone size={20} className="text-white" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">{cta.heading}</p>
                  <p className="text-lg font-serif font-bold text-white">{cta.phone}</p>
                </div>
              </div>
            )}
            {cta.description && (
              <p className="text-sm text-white/85 flex-1 text-center sm:text-left leading-relaxed">{cta.description}</p>
            )}
            <Link
              to={cta.buttonLink || '/contact'}
              className="shrink-0 bg-black hover:bg-white/10 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-md transition whitespace-nowrap"
            >
              {cta.buttonText || 'Make Appointment'}
            </Link>
          </div>
        </div>
      )}

      {/* Process steps */}
      {process?.enabled && process.steps.length > 0 && (
        <div className="w-full py-16 sm:py-20 text-center">
          {process.badge && (
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-accent-400 bg-accent-500/10 border border-accent-500/30 rounded-full px-4 py-1.5 mb-4">
              {process.badge}
            </span>
          )}
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-2">{process.heading}</h2>
          {process.subheading && (
            <p className="text-sm text-white/60 max-w-xl mx-auto mb-10">{process.subheading}</p>
          )}
          <div className="relative flex flex-col sm:flex-row items-center sm:items-start justify-center gap-10 sm:gap-6">
            {process.steps.slice(0, 3).map((step, idx) => (
              <div key={idx} className="relative flex-1 max-w-[220px] flex flex-col items-center">
                <div className="w-16 h-16 rounded-full border-2 border-accent-500/40 flex items-center justify-center mb-4 bg-white/[0.04] shadow-sm relative z-10">
                  <span className="text-accent-400 font-serif font-bold text-lg">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm mb-1.5">{step.title}</h3>
                <p className="text-xs text-white/50 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Articles */}
      {visibleArticles.length > 0 && (
        <div className="w-full py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-8 text-center">
            Articles &amp; Insights
          </h2>
          <div className={`grid ${ARTICLE_COLUMN_CLASSES[articlesConfig?.columns || 3] || ARTICLE_COLUMN_CLASSES[3]} gap-6 sm:gap-8`}>
            {visibleArticles.map((post) => (
              <Link
                to={getBlogPostUrl(post)}
                key={post.id}
                className="bg-white rounded-3xl border border-spirit-100 shadow-lg overflow-hidden flex flex-col h-[420px] group/article"
              >
                <div className="h-48 relative overflow-hidden shrink-0">
                  <img
                    src={post.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e'}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover/article:scale-110"
                  />
                  <span className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-spirit-800 shadow-sm">
                    {post.category || 'Wisdom'}
                  </span>
                </div>
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="font-serif font-bold text-lg text-spirit-900 mb-2.5 line-clamp-2 leading-tight">
                    {post.title}
                  </h3>
                  <p className="text-slate-500 text-sm line-clamp-3 mb-3 flex-grow">{post.excerpt}</p>
                  <div className="w-full bg-spirit-50 text-spirit-900 font-bold py-3 rounded-xl group-hover/article:bg-spirit-900 group-hover/article:text-white transition-colors flex items-center justify-center gap-2 text-sm mt-auto">
                    <Book size={16} /> <span>Read Article</span>
                    <ArrowRight className="w-4 h-4 group-hover/article:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {children}
    </div>
  );

  return (
    <div className="w-full flex flex-col min-h-[70vh]">
      {/* Hero */}
      <div className="relative w-full overflow-hidden">
        {heroImageUrl ? (
          <img
            src={heroImageUrl}
            alt={heroTitleText}
            className={`absolute inset-0 w-full h-full object-cover object-center ${imageClass}`}
          />
        ) : (
          <div className="absolute inset-0" style={{ backgroundColor: heroBgColor || '#1a0a12' }} />
        )}

        {/* "Blocks Reveal" transition: a grid of solid tiles covers the image
            and shrinks/fades away in a staggered wave on mount. */}
        {imageTransition === 'blocks' && (
          <div
            className="absolute inset-0 grid pointer-events-none"
            style={{ gridTemplateColumns: `repeat(${BLOCK_GRID_COLS}, 1fr)`, gridTemplateRows: `repeat(${BLOCK_GRID_ROWS}, 1fr)` }}
          >
            {Array.from({ length: BLOCK_GRID_COLS * BLOCK_GRID_ROWS }).map((_, idx) => (
              <span
                key={idx}
                className={mounted ? 'animate-block-reveal' : ''}
                style={{ backgroundColor: heroBgColor || '#1a0a12', animationDelay: `${idx * 25}ms` }}
              />
            ))}
          </div>
        )}

        <div className="absolute inset-0 bg-black/55" />
        <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 sm:py-24 text-center">
          <div
            className={`text-3xl sm:text-5xl font-serif font-bold mb-4 ${headingAnimClass}`}
            style={{ color: heroTextColor || '#ffffff' }}
          >
            {isHeadingTypewriter && heroTitleText ? (
              <TypewriterText text={heroTitleText} speed={typewriterSpeed} />
            ) : (
              <h1>{title}</h1>
            )}
          </div>
          {description && (
            <div className={`text-sm sm:text-base text-white/80 max-w-2xl mx-auto leading-relaxed ${textAnimClass}`}>
              {isTextTypewriter ? (
                <TypewriterText text={description} speed={typewriterSpeed} />
              ) : (
                <p>{description}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Spotlight: the latest published blog article, always shown right
          below the hero regardless of what else is on this category page. */}
      <div className="bg-black">
        <SpotlightArticle />
      </div>

      {/* Below the hero: one single-color section (like the site footer —
          components/Footer.tsx uses the same bg-black). A small circular
          toggle button opens/closes the categories sidebar, which is flush
          against the left edge with no gap; the main content fills the rest. */}
      <div className="relative w-full bg-black flex items-start">
        {hasSidebar && isSidebarOpen && (
          <aside className="shrink-0 w-64 bg-black border-r border-white/10 lg:sticky lg:top-0 lg:self-stretch">
            <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
              <span className="text-xs font-sans font-extrabold uppercase tracking-wider text-white/60">
                {categoriesLabel}
              </span>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                title="Hide categories"
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-white hover:bg-white/90 transition"
              >
                <PanelLeftClose size={14} className="text-black" />
              </button>
            </div>
            <nav className="p-3 flex flex-col gap-1">
              {categories.map((cat) => {
                const Icon = getNavIcon(cat.iconName || '');
                const isActive = cat.id === currentCategoryId;
                return (
                  <Link
                    key={cat.id}
                    to={cat.href || '#'}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold transition ${
                      isActive ? 'bg-white text-black' : 'text-white/70 hover:bg-white/10'
                    }`}
                  >
                    <Icon size={15} className={`shrink-0 ${isActive ? 'text-black' : 'text-white/50'}`} />
                    <span className="flex-1 truncate">{cat.title}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        )}

        {hasSidebar && !isSidebarOpen && (
          <div className="absolute top-5 left-5 z-20">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              title="Show categories"
              className="animate-vibrate flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full bg-[#9e164a] hover:bg-[#7d1139] shadow-xl ring-4 ring-[#ffd4df] active:scale-95 hover:scale-105 transition-all duration-200 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <PanelLeftOpen size={12} className="text-white" />
              </span>
              <span className="text-white text-[11px] font-bold uppercase tracking-wide whitespace-nowrap">
                Click Me
              </span>
            </button>
          </div>
        )}

        {mainContent}
      </div>
    </div>
  );
};

export default CategoryPageTemplate;
