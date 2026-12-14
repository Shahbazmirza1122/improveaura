
import React, { useEffect, useState } from 'react';
import { ArrowRight, CircleX, ChevronRight, ChevronLeft, Globe, Sparkles, Search, TrendingUp, HandHeart } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { BlogPost } from '../types';
import { supabase } from '../lib/supabase';
import { getBlogPostUrl } from '../lib/slug';
import { usePageSections } from '../hooks/usePageSections';
import DynamicSection from '../components/DynamicSection';
import { applySeoMeta } from '../lib/seoMeta';

// --- Dummy Data for Demonstration ---
import { BlogSectionsRenderer } from '../components/BlogSectionsRenderer';
import { SpiritualRequestModal } from '../components/SpiritualRequestModal';

const dummyLatestPost: BlogPost = {
  id: 'd1',
  title: "Finding Stillness: The Power of a Silent Heart in a Noisy World",
  excerpt: "In an age of constant distraction, the ancient practice of cultivating inner silence offers a profound sanctuary. Discover how to quiet the mind, connect with your soul, and find unshakable peace amidst the chaos of modern life.",
  content: "Full content here...",
  author: "Imam Al-Ghazali",
  date: "July 28, 2024",
  imageUrl: "https://images.unsplash.com/photo-1475113548554-5a36f1f523d6?q=80&w=1920&auto=format&fit=crop",
  category: "Mindfulness",
  isLatest: true
};

