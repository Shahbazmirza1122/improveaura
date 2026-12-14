
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Calendar, User, ArrowLeft, ArrowRight, Search, Clock, ChevronRight, Tag, FolderOpen, PanelRightClose, PanelRightOpen, Send, CheckCircle, Book, Globe, Share2, Facebook, Instagram, MessageCircle, Link as LinkIcon } from 'lucide-react';
import { BlogPost } from '../types';
import BlogContentRenderer from '../components/BlogContentRenderer';
import { supabase } from '../lib/supabase';
import { getCoverImageStyle } from '../lib/coverImageCrop';
import { applySeoMeta } from '../lib/seoMeta';
import { extractPlainText } from '../lib/seoText';
import { getBlogPostSlug, getBlogPostUrl } from '../lib/slug';

// --- Dummy Data (Consistent with Blog.tsx but with full content) ---
const createRichContent = (paragraphs: string[], image?: string, quote?: string) => {
    const rows = paragraphs.map((p, i) => ({
        id: `p${i}`,
        columns: [{ id: `c${i}`, width: 100, content: `<p>${p}</p>` }]
    }));

    if (quote) {
        rows.splice(1, 0, {
            id: 'quote',
            columns: [{ id: 'q1', width: 100, content: `<blockquote style='border-left: 4px solid #0d9488; padding-left: 1rem; margin-left: 0; font-style: italic; color: #333;'>${quote}</blockquote>` }]
        });
    }

    if (image) {
        rows.splice(2, 0, {
            id: 'image',
            columns: [{ id: 'i1', width: 100, content: `<img src="${image}" style="width:100%; height:auto; display:block; border-radius: 8px; margin: 1rem 0;" />` }]
        });
    }
    
    return JSON.stringify({ version: 1, rows });
};

