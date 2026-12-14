import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { type BlogPost } from '../types';
import { getBlogPostUrl } from '../lib/slug';

// Categories that are really internal records (a layout section, a lead
// capture form, a banner, a blog-only category/section marker) piggy-backing
// on the same "posts" table — never real articles, so never eligible here.
const RESERVED_CATEGORIES = ['_page_section_', '_form_lead_', '_banner_', '_blog_section_', '_blog_category_'];

// How many of the next-most-recent articles to show in the row below the
// spotlight card.
const SECONDARY_COUNT = 3;

const SECONDARY_GRID_CLASSES: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
};

// Shows the most recently published article as a big "Spotlight" card, with
// the next few most recent articles as a row of smaller cards right below
// it — same "latest" ordering pages/Blog.tsx already uses (status =
// published, sorted by created_at), no admin picking required. When a new
// post is published it takes over the spotlight automatically, and whatever
// was spotlighted before it simply slides down into the row underneath
// (it's still just the 2nd-most-recent post) instead of disappearing.
const SpotlightArticle: React.FC = () => {
  const [spotlight, setSpotlight] = useState<BlogPost | null>(null);
  const [secondary, setSecondary] = useState<BlogPost[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(10 + SECONDARY_COUNT);

      if (!active) return;

      if (!error && data) {
        const mapped: BlogPost[] = data
          .filter((p: any) => !RESERVED_CATEGORIES.includes(p.category))
          .map((p: any) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            excerpt: p.excerpt,
            content: p.content,
            author: p.author,
            date: p.date,
            imageUrl: p.image_url,
            category: p.category,
          }));
        setSpotlight(mapped[0] || null);
        setSecondary(mapped.slice(1, 1 + SECONDARY_COUNT));
      }
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || !spotlight) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 font-sans">
      <Link
        to={getBlogPostUrl(spotlight)}
        className="group flex flex-col sm:flex-row bg-spirit-900 rounded-3xl overflow-hidden shadow-xl border border-white/5 no-underline"
      >
        <div className="sm:w-2/5 h-56 sm:h-auto overflow-hidden shrink-0">
          <img
            src={spotlight.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e'}
            alt={spotlight.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        </div>
        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-center">
          <span className="inline-flex items-center gap-1.5 w-fit text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/30 px-3 py-1 rounded-full mb-4">
            <Flame className="w-3.5 h-3.5" /> Spotlight Article
          </span>
          <h3 className="font-serif font-bold text-white text-xl sm:text-2xl leading-snug mb-3 group-hover:text-spirit-100 transition-colors line-clamp-2">
            {spotlight.title}
          </h3>
          <p className="text-white/70 text-sm leading-relaxed mb-5 line-clamp-2">{spotlight.excerpt}</p>
          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <span className="text-xs text-white/50">
              {spotlight.author} &bull; {spotlight.date}
            </span>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-white group-hover:text-accent-400 transition-colors shrink-0">
              Read Article
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </div>
      </Link>

      {secondary.length > 0 && (
        <div className={`grid grid-cols-1 ${SECONDARY_GRID_CLASSES[secondary.length] || SECONDARY_GRID_CLASSES[3]} gap-5 mt-6`}>
          {secondary.map((post) => (
            <Link
              key={post.id}
              to={getBlogPostUrl(post)}
              className="group/card flex bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden border border-accent-50 no-underline"
            >
              <div className="w-28 sm:w-32 shrink-0 overflow-hidden">
                <img
                  src={post.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e'}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex-1 p-4 flex flex-col justify-center min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent-600 mb-1">
                  {post.category || 'Wisdom'}
                </span>
                <h4 className="font-bold text-spirit-900 text-sm leading-snug line-clamp-2 group-hover/card:text-accent-600 transition-colors">
                  {post.title}
                </h4>
                <span className="text-[11px] text-slate-400 mt-1.5">{post.date}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default SpotlightArticle;