const dummyOtherPosts: BlogPost[] = [
  {
    id: 'd2',
    title: "The Alchemy of Dua: Turning Desires into Divine Connection",
    excerpt: "Dua is not merely a list of requests; it is the soul's conversation with its Creator. Learn how to transform your supplications into a powerful tool for spiritual growth and manifestation.",
    content: "...",
    author: "Rumi",
    date: "July 22, 2024",
    imageUrl: "https://images.unsplash.com/photo-1593225232335-3738b6f35334?q=80&w=800&auto=format&fit=crop",
    category: "Spirituality"
  },
  {
    id: 'd3',
    title: "Decoding Dreams: A Spiritual Guide to Your Inner World",
    excerpt: "Our dreams are a sacred bridge to the subconscious and the unseen. This guide provides an introduction to interpreting dream symbols from a spiritual perspective.",
    content: "...",
    author: "Ibn Sirin",
    date: "July 15, 2024",
    imageUrl: "https://images.unsplash.com/photo-1532325329166-d9b9333a469a?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom"
  },
  {
    id: 'd4',
    title: "The Evil Eye: Understanding and Protection in the Modern Age",
    excerpt: "Explore the ancient concept of the 'evil eye' (Nazar) and discover practical spiritual remedies and daily practices to protect your energy and blessings from envy.",
    content: "...",
    author: "Improveaura",
    date: "July 08, 2024",
    imageUrl: "https://images.unsplash.com/photo-1559819225-3b2a578358ab?q=80&w=800&auto=format&fit=crop",
    category: "Protection"
  },
   {
    id: 'd5',
    title: "Gratitude as a Gateway to Abundance",
    excerpt: "Shifting your focus from what's lacking to what you have is the first step towards attracting more blessings. Learn the spiritual mechanics of gratitude (Shukr).",
    content: "...",
    author: "Yasmin Mogahed",
    date: "July 01, 2024",
    imageUrl: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?q=80&w=800&auto=format&fit=crop",
    category: "Spirituality"
  },
  {
    id: 'd6',
    title: "Warding Off Whispers: A Guide to Overcoming Waswasa",
    excerpt: "Intrusive thoughts (waswasa) can disturb our peace and worship. Discover Quranic and Prophetic methods to find refuge and regain mental clarity and focus.",
    content: "...",
    author: "Imam An-Nawawi",
    date: "June 24, 2024",
    imageUrl: "https://images.unsplash.com/photo-1542382257-80ded14b0a88?q=80&w=800&auto=format&fit=crop",
    category: "Protection"
  },
   {
    id: 'd7',
    title: "The Healing Power of Forgiveness",
    excerpt: "Holding onto resentment is a heavy spiritual burden. Explore the transformative power of forgiveness for others and for oneself as a path to inner freedom.",
    content: "...",
    author: "Rumi",
    date: "June 17, 2024",
    imageUrl: "https://images.unsplash.com/photo-1519415943484-2fa18734d0ac?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom"
  },
  {
    id: 'd8',
    title: "The Gentle Art of Sabr: Finding Strength in Patience",
    excerpt: "Sabr (patience) is more than just waiting; it is a state of active endurance and trust in the divine plan. Learn how to cultivate this beautiful virtue to navigate life's trials with grace.",
    content: "...",
    author: "Ibn Qayyim Al-Jawziyya",
    date: "June 10, 2024",
    imageUrl: "https://images.unsplash.com/photo-1543373014-cfe4f4bc1cdf?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom"
  },
  {
    id: 'd9',
    title: "Cleansing Your Aura: A Daily Ritual for Spiritual Clarity",
    excerpt: "Our energy field absorbs the noise of daily life. Learn simple, authentic practices to clear negativity and restore a radiant, peaceful aura.",
    content: "...",
    author: "Hakeem Luqman",
    date: "June 03, 2024",
    imageUrl: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?q=80&w=800&auto=format&fit=crop",
    category: "Aura & Energy"
  },
  {
    id: 'd10',
    title: "Signs of Nazar: Recognizing and Reversing the Evil Eye",
    excerpt: "Envy carries a real spiritual weight. Discover the traditional signs of Nazar and the Prophetic remedies used to protect and reverse its effects.",
    content: "...",
    author: "Imam Al-Ghazali",
    date: "May 27, 2024",
    imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=800&auto=format&fit=crop",
    category: "Evil Eye & Protection"
  },
  {
    id: 'd11',
    title: "Hikmat Remedies for Everyday Ailments",
    excerpt: "Long before modern medicine, Islamic Hikmat offered gentle, natural remedies rooted in Prophetic tradition. Explore time-tested cures for common ailments.",
    content: "...",
    author: "Hakeem Luqman",
    date: "May 20, 2024",
    imageUrl: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?q=80&w=800&auto=format&fit=crop",
    category: "Islamic Remedies"
  },
  {
    id: 'd12',
    title: "What Your Dreams Are Trying to Tell You",
    excerpt: "Dreams have long been considered a window to the unseen. Learn how classical Islamic dream interpretation reads the symbols that visit us at night.",
    content: "...",
    author: "Ibn Sirin",
    date: "May 13, 2024",
    imageUrl: "https://images.unsplash.com/photo-1455642305367-68834a9d4337?q=80&w=800&auto=format&fit=crop",
    category: "Dream Meanings"
  },
  {
    id: 'd13',
    title: "Stories of Transformation: Lives Touched by Sadaqah Jariyah",
    excerpt: "Behind every sponsored Quran and every funded well is a story of real change. Read how ongoing charity continues to transform lives.",
    content: "...",
    author: "Improveaura",
    date: "May 06, 2024",
    imageUrl: "https://images.unsplash.com/photo-1609599006353-e629aaabfeae?q=80&w=800&auto=format&fit=crop",
    category: "Impact Stories"
  },
  {
    id: 'd14',
    title: "The Spiritual Science of Isme Azam",
    excerpt: "The Greatest Name carries a weight unlike any other dhikr. Learn its proper etiquette and the protection it offers when recited with sincerity.",
    content: "...",
    author: "Imam Al-Ghazali",
    date: "Apr 29, 2024",
    imageUrl: "https://images.unsplash.com/photo-1609599006353-e629aaabfeae?q=80&w=800&auto=format&fit=crop",
    category: "Islamic Remedies"
  },
  {
    id: 'd15',
    title: "Recurring Dreams: What Islam Says About Repeated Visions",
    excerpt: "When the same dream returns night after night, tradition says it carries a message worth paying attention to. Here's how to read it.",
    content: "...",
    author: "Ibn Sirin",
    date: "Apr 22, 2024",
    imageUrl: "https://images.unsplash.com/photo-1455642305367-68834a9d4337?q=80&w=800&auto=format&fit=crop",
    category: "Dream Meanings"
  }
];

