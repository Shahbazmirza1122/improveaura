import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { BlogPost } from "../types";
import { ArticleCard } from "./ArticleCard";
import { applyRealPostsFilter } from "../lib/postCategories";

const INITIAL_COUNT = 4; // one row at 4-per-row
const EXPANDED_COUNT = 12; // two more rows after "View More"

// "ROOHANI KHIDMAT" — a live feed of the site's latest published articles
// (every category, newest first; not scoped to Istikhara/Dua/Ism-e-Azam
// specifically — whatever gets published shows up here). Starts at one row
// of 4, "View More" expands to 12 (3 rows), then "View All" hands off to
// the full blog listing for everything beyond that.
export default function SpiritualServicesCards() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const { data, error } = await applyRealPostsFilter(
          supabase.from("posts").select("*").eq("status", "published")
        )
          .order("created_at", { ascending: false })
          .limit(EXPANDED_COUNT);

        if (!error && data) {
          setPosts(
            data.map((p: any) => ({
              ...p,
              imageUrl: p.image_url || p.imageUrl,
            }))
          );
        }
      } catch (e) {
        console.warn("Failed to load latest articles for ROOHANI KHIDMAT section", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPosts();
  }, []);

  // Nothing real to show — rather than render an empty-looking section with
  // just a heading and no cards, skip it entirely until there's content.
  if (!isLoading && posts.length === 0) return null;

  const visiblePosts = posts.slice(0, expanded ? EXPANDED_COUNT : INITIAL_COUNT);
  const showViewMore = !expanded && posts.length > INITIAL_COUNT;
  const showViewAll = expanded;

  return (
    <section className="w-full bg-[#f8f9fa] py-10 px-4 sm:px-8 lg:px-12 border-b border-gray-200">
      {/* Section heading */}
      <div className="w-full max-w-7xl mx-auto text-center mb-12">
        <p className="text-xs uppercase tracking-[0.3em] text-[#9e164a] font-bold mb-2">
          ROOHANI KHIDMAT
        </p>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-gray-900 leading-tight">
          Istikhara, Dua & Ism-e-Azam
        </h2>
        <div className="mt-4 mx-auto h-1 w-20 bg-[#9e164a] rounded-full" />
      </div>

      <div className="w-full max-w-7xl mx-auto">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#9e164a]" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {visiblePosts.map((post) => (
                <ArticleCard key={post.id} post={post} />
              ))}
            </div>

            {(showViewMore || showViewAll) && (
              <div className="flex justify-end mt-8">
                {showViewMore && (
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className="inline-flex items-center justify-center bg-white border-2 border-[#9e164a] text-[#9e164a] hover:bg-[#9e164a] hover:text-white text-sm font-bold px-6 py-2.5 rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                  >
                    View More
                  </button>
                )}
                {showViewAll && (
                  <Link
                    to="/blog"
                    className="inline-flex items-center justify-center bg-[#9e164a] hover:bg-[#7d1139] text-white text-sm font-bold px-6 py-2.5 rounded-full shadow hover:shadow-md transition-all duration-200"
                  >
                    View All
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