const dummyLatestPost: BlogPost = {
  id: 'd1',
  title: "Finding Stillness: The Power of a Silent Heart in a Noisy World",
  excerpt: "In an age of constant distraction, the ancient practice of cultivating inner silence offers a profound sanctuary. Discover how to quiet the mind, connect with your soul, and find unshakable peace amidst the chaos of modern life.",
  content: createRichContent(
    [
      "In an age defined by its relentless pace and constant digital clamor, the search for tranquility has become more urgent than ever. The ancient practice of cultivating inner silence, a cornerstone of many spiritual traditions, offers not just a momentary escape, but a profound and lasting sanctuary.",
      "The path to a silent heart begins with small, intentional steps. It requires a gentle commitment to disengage from the noise and listen to the subtle whispers of the soul.",
      "By integrating these practices into your daily life, you begin to cultivate a heart that remains steady and serene, a silent anchor in the midst of life's unpredictable storms. This inner stillness is your birthright, a source of infinite strength and wisdom waiting to be rediscovered."
    ],
    "https://images.unsplash.com/photo-1508921340878-ba53e1f416c5?q=80&w=1200&auto=format&fit=crop",
    "Within you, there is a stillness and a sanctuary to which you can retreat at any time and be yourself. - Hermann Hesse"
  ),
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
    content: createRichContent(
        ["Dua, or supplication, is one of the most profound and empowering acts of worship in a spiritual journey. It is a direct line of communication with the Divine, a moment where the heart speaks its deepest longings, fears, and hopes.", "True dua is an act of vulnerability and absolute trust. It acknowledges our limitations and recognizes the infinite capacity of our Creator. It transforms a simple wish into a powerful act of faith and connection.", "To elevate your dua, practice sincerity (ikhlas), have unwavering faith (yaqeen) that you will be answered, and be persistent. Your conversation with the Divine is a continuous one, a lifelong practice of turning towards the source of all peace and fulfillment."],
        "https://images.unsplash.com/photo-1587293852726-70cdb168417d?q=80&w=1200&auto=format&fit=crop"
    ),
    author: "Rumi",
    date: "July 22, 2024",
    imageUrl: "https://images.unsplash.com/photo-1593225232335-3738b6f35334?q=80&w=800&auto=format&fit=crop",
    category: "Spirituality"
  },
  {
    id: 'd3',
    title: "Decoding Dreams: A Spiritual Guide to Your Inner World",
    excerpt: "Our dreams are a sacred bridge to the subconscious and the unseen. This guide provides an introduction to interpreting dream symbols from a spiritual perspective.",
    content: "Full content would be rendered here.",
    author: "Ibn Sirin",
    date: "July 15, 2024",
    imageUrl: "https://images.unsplash.com/photo-1532325329166-d9b9333a469a?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom"
  },
  {
    id: 'd4',
    title: "The Evil Eye: Understanding and Protection in the Modern Age",
    excerpt: "Explore the ancient concept of the 'evil eye' (Nazar) and discover practical spiritual remedies and daily practices to protect your energy and blessings from envy.",
    content: "Full content would be rendered here.",
    author: "Improveaura",
    date: "July 08, 2024",
    imageUrl: "https://images.unsplash.com/photo-1559819225-3b2a578358ab?q=80&w=800&auto=format&fit=crop",
    category: "Protection"
  },
   {
    id: 'd5',
    title: "Gratitude as a Gateway to Abundance",
    excerpt: "Shifting your focus from what's lacking to what you have is the first step towards attracting more blessings. Learn the spiritual mechanics of gratitude (Shukr).",
    content: "Full content would be rendered here.",
    author: "Yasmin Mogahed",
    date: "July 01, 2024",
    imageUrl: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?q=80&w=800&auto=format&fit=crop",
    category: "Spirituality"
  },
  {
    id: 'd6',
    title: "Warding Off Whispers: A Guide to Overcoming Waswasa",
    excerpt: "Intrusive thoughts (waswasa) can disturb our peace and worship. Discover Quranic and Prophetic methods to find refuge and regain mental clarity and focus.",
    content: "Full content would be rendered here.",
    author: "Imam An-Nawawi",
    date: "June 24, 2024",
    imageUrl: "https://images.unsplash.com/photo-1542382257-80ded14b0a88?q=80&w=800&auto=format&fit=crop",
    category: "Protection"
  },
   {
    id: 'd7',
    title: "The Healing Power of Forgiveness",
    excerpt: "Holding onto resentment is a heavy spiritual burden. Explore the transformative power of forgiveness for others and for oneself as a path to inner freedom.",
    content: "Full content would be rendered here.",
    author: "Rumi",
    date: "June 17, 2024",
    imageUrl: "https://images.unsplash.com/photo-1519415943484-2fa18734d0ac?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom"
  },
  {
    id: 'd8',
    title: "The Gentle Art of Sabr: Finding Strength in Patience",
    excerpt: "Sabr (patience) is more than just waiting; it is a state of active endurance and trust in the divine plan. Learn how to cultivate this beautiful virtue to navigate life's trials with grace.",
    content: "Full content would be rendered here.",
    author: "Ibn Qayyim Al-Jawziyya",
    date: "June 10, 2024",
    imageUrl: "https://images.unsplash.com/photo-1543373014-cfe4f4bc1cdf?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom"
  }
];