const Blog: React.FC = () => {
  const { sections: pageSections } = usePageSections('/blog');
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [featuredPosts, setFeaturedPosts] = useState<BlogPost[]>([]);
  const [gridPosts, setGridPosts] = useState<BlogPost[]>([]);
  const [allPagePosts, setAllPagePosts] = useState<BlogPost[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [officialCategories, setOfficialCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [currentLang, setCurrentLang] = useState<'en' | 'ur'>('en');
  const [searchInput, setSearchInput] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isSpiritualRequestModalOpen, setIsSpiritualRequestModalOpen] = useState(false);
  const POSTS_PER_PAGE = 6;

  const categoryFilter = searchParams.get('category');
  const searchFilter = searchParams.get('search');

  useEffect(() => {
    const siteName = "Improveaura";
    const title = categoryFilter
      ? `${categoryFilter} Articles | ${siteName} Journal`
      : searchFilter
      ? `Search: "${searchFilter}" | ${siteName} Journal`
      : `Spiritual Journal & Blog | ${siteName}`;
    const description = categoryFilter
      ? `Explore our collection of articles on ${categoryFilter} — authentic spiritual guidance, duas, and healing wisdom from ${siteName}.`
      : `Authentic spiritual guidance, Islamic healing wisdom, dua, and Istikhara insights from the ${siteName} journal.`;

    const cleanup = applySeoMeta({
      title,
      description,
      canonical: window.location.origin + '/blog',
      type: 'website',
    });

    return cleanup;
  }, [categoryFilter, searchFilter]);

  useEffect(() => {
    setSearchInput(searchFilter || '');
  }, [searchFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, searchFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) {
      setSearchParams({ search: trimmed }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleLanguageToggle = () => {
    const newLang = currentLang === 'en' ? 'ur' : 'en';
    
    // Google Translate uses .goog-te-combo to change language programmatically
    const gtSelect = document.querySelector('.goog-te-combo') as HTMLSelectElement;
    if (gtSelect) {
      gtSelect.value = newLang;
      gtSelect.dispatchEvent(new Event('change'));
      setCurrentLang(newLang);
    } else {
      setTimeout(() => {
        const retrySelect = document.querySelector('.goog-te-combo') as HTMLSelectElement;
        if (retrySelect) {
            retrySelect.value = newLang;
            retrySelect.dispatchEvent(new Event('change'));
            setCurrentLang(newLang);
        }
      }, 500);
    }
  };

  useEffect(() => {
    if (!categoryFilter && !searchFilter) {
        window.scrollTo(0, 0);
    }

    const fetchPosts = async () => {
        setLoading(true);
        
        let query = supabase
            .from('posts')
            .select('*')
            .eq('status', 'published')
            .neq('category', '_page_section_')
            .neq('category', '_form_lead_')
            .neq('category', '_banner_')
            .neq('category', '_blog_section_')
            .neq('category', '_blog_category_')
            .order('created_at', { ascending: false });

        try {
            const [postsRes, sectionsRes, categoriesRes] = await Promise.all([
              query,
              supabase.from('posts').select('*').eq('category', '_blog_section_').order('created_at', { ascending: true }),
              supabase.from('posts').select('*').eq('category', '_blog_category_').order('created_at', { ascending: true })
            ]);

            if (categoriesRes.data) {
                setOfficialCategories(categoriesRes.data.map((c: any) => c.title));
            }

            let rawPosts: BlogPost[];
            if (postsRes.error || !postsRes.data || postsRes.data.length === 0) {
                rawPosts = [dummyLatestPost, ...dummyOtherPosts];
            } else {
                const allParsed = (postsRes.data || []).map((p: any) => {
                    const relatedRaw = p.related_ids || p.relatedIds;
                    let tags: string[] | undefined;
                    if (Array.isArray(relatedRaw) && relatedRaw.length > 0) {
                        try {
                            const parsed = JSON.parse(relatedRaw[0]);
                            if (Array.isArray(parsed.tags)) tags = parsed.tags;
                        } catch (e) {}
                    }
                    return {
                        ...p,
                        imageUrl: p.image_url || p.imageUrl,
                        relatedIds: relatedRaw,
                        isLatest: p.is_latest || p.isLatest,
                        tags,
                    };
                });
                
                const validPagePosts = allParsed.filter(p => p.status !== 'draft');
                setAllPagePosts(validPagePosts);
                
                rawPosts = allParsed.filter((p: any) => {
                  let displaySection = 'all';
                  try {
                      if (p.relatedIds) {
                         const idData = Array.isArray(p.relatedIds) ? p.relatedIds[0] : p.relatedIds;
                         if (idData && typeof idData === 'string') {
                             const config = JSON.parse(idData);
                             displaySection = config.displaySection || 'all';
                         }
                      }
                  } catch(e) {}
                  
                  return !(displaySection && displaySection !== 'all');
                });

                if (rawPosts.length === 0) {
                  rawPosts = [dummyLatestPost, ...dummyOtherPosts];
                }
            }

            setAllPosts(rawPosts);

            if (sectionsRes.data) {
                 const allSections = sectionsRes.data.map(s => {
                     let config: any = {};
                     try { config = JSON.parse(s.content) } catch(e) {}
                     return { id: s.id, title: s.title, subtitle: s.excerpt, config };
                 });
                 setSections(allSections.filter(s => {
                     const pages = s.config.displayPages || (s.config.displayPage ? [s.config.displayPage] : ['all']);
                     return pages.includes('blog') || pages.includes('all');
                 }));
            }

            // Apply filters
            let filtered = [...rawPosts];
            if (categoryFilter) {
              filtered = filtered.filter(p => p.category?.toLowerCase() === categoryFilter.toLowerCase());
            }

            if (searchFilter) {
                const lowerQ = searchFilter.toLowerCase();
                filtered = filtered.filter(p =>
                    p.title.toLowerCase().includes(lowerQ) ||
                    (p.content && p.content.toLowerCase().includes(lowerQ)) ||
                    p.excerpt.toLowerCase().includes(lowerQ) ||
                    (p.tags && p.tags.some(t => t.toLowerCase().includes(lowerQ)))
                );
            }

            // Top 3 featured cards
            if (!categoryFilter && !searchFilter) {
              const fallbackPool = [dummyLatestPost, ...dummyOtherPosts];
              const top3 = filtered.slice(0, 3);
              // Ensure we always have 3 cards if possible
              if (top3.length < 3) {
                for (const fb of fallbackPool) {
                  if (top3.length < 3 && !top3.some(item => item.id === fb.id)) {
                    top3.push(fb);
                  }
                }
              }
              setFeaturedPosts(top3);

              // Fill the Article Grid with a few rows of demo content when
              // real posts are scarce, so the layout (and pagination) stay
              // populated until more real posts are published — once there
              // are enough real posts this fallback never kicks in.
              const GRID_FALLBACK_TARGET = 13;
              const grid = filtered.slice(3);
              if (grid.length < GRID_FALLBACK_TARGET) {
                const usedIds = new Set([...top3.map(p => p.id), ...grid.map(p => p.id)]);
                for (const fb of fallbackPool) {
                  if (grid.length >= GRID_FALLBACK_TARGET) break;
                  if (!usedIds.has(fb.id)) {
                    grid.push(fb);
                    usedIds.add(fb.id);
                  }
                }
              }
              setGridPosts(grid);
            } else {
              setFeaturedPosts(filtered.slice(0, 3));
              setGridPosts(filtered.slice(3));
            }
        } catch (err) {
            console.warn("Blog posts fetch failed. Using fallback dummy data");
            const rawPosts = [dummyLatestPost, ...dummyOtherPosts];
            setAllPosts(rawPosts);
            
            let filtered = [...rawPosts];
            if (categoryFilter) {
              filtered = filtered.filter(p => p.category?.toLowerCase() === categoryFilter.toLowerCase());
            }
            if (searchFilter) {
                const lowerQ = searchFilter.toLowerCase();
                filtered = filtered.filter(p => 
                    p.title.toLowerCase().includes(lowerQ) || 
                    p.excerpt.toLowerCase().includes(lowerQ)
                );
            }
            setFeaturedPosts(filtered.slice(0, 3));
            setGridPosts(filtered.slice(3));
        }
        
        setLoading(false);
    };

    fetchPosts();
  }, [categoryFilter, searchFilter]);

  const clearFilters = () => {
      setSearchParams({}, { replace: true });
  };

  const handleCategoryClick = (catName: string) => {
    if (catName === 'all') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ category: catName }, { replace: true });
    }
  };

  // Compute post counts per category from allPosts
  const categoryCounts: { [key: string]: number } = {};
  allPosts.forEach(p => {
    if (p.category) {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    }
  });

  // The menu is driven by the admin-managed category list (created under
  // Blog Post creation in Admin) so a category appears here as soon as it's
  // added, even before any post uses it. Any category found only on posts
  // (e.g. legacy/dummy data not registered in Admin) is appended as a
  // fallback so existing content doesn't disappear from the menu.
  const menuCategoryNames = [
    ...officialCategories,
    ...Object.keys(categoryCounts).filter(
      (cat) => !officialCategories.some((oc) => oc.toLowerCase() === cat.toLowerCase())
    ),
  ];

  const categoriesList = [
    { id: 'all', name: 'All Articles', count: allPosts.length },
    ...menuCategoryNames.map(cat => ({
      id: cat,
      name: cat,
      count: categoryCounts[cat] || 0
    }))
  ];

  // The single large "Featured Article" (replaces the old 3-up featured
  // grid) — only shown on the unfiltered landing view, same condition the
  // old 3-card section used.
  const mainFeatured = !categoryFilter && !searchFilter ? featuredPosts[0] : undefined;

  // "Popular" sidebar widget — the next few most recent posts after the
  // featured one, so the sidebar stays populated even with very few real
  // posts in the database.
  const sidebarPosts = [...featuredPosts.slice(mainFeatured ? 1 : 0), ...gridPosts].slice(0, 4);

  const totalPages = Math.max(1, Math.ceil(gridPosts.length / POSTS_PER_PAGE));
  const paginatedGridPosts = gridPosts.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE,
  );

  // Mirrors the condition for the final branch of the loading/sections/empty
  // ternary below — used to show the full-width CTA banner (which lives
  // outside the max-w-7xl wrapper) only when that branch is the one rendering.
  const showArticleContent =
    !loading &&
    !(sections.length > 0 && !categoryFilter && !searchFilter) &&
    !(gridPosts.length === 0 && !mainFeatured);

  return (
    <div className="bg-[#FAF8F5] min-h-screen pb-24 relative overflow-hidden">

      {/* --- Hero Banner: full width (edge-to-edge), left-aligned heading + search --- */}
      <div className="relative w-full h-[320px] sm:h-[360px] md:h-[400px] overflow-hidden shadow-xl bg-spirit-950 mb-6">
        <img
          src="https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1600&q=80"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-spirit-950/95 via-spirit-950/70 to-spirit-950/20" />

        <div className="relative z-10 h-full max-w-7xl mx-auto flex flex-col justify-center px-6 sm:px-10 md:px-14 lg:px-8">
          <div className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-[11px] sm:text-xs font-medium text-white/90 mb-3">
            <Sparkles className="w-3 h-3 text-accent-300" />
            <span>Sacred Insights &amp; Prophetic Healing</span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-white leading-tight mb-3 drop-shadow-xl">
            Spiritual Insights &amp; Sacred Wisdom
          </h1>

          <p className="text-slate-200 text-xs sm:text-sm font-light leading-relaxed mb-6 max-w-md">
            Explore authentic Islamic guidance on aura cleansing, spiritual protection, and Sadaqah Jariyah
          </p>

          <form onSubmit={handleSearchSubmit} className="w-full max-w-xs sm:max-w-sm flex bg-white rounded-full shadow-lg overflow-hidden">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search..."
              className="flex-1 pl-5 pr-2 py-3 text-sm text-slate-700 outline-none min-w-0"
            />
            <button
              type="submit"
              className="px-4 flex items-center justify-center text-spirit-700 hover:text-spirit-900 transition-colors shrink-0"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* --- Category Filter Pills: plain row below the hero --- */}
        <div className="flex items-center justify-between gap-4 mb-10">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {categoriesList.map((cat) => {
              const isActive = (!categoryFilter && cat.id === 'all') || (categoryFilter?.toLowerCase() === cat.id.toLowerCase());
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-spirit-900 text-white font-bold shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-spirit-50 hover:text-spirit-900 border border-slate-200/80'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleLanguageToggle}
            className="hidden sm:flex items-center gap-1.5 text-slate-500 hover:text-spirit-900 transition-colors text-xs font-semibold shrink-0"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{currentLang === 'en' ? 'Translate to Urdu' : 'Switch to English'}</span>
          </button>
        </div>

        {/* Active Filter Pill */}
        {(categoryFilter || searchFilter) && (
            <div className="mb-8 flex justify-center">
                <div className="bg-white px-6 py-2.5 rounded-full shadow-sm border border-spirit-200 flex items-center gap-3 animate-fade-in">
                    <span className="text-gray-500 text-xs font-medium">Active filter:</span>
                    {categoryFilter && (
                      <span className="bg-spirit-100 text-spirit-900 px-3 py-1 rounded-full text-xs font-bold">
                        Category: {categoryFilter}
                      </span>
                    )}
                    {searchFilter && (
                      <span className="bg-spirit-100 text-spirit-900 px-3 py-1 rounded-full text-xs font-bold">
                        Search: "{searchFilter}"
                      </span>
                    )}
                    <button onClick={clearFilters} className="text-gray-400 hover:text-red-500 ml-1 transition-colors" title="Clear filter">
                        <CircleX size={18} />
                    </button>
                </div>
            </div>
        )}

        {loading ? (
             <div className="py-12 animate-pulse">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
                  <div className="lg:col-span-2 h-[220px] bg-slate-200 rounded-3xl" />
                  <div className="h-[220px] bg-slate-200 rounded-3xl" />
                </div>
             </div>
        ) : sections.length > 0 && !categoryFilter && !searchFilter ? (
          <BlogSectionsRenderer sections={sections} allPosts={allPagePosts} />
        ) : gridPosts.length === 0 && !mainFeatured ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-sm mb-12 border border-spirit-100">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-bold font-serif text-spirit-900 mb-2">No articles found</h3>
            <p className="text-slate-500 italic mb-6 text-sm">Try choosing another category or clearing your search.</p>
            <button
              onClick={clearFilters}
              className="bg-spirit-900 text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-spirit-800 transition-colors"
            >
              View All Articles
            </button>
          </div>
        ) : (
            <>
              {/* Spotlight Article: always the latest published post — stays
                  here automatically until a newer post is published, since
                  posts are fetched ordered by created_at desc and this is
                  simply the first one. Full-width row (95%) above the
                  grid/sidebar so the sidebar no longer sits beside it. */}
              {mainFeatured && (
                <Link
                  to={getBlogPostUrl(mainFeatured)}
                  className="group w-[95%] mx-auto bg-white rounded-3xl border border-spirit-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col sm:flex-row relative mb-10"
                >
                  <div className="sm:w-2/5 h-52 sm:h-auto shrink-0 overflow-hidden relative">
                    <img
                      src={mainFeatured.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e"}
                      alt={mainFeatured.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-spirit-950/90 text-white shadow-md backdrop-blur-sm">
                      <Sparkles className="w-3 h-3 text-accent-300" />
                      Spotlight
                    </span>
                  </div>
                  <div className="flex-1 p-6 sm:p-8 flex flex-col justify-center">
                    <span className="inline-block w-fit px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-spirit-50 text-spirit-700 border border-spirit-100 mb-3">
                      {mainFeatured.category || 'Wisdom'}
                    </span>
                    <h2 className="text-lg sm:text-xl md:text-2xl font-serif font-bold text-spirit-900 leading-snug mb-4 line-clamp-3 group-hover:text-spirit-700 transition-colors">
                      {mainFeatured.title}
                    </h2>
                    <span className="inline-flex items-center gap-2 w-fit bg-accent-600 group-hover:bg-accent-700 text-white font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm transition-colors">
                      Read Article
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              )}

              {/* --- Unified 2-Column Layout: [Grid + Pagination] (left) / [Sidebar widgets] (right), the sidebar running continuously beside the grid --- */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
                <div className="lg:col-span-2 space-y-10">
                  {/* Article Grid */}
                  {gridPosts.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <h2 className="text-xl font-serif font-bold text-spirit-900">
                          {categoryFilter ? `${categoryFilter} Articles` : 'More Sacred Insights'}
                        </h2>
                        <span className="text-xs text-slate-500 font-medium">
                          {gridPosts.length} {gridPosts.length === 1 ? 'article' : 'articles'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                        {paginatedGridPosts.map((post) => (
                          <Link
                            to={getBlogPostUrl(post)}
                            key={post.id}
                            className="group bg-white rounded-2xl border border-spirit-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col"
                          >
                            <div className="h-36 sm:h-40 overflow-hidden">
                              <img
                                src={post.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e"}
                                alt={post.title}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              />
                            </div>
                            <div className="p-4 sm:p-5 flex flex-col flex-grow">
                              <span className="inline-block w-fit text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-spirit-50 text-spirit-700 mb-2.5">
                                {post.category || "Wisdom"}
                              </span>
                              <h3 className="font-serif font-bold text-sm sm:text-base text-spirit-900 mb-2 line-clamp-2 leading-snug group-hover:text-spirit-700 transition-colors">
                                {post.title}
                              </h3>
                              <p className="text-slate-500 text-xs line-clamp-2 mb-3 flex-grow font-light leading-relaxed">
                                {post.excerpt}
                              </p>
                              <span className="inline-flex items-center gap-1.5 text-accent-600 font-bold text-xs group-hover:gap-2.5 transition-all mt-auto">
                                Read Article
                                <ArrowRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </Link>
                        ))}
                        {/* Invisible placeholder cells: mirror the real
                            card's classes/line count exactly (not just a
                            min-height guess) so every row — including an
                            all-placeholder row on a partial last page —
                            renders at the same height as a real row. Keeps
                            the grid at a constant row count across every
                            page so the pagination bar below never jumps up
                            or down. */}
                        {Array.from({ length: Math.max(0, POSTS_PER_PAGE - paginatedGridPosts.length) }).map((_, i) => (
                          <div
                            key={`placeholder-${i}`}
                            aria-hidden="true"
                            className="invisible bg-white rounded-2xl border border-transparent overflow-hidden flex flex-col"
                          >
                            <div className="h-36 sm:h-40" />
                            <div className="p-4 sm:p-5 flex flex-col flex-grow">
                              <span className="inline-block w-fit text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full mb-2.5">
                                &nbsp;
                              </span>
                              <h3 className="font-serif font-bold text-sm sm:text-base mb-2 leading-snug">
                                &nbsp;<br />&nbsp;
                              </h3>
                              <p className="text-xs mb-3 flex-grow font-light leading-relaxed">
                                &nbsp;<br />&nbsp;
                              </p>
                              <span className="inline-flex items-center gap-1.5 font-bold text-xs mt-auto">
                                &nbsp;
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-4 mt-8 text-sm">
                          <button
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="flex items-center gap-1 text-slate-600 hover:text-spirit-900 font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            Back
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                            <button
                              key={pageNum}
                              onClick={() => setCurrentPage(pageNum)}
                              className={
                                pageNum === currentPage
                                  ? 'w-8 h-8 rounded-full bg-accent-600 text-white font-bold flex items-center justify-center shrink-0'
                                  : 'text-slate-600 hover:text-spirit-900 font-medium transition-colors'
                              }
                            >
                              {pageNum}
                            </button>
                          ))}
                          <button
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="flex items-center gap-1 text-slate-600 hover:text-spirit-900 font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            Next
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Sidebar — runs continuously beside the featured article + grid above */}
                <aside className="lg:col-span-1 space-y-4">
                  <div className="bg-spirit-900 rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center shadow-sm">
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mb-2.5 shrink-0">
                      <HandHeart className="w-5 h-5 text-accent-300" />
                    </div>
                    <h3 className="text-xs sm:text-sm font-serif font-bold text-white mb-1.5 leading-snug">
                      Unsure What's Blocking Your Peace?
                    </h3>
                    <p className="text-slate-300 text-[11px] leading-relaxed mb-3">
                      Request a personalized reading from our spiritual counselors and find clarity today.
                    </p>
                    <Link
                      to="/contact"
                      className="w-full bg-accent-600 hover:bg-accent-700 text-white font-bold py-2 rounded-full transition-colors text-[11px]"
                    >
                      Get Expert Guidance
                    </Link>
                  </div>

                  <div className="bg-white rounded-2xl border border-spirit-100 shadow-sm overflow-hidden">
                    <div className="h-24 overflow-hidden">
                      <img
                        src="https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=600&q=80"
                        alt="Sponsor a Sacred Quran Preservation Box"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5">
                      <h3 className="font-serif font-bold text-spirit-900 text-xs mb-1 leading-snug">
                        Sponsor a Sacred Quran Preservation Box
                      </h3>
                      <p className="text-slate-500 text-[11px] leading-relaxed mb-2.5">
                        A lasting Sadaqah Jariyah that keeps the Quran preserved for generations.
                      </p>
                      <Link
                        to="/contact"
                        className="inline-flex items-center gap-1.5 text-accent-600 font-bold text-[11px] hover:gap-2.5 transition-all"
                      >
                        Learn More
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>

                  {sidebarPosts.length > 0 && (
                    <div className="bg-white rounded-2xl border border-spirit-100 shadow-sm p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="w-3.5 h-3.5 text-accent-600" />
                        <h3 className="font-serif font-bold text-spirit-900 text-xs">Popular Articles</h3>
                      </div>
                      <div className="space-y-3">
                        {sidebarPosts.map((post, idx) => (
                          <Link
                            to={getBlogPostUrl(post)}
                            key={post.id}
                            className="flex items-start gap-2.5 group"
                          >
                            <span className="shrink-0 w-5 h-5 rounded-full bg-spirit-50 text-spirit-800 font-bold text-[10px] flex items-center justify-center mt-0.5">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <h4 className="text-[11px] font-bold text-spirit-900 leading-snug line-clamp-2 group-hover:text-accent-600 transition-colors">
                                {post.title}
                              </h4>
                              <span className="text-[10px] text-slate-400">{post.date || 'Recent'}</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </aside>
              </div>
            </>
        )}
      </div>

      {/* --- Mid-Page CTA Banner: full width (edge-to-edge), centered text + buttons --- */}
      {showArticleContent && (
        <div className="relative w-full bg-spirit-900 overflow-hidden shadow-xl mt-16 py-10 sm:py-14 px-6">
          <div className="absolute inset-3 sm:inset-4 border border-white/15 rounded-2xl pointer-events-none" />
          <div className="relative z-10 text-center max-w-xl mx-auto">
            <h3 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold text-white mb-2">
              Need a Personalized Spiritual Solution?
            </h3>
            <p className="text-slate-300 text-sm sm:text-base font-light mb-7">
              Request a Custom Taweez or Let Our Experts Choose for You
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsSpiritualRequestModalOpen(true)}
                className="bg-accent-600 hover:bg-accent-700 text-white font-bold px-6 sm:px-7 py-3 rounded-full text-xs sm:text-sm transition-colors shadow-md cursor-pointer"
              >
                Request Now
              </button>
              <Link
                to="/blog?category=Spiritual%20Solutions"
                className="border border-white/40 text-white font-bold px-6 sm:px-7 py-3 rounded-full text-xs sm:text-sm hover:bg-white/10 transition-colors"
              >
                Read Article
              </Link>
            </div>
          </div>
        </div>
      )}

      <SpiritualRequestModal
        isOpen={isSpiritualRequestModalOpen}
        onClose={() => setIsSpiritualRequestModalOpen(false)}
      />

      {/* Dynamic Sections from Elementor Builder */}
      {pageSections.map((sec) => (
        <DynamicSection key={sec.id} section={sec} />
      ))}
    </div>
  );
};

export default Blog;

