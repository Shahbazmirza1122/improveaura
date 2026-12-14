import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Book, ArrowRight, Calendar, User, Sparkles } from 'lucide-react';
import { BlogPost } from '../types';
import { getBlogPostUrl } from '../lib/slug';

interface BlogSectionsRendererProps {
  sections: any[];
  allPosts: BlogPost[];
}

export const BlogSectionsRenderer: React.FC<BlogSectionsRendererProps> = ({ sections, allPosts }) => {
  return (
    <div className="space-y-16">
      {sections.map(section => {
        let sectionPosts: BlogPost[] = [];
        
        if (section.config.specificPostIds && section.config.specificPostIds.length > 0) {
            // Explicitly requested posts override everything else
            sectionPosts = allPosts.filter(p => section.config.specificPostIds.includes(p.id));
        } else {
            // Otherwise use default logic based on form assignments and categories
            sectionPosts = allPosts.filter(p => {
              let belongsToThisSection = true;
              try {
                  if (p.relatedIds && p.relatedIds.length > 0) {
                      let config;
                      if (typeof p.relatedIds[0] === 'string') {
                          try { config = JSON.parse(p.relatedIds[0]); } catch(e){}
                      } else if (typeof p.relatedIds === 'string') {
                          try { config = JSON.parse(p.relatedIds as any); } catch(e){}
                      }
                      
                      if (config && config.displaySection && config.displaySection !== 'all') {
                          if (config.displaySection !== section.id) {
                              belongsToThisSection = false;
                          }
                      }
                  } else if (p.relatedIds && typeof p.relatedIds === 'string') {
                      const config = JSON.parse(p.relatedIds as string);
                      if (config && config.displaySection && config.displaySection !== 'all') {
                          if (config.displaySection !== section.id) {
                              belongsToThisSection = false;
                          }
                      }
                  }
              } catch(e) {}
              return belongsToThisSection;
            });
            
            if (section.config.categoryFilter) {
              sectionPosts = sectionPosts.filter(p => p.category.toLowerCase() === section.config.categoryFilter.toLowerCase());
            }
        }
        
        // Limit posts
        const postLimit = section.config.postLimit || 6;
        sectionPosts = sectionPosts.slice(0, postLimit);

        if (sectionPosts.length === 0) return null;

        const getAnimationProps = (anim: string) => {
            switch(anim) {
              case 'fade-in-up': return { initial: { opacity: 0, y: 30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'fade-in-down': return { initial: { opacity: 0, y: -30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'fade-in-left': return { initial: { opacity: 0, x: -30 }, whileInView: { opacity: 1, x: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'fade-in-right': return { initial: { opacity: 0, x: 30 }, whileInView: { opacity: 1, x: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'zoom-in': return { initial: { opacity: 0, scale: 0.9 }, whileInView: { opacity: 1, scale: 1 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'zoom-in-up': return { initial: { opacity: 0, scale: 0.9, y: 30 }, whileInView: { opacity: 1, scale: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'bounce-in': return { initial: { opacity: 0, scale: 0.3 }, whileInView: { opacity: 1, scale: 1 }, viewport: { once: true }, transition: { type: "spring", stiffness: 200, damping: 15 } };
              case 'slide-in-left': return { initial: { opacity: 0, x: -100 }, whileInView: { opacity: 1, x: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'slide-in-right': return { initial: { opacity: 0, x: 100 }, whileInView: { opacity: 1, x: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'flip-in-x': return { initial: { opacity: 0, rotateX: 90 }, whileInView: { opacity: 1, rotateX: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'flip-in-y': return { initial: { opacity: 0, rotateY: 90 }, whileInView: { opacity: 1, rotateY: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'rotate-in': return { initial: { opacity: 0, rotate: -90 }, whileInView: { opacity: 1, rotate: 0 }, viewport: { once: true }, transition: { duration: 0.8, ease: "easeOut" } };
              case 'swing': return { initial: { rotate: 10 }, whileInView: { rotate: 0 }, viewport: { once: true }, transition: { type: "spring", stiffness: 200, damping: 10 } };
              case 'typewriter': return { initial: { clipPath: 'inset(0 100% 0 0)' }, whileInView: { clipPath: 'inset(0 0 0 0)' }, viewport: { once: true }, transition: { duration: 1.5, ease: "steps(40)" } };
              case 'typing-infinite': return { animate: { clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)', 'inset(0 100% 0 0)'] }, transition: { repeat: Infinity, duration: 4, times: [0, 0.4, 0.8, 1] } };
              default: return {};
            }
        };

        const renderGrid = (cols: number) => {
           // Balanced layout when only 1 post exists: center it smoothly
           if (sectionPosts.length === 1) {
              return (
                <div className="flex justify-center items-center px-4 w-full">
                  <PostCard post={sectionPosts[0]} />
                </div>
              );
           }

           // Balanced layout when 2 posts exist: 2 columns centered
           if (sectionPosts.length === 2 || cols === 2) {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7 place-items-center max-w-4xl mx-auto px-4 md:px-0">
                  {sectionPosts.map(post => <PostCard key={post.id} post={post} />)}
                </div>
              );
           }

           let gridClass = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 place-items-center max-w-6xl mx-auto px-4 md:px-0";
           if (cols >= 4) {
              gridClass = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 place-items-center max-w-7xl mx-auto px-4 md:px-0";
           }

           return (
               <div className={gridClass}>
                 {sectionPosts.map(post => <PostCard key={post.id} post={post} />)}
               </div>
           );
        };

        const renderMarquee = (direction: 'left' | 'right') => {
           return (
             <div className="relative overflow-hidden w-full py-4 flex flex-nowrap" style={{ maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)' }}>
                 <motion.div 
                    className="flex space-x-7 whitespace-nowrap min-w-max"
                    animate={{ x: direction === 'left' ? [0, -1000] : [-1000, 0] }}
                    transition={{ repeat: Infinity, ease: "linear", duration: 30 }}
                 >
                    {/* Duplicate list for infinite scroll feel */}
                    {[...sectionPosts, ...sectionPosts, ...sectionPosts].map((post, idx) => (
                       <div key={`${post.id}-${idx}`} className="w-[320px] shrink-0">
                          <PostCard post={post} />
                       </div>
                    ))}
                 </motion.div>
             </div>
           );
        };

        const renderSlider = () => {
           return (
             <div className="flex overflow-x-auto space-x-6 pb-6 px-4 max-w-7xl mx-auto snap-x snap-mandatory py-2 hide-scrollbar">
                 {sectionPosts.map(post => (
                    <div key={post.id} className="w-[320px] sm:w-[350px] shrink-0 snap-center">
                      <PostCard post={post} />
                    </div>
                 ))}
             </div>
           );
        };

        const renderFeatured = () => {
            const latest = sectionPosts[0];
            const others = sectionPosts.slice(1);
            return (
                <div>
                   <div className="mb-10 animate-fade-in text-left">
                        <div className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 border border-slate-200/80 group lg:h-[350px]">
                            <div className="flex flex-col lg:flex-row h-full">
                                <div className="h-64 lg:h-full lg:w-2/5 overflow-hidden relative">
                                    <Link to={getBlogPostUrl(latest)}>
                                        <img 
                                            src={latest.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e"} 
                                            alt={latest.title} 
                                            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-50" />
                                        <span className="absolute top-3 left-3 bg-[#9e164a] text-white px-3 py-1 rounded-full font-bold text-[11px] uppercase tracking-wider shadow-sm">
                                          Featured
                                        </span>
                                    </Link>
                                </div>
                                <div className="p-7 flex flex-col lg:w-3/5">
                                    <div className="flex items-center text-xs text-slate-400 mb-2 space-x-3">
                                        <span className="bg-accent-50 text-[#9e164a] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px]">
                                          {latest.category || "Wisdom"}
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Calendar size={13} className="text-[#9e164a]" />
                                          {latest.date}
                                        </span>
                                    </div>
                                    <Link to={getBlogPostUrl(latest)} className="block">
                                        <h2 className="text-2xl font-serif font-bold text-gray-900 mb-2 group-hover:text-[#9e164a] transition-colors line-clamp-2">
                                          {latest.title}
                                        </h2>
                                    </Link>
                                    <p className="text-slate-600 text-sm mb-4 leading-relaxed line-clamp-3 flex-grow font-light">
                                        {latest.excerpt}
                                    </p>
                                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                                        <div className="flex items-center text-xs text-slate-500">
                                          <User size={14} className="mr-1.5 text-slate-400" />
                                          {latest.author || "Admin"}
                                        </div>
                                        <Link to={getBlogPostUrl(latest)} className="text-[#9e164a] font-bold hover:text-accent-800 flex items-center transition-colors text-xs gap-1">
                                          Read Story <ArrowRight size={14} />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    {others.length > 0 && renderGrid(section.config.columns || 3)}
                </div>
            );
        };

        const getContainerClass = () => {
             let cols = section.config.columns || 3;
             if (section.config.layoutType === 'grid' || !section.config.layoutType) {
                 if (cols === 2) return "max-w-4xl mx-auto";
                 if (cols >= 4) return "max-w-7xl mx-auto";
                 return "max-w-6xl mx-auto";
             }
             if (section.config.layoutType === 'carousel' || section.config.layoutType === 'featured') {
                 return "max-w-7xl mx-auto";
             }
             return "max-w-6xl mx-auto";
        };
        const maxWClass = getContainerClass();

        return (
            <section key={section.id} className={`${section.config.spacing || 'mb-14'} w-full`}>
                {(section.title || section.subtitle) && (
                    <div className={`${maxWClass} mb-10 text-center px-4 md:px-0`}>
                        {/* Elegant Decorative Pill */}
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-50/80 border border-accent-200/60 text-[#9e164a] text-xs font-bold uppercase tracking-wider mb-2.5 shadow-xs">
                            <Sparkles size={12} className="text-[#9e164a]" />
                            <span>Community &amp; Spiritual Updates</span>
                        </div>

                        {section.title && (
                            <motion.h2 
                                className={`font-serif font-bold text-spirit-900 mb-2.5 tracking-wide uppercase ${section.config.headingAlignment || 'text-center'} ${section.config.headingSize || 'text-2xl sm:text-3xl lg:text-4xl'} leading-tight`}
                                {...(getAnimationProps(section.config.headingAnimation || 'fade-in-up') as any)}
                            >
                                {section.title}
                            </motion.h2>
                        )}
                        {section.subtitle && (
                            <motion.p 
                                className={`text-slate-600 text-xs sm:text-sm font-light leading-relaxed max-w-xl ${section.config.textAlignment || 'text-center'} ${(section.config.textAlignment || 'text-center') === 'text-center' ? 'mx-auto' : (section.config.textAlignment || 'text-center') === 'text-right' ? 'ml-auto' : 'mr-auto'}`}
                                style={{ width: `${section.config.subtitleWidth || 100}%` }}
                                {...(getAnimationProps(section.config.textAnimation || section.config.headingAnimation || 'fade-in-up') as any)}
                            >
                                {section.subtitle}
                            </motion.p>
                        )}

                        {/* Subtle Accent Line */}
                        <div className="w-12 h-0.5 bg-[#9e164a] rounded-full mx-auto mt-3.5" />
                    </div>
                )}

                {(section.config.layoutType === 'grid' || !section.config.layoutType) && renderGrid(section.config.columns || 3)}
                {section.config.layoutType === 'carousel' && renderSlider()}
                {section.config.layoutType === 'marquee-left' && renderMarquee('left')}
                {section.config.layoutType === 'marquee-right' && renderMarquee('right')}
                {section.config.layoutType === 'featured' && renderFeatured()}

                {section.config.buttonText && section.config.buttonUrl && (
                    <div className={`${maxWClass} mt-10 flex ${section.config.buttonAlignment || 'justify-center'} w-full px-4 md:px-0`}>
                        {section.config.buttonUrl.startsWith('http') ? (
                          <a 
                              href={section.config.buttonUrl} 
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-[#9e164a] hover:bg-[#7d1139] text-white px-8 py-3 rounded-full text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 flex items-center gap-2"
                          >
                              <span>{section.config.buttonText}</span>
                              <ArrowRight size={14} />
                          </a>
                        ) : (
                          <Link 
                              to={section.config.buttonUrl} 
                              className="bg-[#9e164a] hover:bg-[#7d1139] text-white px-8 py-3 rounded-full text-xs font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 flex items-center gap-2"
                          >
                              <span>{section.config.buttonText}</span>
                              <ArrowRight size={14} />
                          </Link>
                        )}
                    </div>
                )}

            </section>
        );
      })}
    </div>
  );
};

const PostCard = ({ post }: { post: BlogPost }) => (
  <Link
    to={getBlogPostUrl(post)}
    className="w-full max-w-[360px] bg-white rounded-2xl border border-gray-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col group overflow-hidden"
  >
    {/* Image Container with Elegant Category Badge */}
    <div className="h-52 relative overflow-hidden bg-slate-100 shrink-0">
      <img
        src={post.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e"}
        alt={post.title}
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
      
      {/* Category Pill (Clean glassmorphic badge inside top-right) */}
      <span className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-spirit-900 shadow-sm border border-white/70">
        {post.category || "Wisdom"}
      </span>
    </div>

    {/* Content Container */}
    <div className="p-5 sm:p-6 flex flex-col flex-grow text-left">
      {/* Meta Date & Author */}
      <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
        <Calendar size={13} className="text-[#9e164a]" />
        <span>
          {post.date
            ? new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "Recent"}
        </span>
        {post.author && (
          <>
            <span className="text-slate-300">•</span>
            <span className="truncate max-w-[130px]">{post.author}</span>
          </>
        )}
      </div>

      {/* Title */}
      <h3 className="text-lg font-serif font-bold text-gray-900 group-hover:text-[#9e164a] transition-colors leading-snug line-clamp-2 mb-2">
        {post.title}
      </h3>

      {/* Excerpt */}
      <p className="text-slate-600 text-xs sm:text-sm leading-relaxed line-clamp-3 mb-4 flex-grow font-light">
        {post.excerpt || "Explore spiritual insights, blessed wazaif, and community prayer guidance..."}
      </p>

      {/* Bottom Action CTA */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#9e164a]">
        <span className="group-hover:translate-x-0.5 transition-transform">Read Details</span>
        <div className="w-7 h-7 rounded-full bg-accent-50 text-[#9e164a] flex items-center justify-center group-hover:bg-[#9e164a] group-hover:text-white transition-all shadow-xs">
          <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </div>
  </Link>
);