const BlogPostPage: React.FC = () => {
  // Route param is named "slug" (see App.tsx), but a raw post id still
  // resolves too — see matchesLegacyId below, for old shared "/blog/<uuid>" links.
  const { slug: id } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [relevantPosts, setRelevantPosts] = useState<BlogPost[]>([]);
  const [recentPosts, setRecentPosts] = useState<BlogPost[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [currentLang, setCurrentLang] = useState<'en' | 'ur'>('en');

  const handleLanguageToggle = () => {
    const newLang = currentLang === 'en' ? 'ur' : 'en';
    
    // Google Translate uses .goog-te-combo to change language programmatically
    const gtSelect = document.querySelector('.goog-te-combo') as HTMLSelectElement;
    if (gtSelect) {
      gtSelect.value = newLang;
      gtSelect.dispatchEvent(new Event('change'));
      setCurrentLang(newLang);
    } else {
      // Fallback if script hasn't loaded yet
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

  // Comment Form State
  const [commentName, setCommentName] = useState('');
  const [commentEmail, setCommentEmail] = useState('');
  const [commentMessage, setCommentMessage] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentSubmitted, setCommentSubmitted] = useState(false);
  
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [showCopiedToast, setShowCopiedToast] = useState(false);

  const handleShare = async (platform: string) => {
    const url = window.location.href;
    const title = post?.title || 'Check out this post from Improveaura Journal';
    
    setShareMenuOpen(false);

    if (platform === 'copy') {
        try {
            await navigator.clipboard.writeText(url);
            setShowCopiedToast(true);
            setTimeout(() => setShowCopiedToast(false), 2000);
        } catch (err) {
            console.warn('Failed to copy text: ', err);
        }
    } else if (platform === 'whatsapp') {
        console.warn(`https://api.whatsapp.com/send?text=${encodeURIComponent(title + '\n' + url)}`, '_blank');
    } else if (platform === 'facebook') {
        console.warn(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'instagram') {
        // Instagram doesn't have a direct share URL, copy to clipboard instead
        try {
            await navigator.clipboard.writeText(url);
            console.warn('Link copied! Open Instagram to share.');
        } catch (err) {
            console.warn('Failed to copy text: ', err);
        }
    } else if (platform === 'native' && navigator.share) {
        try {
            await navigator.share({
                title,
                url
            });
        } catch (err) {
            console.warn('Error sharing: ', err);
        }
    }
  };


  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchData = async () => {
        setLoading(true);

        let allPosts: BlogPost[];
        try {
            const { data, error } = await supabase
                .from('posts')
                .select('*')
                .eq('status', 'published')
                .neq("category", "_page_section_")
                .neq("category", "_form_lead_")
                .order('created_at', { ascending: false });

            if (error || !data || data.length === 0) {
                 console.warn("Supabase fetch failed or returned no posts. Falling back to dummy data.");
                 allPosts = [dummyLatestPost, ...dummyOtherPosts];
            } else {
                 allPosts = data.map((p: any) => {
                    const relatedRaw = p.related_ids || p.relatedIds;
                    let coverWidth: number | undefined;
                    let coverHeight: number | undefined;
                    let coverCropX: number | undefined;
                    let coverCropY: number | undefined;
                    let coverCropWidth: number | undefined;
                    let coverCropHeight: number | undefined;
                    let legacySlug: string | undefined;
                    let seoKeywords: string | undefined;
                    let tags: string[] | undefined;
                    let metaTitle: string | undefined;
                    let metaDescription: string | undefined;
                    let canonicalUrl: string | undefined;
                    let ogImage: string | undefined;
                    let noindex: boolean | undefined;
                    if (Array.isArray(relatedRaw) && relatedRaw.length > 0) {
                        try {
                            const parsed = JSON.parse(relatedRaw[0]);
                            if (typeof parsed.coverWidth === "number") coverWidth = parsed.coverWidth;
                            if (typeof parsed.coverHeight === "number") coverHeight = parsed.coverHeight;
                            if (typeof parsed.coverCropX === "number") coverCropX = parsed.coverCropX;
                            if (typeof parsed.coverCropY === "number") coverCropY = parsed.coverCropY;
                            if (typeof parsed.coverCropWidth === "number") coverCropWidth = parsed.coverCropWidth;
                            if (typeof parsed.coverCropHeight === "number") coverCropHeight = parsed.coverCropHeight;
                            if (typeof parsed.slug === "string") legacySlug = parsed.slug;
                            if (typeof parsed.seoKeywords === "string") seoKeywords = parsed.seoKeywords;
                            if (Array.isArray(parsed.tags)) tags = parsed.tags;
                            if (typeof parsed.metaTitle === "string") metaTitle = parsed.metaTitle;
                            if (typeof parsed.metaDescription === "string") metaDescription = parsed.metaDescription;
                            if (typeof parsed.canonicalUrl === "string") canonicalUrl = parsed.canonicalUrl;
                            if (typeof parsed.ogImage === "string") ogImage = parsed.ogImage;
                            if (typeof parsed.noindex === "boolean") noindex = parsed.noindex;
                        } catch (e) {}
                    }
                    return {
                        ...p,
                        imageUrl: p.image_url || p.imageUrl,
                        relatedIds: relatedRaw,
                        isLatest: p.is_latest || p.isLatest,
                        coverWidth,
                        coverHeight,
                        coverCropX,
                        coverCropY,
                        coverCropWidth,
                        coverCropHeight,
                        // Real `slug` column wins when set; the JSON-embedded one is only
                        // a fallback for posts saved before that column existed.
                        slug: p.slug || legacySlug,
                        seoKeywords,
                        tags,
                        metaTitle,
                        metaDescription,
                        canonicalUrl,
                        ogImage,
                        noindex,
                    };
                 });
            }
        } catch (e) {
            console.warn("Supabase fetch threw an error. Falling back to dummy data.", e);
            allPosts = [dummyLatestPost, ...dummyOtherPosts];
        }
        
        const cats = new Set(allPosts.map(p => p.category).filter(Boolean));
        setAllCategories(Array.from(cats).sort());

        // Resolved by slug first (the real, readable URL); a raw id match is
        // kept as a fallback so older "/blog/<uuid>" links still resolve —
        // they then get canonicalized to the slug URL below.
        const matchesSlug = (p: BlogPost) => !!id && getBlogPostSlug(p) === id;
        const matchesLegacyId = (p: BlogPost) => String(p.id) === String(id);
        const foundPost = allPosts.find(matchesSlug) || allPosts.find(matchesLegacyId);

        setRecentPosts(allPosts.filter(p => p.id !== foundPost?.id).slice(0, 5));

        if (foundPost) {
            setPost(foundPost);

            if (!matchesSlug(foundPost)) {
                navigate(getBlogPostUrl(foundPost), { replace: true });
            }

            let others: BlogPost[] = [];
            const published = allPosts.filter(p => p.id !== foundPost.id);

            if (foundPost.relatedIds && foundPost.relatedIds.length > 0) {
                others = published.filter(p => foundPost.relatedIds?.includes(p.id));
            } 
            
            if (others.length < 3) {
                const categoryMatches = published.filter(p => p.category === foundPost.category && !others.find(o => o.id === p.id));
                others = [...others, ...categoryMatches];
            }

            if (others.length < 3) {
                const remaining = published.filter(p => !others.find(o => o.id === p.id));
                const randomFill = remaining.slice(0, 3 - others.length);
                others = [...others, ...randomFill];
            }

            setRelevantPosts(others.slice(0, 3));
        } else {
            console.warn(`Post with id "${id}" not found. Navigating back to blog.`);
            navigate('/blog', { replace: true });
        }
        setLoading(false);
    };

    fetchData();
  }, [id, navigate]);

  useEffect(() => {
    if (!post) return;

    const siteName = "Improveaura";
    const title = post.metaTitle || `${post.title} | ${siteName}`;
    const description = post.metaDescription || post.excerpt || extractPlainText(post.content).slice(0, 160);
    const canonical = post.canonicalUrl || window.location.href;
    const image = post.ogImage || post.imageUrl;

    const cleanup = applySeoMeta({
      title,
      description,
      keywords: post.seoKeywords,
      canonical,
      image,
      type: "article",
      noindex: post.noindex,
      structuredData: {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        description,
        image: image ? [image] : undefined,
        datePublished: post.date,
        author: { "@type": "Person", name: post.author },
        publisher: { "@type": "Organization", name: siteName },
        keywords: post.tags?.join(", ") || post.seoKeywords,
        mainEntityOfPage: canonical,
      },
    });

    return cleanup;
  }, [post]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
        navigate(`/blog?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingComment(true);
    // In a real app, you'd send this to a backend. Here we simulate.
    setTimeout(() => {
        setIsSubmittingComment(false);
        setCommentSubmitted(true);
        setCommentName('');
        setCommentEmail('');
        setCommentMessage('');
        setTimeout(() => setCommentSubmitted(false), 5000); // Hide message after 5s
    }, 1000);
  };

  if (loading) {
    return (
        <div className="bg-spirit-50 min-h-screen pt-10 pb-20">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
                {/* Header Actions Skeleton */}
                <div className="flex justify-between mb-6">
                    <div className="h-6 w-32 bg-slate-200 rounded"></div>
                    <div className="h-8 w-32 bg-slate-200 rounded-lg"></div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8 items-start">
                    {/* Main Content Skeleton */}
                    <div className="w-full lg:w-3/4 space-y-8">
                        <div className="bg-white rounded-2xl shadow-sm border border-spirit-100 overflow-hidden">
                            <div className="h-64 md:h-[500px] bg-slate-200 w-full"></div>
                            <div className="p-8 md:p-12 space-y-6">
                                <div className="flex gap-4">
                                    <div className="h-6 w-24 bg-slate-200 rounded-full"></div>
                                    <div className="h-6 w-32 bg-slate-200 rounded-full"></div>
                                </div>
                                <div className="h-12 w-3/4 bg-slate-200 rounded-xl"></div>
                                <div className="space-y-4">
                                    <div className="h-4 w-full bg-slate-200 rounded"></div>
                                    <div className="h-4 w-full bg-slate-200 rounded"></div>
                                    <div className="h-4 w-5/6 bg-slate-200 rounded"></div>
                                    <div className="h-4 w-full bg-slate-200 rounded"></div>
                                </div>
                                <div className="pt-8 border-t border-gray-100">
                                    <div className="h-6 w-48 bg-slate-200 rounded"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Skeleton */}
                    <div className="w-full lg:w-1/4 space-y-8">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-spirit-100 h-32">
                            <div className="h-6 w-1/2 bg-slate-200 rounded mb-4"></div>
                            <div className="h-10 w-full bg-slate-200 rounded-lg"></div>
                        </div>
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-spirit-100 h-64">
                            <div className="h-6 w-1/2 bg-slate-200 rounded mb-4"></div>
                            <div className="space-y-3">
                                {[1,2,3,4].map(i => <div key={i} className="h-8 w-full bg-slate-200 rounded"></div>)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
  }
  
  if (!post) return null;

  return (
    <div className="bg-spirit-50 min-h-screen pt-10 pb-20">
      <div className={`w-full mx-auto transition-all duration-300 ${isSidebarOpen ? 'max-w-[95%] px-4 sm:px-6 lg:px-8' : 'max-w-[96%] px-4 sm:px-6 lg:px-8'}`}>
        
        <div className="sticky top-[41px] md:top-[105px] z-40 py-4 bg-spirit-50/95 backdrop-blur-md rounded-b-xl px-4 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.1)] flex flex-wrap items-center justify-between mb-6 gap-4">
          <Link to="/blog" className="inline-flex items-center text-spirit-600 hover:text-spirit-800 font-medium transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Journal
          </Link>
          <div className="flex items-center gap-4 relative">
              <button 
                  onClick={handleLanguageToggle}
                  className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border border-spirit-200 hover:bg-spirit-50 transition-colors text-sm font-semibold text-spirit-800"
              >
                  <Globe className="w-4 h-4 text-spirit-600" />
                  <span className="hidden sm:inline">{currentLang === 'en' ? 'Translate to Urdu' : 'Switch to English'}</span>
                  <span className="sm:hidden">{currentLang === 'en' ? 'Urdu' : 'English'}</span>
              </button>
              
              <div className="relative">
                  <button 
                      onClick={() => {
                          if (typeof navigator.share === 'function') {
                              handleShare('native');
                          } else {
                              setShareMenuOpen(!shareMenuOpen);
                          }
                      }}
                      className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-sm border border-spirit-200 hover:bg-spirit-50 transition-colors text-sm font-semibold text-spirit-800"
                  >
                      <Share2 className="w-4 h-4 text-spirit-600" />
                      <span className="hidden sm:inline">Share</span>
                  </button>

                  {/* Share Dropdown */}
                  {shareMenuOpen && !navigator.share && (
                      <>
                          <div className="fixed inset-0 z-40" onClick={() => setShareMenuOpen(false)}></div>
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-spirit-100 z-50 overflow-hidden animate-fade-in">
                              <button onClick={() => handleShare('copy')} className="w-full flex items-center px-4 py-3 hover:bg-spirit-50 text-sm text-gray-700 transition">
                                  <LinkIcon className="w-4 h-4 mr-3 text-gray-400" /> Copy Link
                              </button>
                              <button onClick={() => handleShare('whatsapp')} className="w-full flex items-center px-4 py-3 hover:bg-spirit-50 text-sm text-gray-700 transition">
                                  <MessageCircle className="w-4 h-4 mr-3 text-green-500" /> WhatsApp
                              </button>
                              <button onClick={() => handleShare('facebook')} className="w-full flex items-center px-4 py-3 hover:bg-spirit-50 text-sm text-gray-700 transition">
                                  <Facebook className="w-4 h-4 mr-3 text-blue-600" /> Facebook
                              </button>
                              <button onClick={() => handleShare('instagram')} className="w-full flex items-center px-4 py-3 hover:bg-spirit-50 text-sm text-gray-700 transition">
                                  <Instagram className="w-4 h-4 mr-3 text-pink-600" /> Instagram
                              </button>
                          </div>
                      </>
                  )}
              </div>

              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="flex items-center space-x-2 bg-white text-spirit-600 hover:text-spirit-800 hover:bg-spirit-50 px-4 py-2 rounded-lg border border-spirit-200 shadow-sm transition-all font-bold text-sm"
                title={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
              >
                {isSidebarOpen ? <PanelRightClose size={20} /> : <PanelRightOpen size={20} />}
                <span className="hidden sm:inline">{isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}</span>
              </button>
          </div>
        </div>

        {showCopiedToast && (
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-6 py-3 rounded-full shadow-2xl z-50 animate-fade-in flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-400" />
                Link copied to clipboard!
            </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8 items-start relative">
          
          <div className={`${isSidebarOpen ? 'lg:w-3/4' : 'w-full'} transition-all duration-300 space-y-12`}>
            <article className="bg-white shadow-sm overflow-hidden animate-fade-in transition-all duration-300 rounded-2xl border border-spirit-100">
              <div
                className={`overflow-hidden relative ${post.coverWidth && post.coverHeight ? "mx-auto" : "w-full h-64 md:h-[600px]"}`}
                style={post.coverWidth && post.coverHeight ? { width: post.coverWidth, height: post.coverHeight, maxWidth: "100%" } : undefined}
              >
                {(() => {
                  const cropStyle = getCoverImageStyle(
                    post.coverCropWidth
                      ? {
                          x: post.coverCropX || 0,
                          y: post.coverCropY || 0,
                          width: post.coverCropWidth,
                          height: post.coverCropHeight || post.coverCropWidth,
                        }
                      : null
                  );
                  return (
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      className={cropStyle ? "" : "w-full h-full object-cover"}
                      style={cropStyle}
                    />
                  );
                })()}
                {post.category && (
                    <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8">
                      <Link to={`/blog?category=${post.category}`} className="bg-white/90 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-bold text-spirit-800 shadow-sm hover:bg-white transition inline-block">
                          {post.category}
                      </Link>
                    </div>
                )}
              </div>
              <div className="p-8 md:p-12">
                <div className="flex flex-wrap items-center text-sm text-spirit-500 mb-6 gap-4">
                  <span className="flex items-center bg-spirit-50 px-3 py-1 rounded-full"><Calendar size={14} className="mr-2" /> {post.date}</span>
                  <span className="flex items-center"><User size={14} className="mr-2" /> {post.author}</span>
                  <span className="flex items-center text-spirit-400"><Clock size={14} className="mr-2" /> 5 min read</span>
                </div>
                <h1 className="text-3xl md:text-5xl font-serif font-bold text-spirit-900 mb-8 leading-tight">{post.title}</h1>
                <BlogContentRenderer content={post.content} />
                <div className="mt-12 pt-8 border-t border-gray-100 flex flex-wrap items-center gap-2">
                   <Tag className="w-5 h-5 text-spirit-400 mr-1" />
                   {(post.tags && post.tags.length > 0 ? post.tags : [post.category || 'General']).map((tag) => (
                     <Link
                       key={tag}
                       to={`/blog?search=${encodeURIComponent(tag)}`}
                       className="text-xs font-bold bg-spirit-50 text-spirit-700 px-3 py-1 rounded-full hover:bg-spirit-100 transition-colors"
                     >
                       {tag}
                     </Link>
                   ))}
                </div>
              </div>
            </article>

            {/* Comment Section */}
            <div className="bg-white p-8 md:p-10 shadow-sm transition-all duration-300 rounded-2xl border border-spirit-100">
                <h2 className="text-2xl font-serif font-bold text-spirit-900 mb-6">Leave a Comment</h2>
                {commentSubmitted ? (
                    <div className="bg-green-50 text-green-800 p-6 rounded-xl text-center animate-fade-in flex flex-col items-center">
                        <CheckCircle size={40} className="mb-4 text-green-500" />
                        <h3 className="font-bold text-lg">Thank You!</h3>
                        <p className="text-sm">Your comment has been submitted for review.</p>
                    </div>
                ) : (
                    <form onSubmit={handleCommentSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <input type="text" placeholder="Your Name" required value={commentName} onChange={(e) => setCommentName(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" />
                            <input type="email" placeholder="Email (Optional)" value={commentEmail} onChange={(e) => setCommentEmail(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" />
                        </div>
                        <textarea placeholder="Your thoughtful comment..." required rows={5} value={commentMessage} onChange={(e) => setCommentMessage(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition resize-none"></textarea>
                        <button type="submit" disabled={isSubmittingComment} className="inline-flex items-center justify-center bg-accent-500 text-white font-bold py-4 px-10 rounded-full shadow-lg hover:bg-accent-600 transition disabled:opacity-70">
                            {isSubmittingComment ? 'Submitting...' : 'Post Comment'} <Send size={16} className="ml-2" />
                        </button>
                    </form>
                )}
            </div>

            {/* Relevant Articles Section */}
            <div className="transition-all duration-300">
                <h2 className="text-3xl font-serif font-bold text-spirit-900 mb-8">You Might Also Like</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {relevantPosts.map((post) => (
                  <Link
                    to={getBlogPostUrl(post)}
                    key={post.id}
                    className="bg-white rounded-3xl border border-spirit-100 shadow-lg overflow-hidden flex flex-col h-[450px] group animate-fade-in"
                  >
                      <div className="h-56 relative overflow-hidden">
                        <img
                          src={post.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e"}
                          alt={post.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <span className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-spirit-800 shadow-sm">
                          {post.category || "Wisdom"}
                        </span>
                      </div>
                      <div className="p-6 flex flex-col flex-grow">
                        <h3 className="font-serif font-bold text-xl text-spirit-900 mb-3 line-clamp-2 leading-tight">
                          {post.title}
                        </h3>
                        <p className="text-slate-500 text-sm line-clamp-3 mb-3 flex-grow">
                          {post.excerpt}
                        </p>
                        <div
                          className="w-full bg-spirit-50 text-spirit-900 font-bold py-3 rounded-xl group-hover:bg-spirit-900 group-hover:text-white transition-colors flex items-center justify-center gap-2 text-sm mt-auto"
                        >
                          <Book size={16} /> <span>Read Article</span>{" "}
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                  </Link>
                ))}
                </div>
            </div>
          </div>

          {isSidebarOpen && (
            <aside className="w-full lg:w-1/4 space-y-8 animate-fade-in sticky top-28">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-spirit-100"><h3 className="text-lg font-serif font-bold text-spirit-900 mb-4">Search Journal</h3><form onSubmit={handleSearch} className="relative"><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Type to search..." className="w-full pl-4 pr-10 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm bg-gray-50 transition-all"/><button type="submit" className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-spirit-600"><Search className="w-5 h-5" /></button></form></div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-spirit-100"><h3 className="text-lg font-serif font-bold text-spirit-900 mb-4 flex items-center"><FolderOpen className="w-5 h-5 mr-2 text-spirit-600" /> Categories</h3><ul className="space-y-2">{allCategories.length > 0 ? (allCategories.map(cat => (<li key={cat}><Link to={`/blog?category=${cat}`} className="flex items-center justify-between text-gray-600 hover:text-spirit-600 hover:bg-spirit-50 p-2 rounded-lg transition"><span>{cat}</span><ChevronRight className="w-4 h-4 text-gray-300" /></Link></li>))) : (<li className="text-sm text-gray-400 italic">No categories found.</li>)}</ul></div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-spirit-100"><h3 className="text-lg font-serif font-bold text-spirit-900 mb-6">Recent Posts</h3><div className="space-y-4">{recentPosts.map(p => (<Link key={p.id} to={getBlogPostUrl(p)} className="block group"><h4 className="font-bold text-gray-800 group-hover:text-spirit-600 transition-colors line-clamp-2 leading-snug">{p.title}</h4><span className="text-xs text-gray-400 mt-1 block">{p.date}</span></Link>))}</div></div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default BlogPostPage;
