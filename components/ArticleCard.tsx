import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BlogPost } from '../types';
import { getBlogPostUrl } from '../lib/slug';

interface ArticleCardProps {
  post: BlogPost;
  className?: string;
}

// The site's one canonical "blog article" card — originally only in the
// Home page's Sacred Knowledge / Wisdom & Insights section (pages/Home.tsx)
// — now shared so every article grid renders identically instead of each
// place inventing its own variant (ROOHANI KHIDMAT included). Only the
// "Read Article" button is a link; the card itself isn't, matching the
// original markup exactly. The button matches the solid dark "View All"
// pill style used alongside these card grids (e.g. Home.tsx's Wisdom &
// Insights section) for a consistent button language across the page.
export const ArticleCard: React.FC<ArticleCardProps> = ({ post, className = '' }) => (
  <div className={`bg-white rounded-2xl border border-spirit-100 shadow-lg overflow-hidden flex flex-col h-[450px] ${className}`}>
    <div className="h-56 relative overflow-hidden">
      <img
        src={post.imageUrl}
        alt={post.title}
        className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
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
      <Link
        to={getBlogPostUrl(post)}
        className="w-full bg-spirit-900 hover:bg-spirit-800 text-white font-bold py-3 rounded-full shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 text-sm mt-auto group/btn"
      >
        <span>Read Article</span>
        <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
      </Link>
    </div>
  </div>
);

export default ArticleCard;
