import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getBlogPostUrl } from '../lib/slug';

interface Props {
  heading?: string;
  mode?: 'manual' | 'category';
  category?: string;
  postIds?: string[];
  limit?: number;
}

interface MatchedPost {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  imageUrl: string;
  category: string;
}

const RESERVED_CATEGORIES = ['_page_section_', '_form_lead_', '_banner_', '_blog_section_', '_blog_category_'];

const arrowIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

// A Page Builder "Blog Posts" widget: either a hand-picked row of specific
// articles, or every published article in one category. Always a live
// Supabase query at render time (not baked HTML), so a newly published,
// edited, or deleted post is reflected the next time the page loads — unlike
// the blog post body's own "Blog Posts" block, which snapshots at insert
// time (see components/RichTextEditor.tsx's buildBlogPostsEmbedHtml).
const BlogPostsWidget: React.FC<Props> = ({ heading, mode = 'category', category, postIds = [], limit = 3 }) => {
  const [posts, setPosts] = useState<MatchedPost[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (!error && data) {
        const eligible = data.filter((p: any) => !RESERVED_CATEGORIES.includes(p.category));

        const matched =
          mode === 'manual'
            ? postIds
                .map((id) => eligible.find((p: any) => p.id === id))
                .filter(Boolean)
            : eligible.filter((p: any) => category && p.category === category).slice(0, limit);

        setPosts(
          (matched as any[]).map((p: any) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            excerpt: p.excerpt,
            author: p.author,
            date: p.date,
            imageUrl: p.image_url,
            category: p.category,
          })),
        );
      }
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [mode, category, limit, JSON.stringify(postIds)]);

  if (!loaded || posts.length === 0) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-16 sm:py-20 font-sans">
      {heading && (
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-spirit-900">{heading}</h2>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {posts.slice(0, 6).map((p) => (
          <Link
            key={p.id}
            to={getBlogPostUrl(p)}
            className="group block bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden border border-accent-50 no-underline"
          >
            <div className="h-44 overflow-hidden">
              <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </div>
            <div className="p-5">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">
                {p.category}
              </span>
              <h3 className="font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">
                {p.title}
              </h3>
              <p className="text-slate-500 text-xs leading-relaxed mb-4 line-clamp-3">{p.excerpt}</p>
              <div className="flex items-center justify-between pt-3 border-t border-accent-50">
                <span className="text-[11px] text-slate-400">
                  {p.author} &bull; {p.date}
                </span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-accent-600 group-hover:bg-accent-500 text-white transition shrink-0">
                  {arrowIcon}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default BlogPostsWidget;
