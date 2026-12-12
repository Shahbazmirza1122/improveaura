import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { ArrowRight } from "lucide-react";
import { Product } from "../data/products";
import { BlogPost } from "../types";
import { Lock, X } from "lucide-react";
import { BlogSectionsRenderer } from "../components/BlogSectionsRenderer";
import { getProductUrl } from "../lib/slug";
import ProductCard from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import CategoryPageTemplate, { type CategoryGridItem } from "../components/CategoryPageTemplate";
import { parsePageExtras } from "../lib/categoryPageExtras";

export default function ServiceCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const [category, setCategory] = useState<any>(null);
  const [categoryServices, setCategoryServices] = useState<CategoryGridItem[]>([]);
  const [otherCategories, setOtherCategories] = useState<CategoryGridItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [blogSections, setBlogSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();
  const { wishlistIds: wishlist, toggleWishlist: toggleWishlistContext } = useWishlist();
  const [selectedWrapProduct, setSelectedWrapProduct] = useState<Product | null>(null);
  const navigate = useNavigate();

  const toggleWishlist = (productId: string) => {
      if (!isAuthenticated) {
          navigate('/login', { state: { from: { pathname: `/service-category/${id}` } } });
          return;
      }
      toggleWishlistContext(productId);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchData = async () => {
      try {
        // Fetch category
        const { data: catData } = await supabase
          .from("service_categories")
          .select("*")
          .eq("id", id)
          .single();


        if (catData) setCategory(catData);

        // Sub-items grid: services belonging to this category (see
        // components/CategoryPageTemplate.tsx).
        const { data: servicesData } = await supabase
          .from("services")
          .select("id, title, icon")
          .eq("category_id", id);
        if (servicesData) {
          setCategoryServices(
            servicesData.map((s: any) => ({ id: s.id, title: s.title, iconName: s.icon, href: "/contact" })),
          );
        }

        // "More categories" sidebar: every other service category (admin can
        // manage which categories exist from Admin > Manage Services).
        const { data: allCategoriesData } = await supabase.from("service_categories").select("id, name");
        if (allCategoriesData) {
          setOtherCategories(
            allCategoriesData.map((c: any) => ({ id: c.id, title: c.name, href: `/service-category/${c.id}` })),
          );
        }

        const relatedProductIds = catData?.related_products || [];
        const relatedArticleIds = catData?.related_articles || [];

        let queryProducts = supabase.from("products").select("*");
        if (relatedProductIds.length > 0) {
          queryProducts = queryProducts.in("id", relatedProductIds);
        } else {
          queryProducts = queryProducts.limit(4);
        }

        const { data: prodData } = await queryProducts;

        if (prodData) {
          setProducts(
            prodData.map((p: any) => ({
              id: p.id,
              name: p.name,
              price: p.price,
              currency: p.currency,
              image: p.image,
              category: p.category,
              description: p.description,
              gallery: Array.isArray(p.gallery) ? p.gallery : [],
              colors: Array.isArray(p.colors) ? p.colors : [],
              sizes: Array.isArray(p.sizes) ? p.sizes : [],
              sku: p.sku,
              salePrice: p.sale_price,
              saleStart: p.sale_start,
              saleEnd: p.sale_end,
              saleTag: p.sale_tag,
              isOutOfStock: p.is_out_of_stock,
              isBlurBeforeBuy: p.is_blur_before_buy,
              isWrapBeforeBuy: p.is_wrap_before_buy,
              isVirtual: p.is_virtual,
              downloadFilePath: p.download_file_path,
              slug: p.slug,
              content: p.content,
              metaTitle: p.meta_title,
              metaDescription: p.meta_description,
              seoKeywords: p.seo_keywords,
              searchTags: p.search_tags,
              brand: p.brand,
              isChoice: p.is_choice,
              isSuperDeal: p.is_super_deal,
              couponText: p.coupon_text,
              rating: p.rating,
              reviewCount: p.review_count,
              soldCount: p.sold_count,
              stockCount: p.stock_count,
              tagColors: p.tag_colors || {},
            })),
          );
        }

        let queryPosts = supabase
          .from("posts")
          .select("*")
          .eq("status", "published")
          .neq("category", "_page_section_")
          .neq("category", "_form_lead_")
          .neq("category", "_banner_")
          .neq("category", "_blog_section_");

        // We need all posts so BlogSectionsRenderer can pick specific posts if assigned.
        const [blogsRes, sectionsRes] = await Promise.all([
            queryPosts,
            supabase.from('posts').select('*').eq('category', '_blog_section_').order('created_at', { ascending: true })
        ]);

        if (blogsRes.data) {
          const allFormattedBlogs = blogsRes.data.map((p: any) => ({
              id: p.id,
              title: p.title,
              excerpt: p.excerpt,
              content: p.content,
              author: p.author,
              imageUrl: p.image_url,
              category: p.category,
              status: p.status,
              date: p.date,
              isLatest: p.is_latest,
              relatedIds: p.related_ids,
            }));
            
          const filteredForService = allFormattedBlogs; // Pass all posts to BlogSectionsRenderer
          setBlogs(filteredForService);
        }
        
        if (sectionsRes.data) {
            const allSections = sectionsRes.data.map(s => {
                let config: any = {};
                try { config = JSON.parse(s.content) } catch(e) {}
                return { id: s.id, title: s.title, subtitle: s.excerpt, config };
            });
            setBlogSections(allSections.filter(s => {
                const pages = s.config.displayPages || (s.config.displayPage ? [s.config.displayPage] : ['all']);
                return pages.includes(`service_${id}`) || pages.includes('all');
            }));
        }
      } catch (err) {
        console.warn("ServiceCategoryPage failed to fetch data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 rounded-full border-4 border-accent-500 border-t-transparent animate-spin"></div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-screen py-32 text-center">
        <h1 className="text-3xl font-bold">Category not found</h1>
      </div>
    );
  }

  // Articles section (components/CategoryPageTemplate.tsx) — only when no
  // custom BlogSectionsRenderer sections are configured for this category,
  // which take priority (same precedence as before this feature existed).
  const relatedArticleIds: string[] = category?.related_articles || [];
  const byPostId = new Map(blogs.map((p: any) => [p.id, p]));
  const categoryArticles: BlogPost[] =
    blogSections.length === 0
      ? relatedArticleIds.map((aid) => byPostId.get(aid)).filter(Boolean)
      : [];

  return (
    <div className="min-h-screen bg-gray-50  pb-20">
      <CategoryPageTemplate
        title={category.name}
        description={category.description}
        heroImageUrl={category.image_url}
        gridItems={categoryServices}
        extras={parsePageExtras(category.page_extras)}
        categories={otherCategories}
        categoriesLabel="Service Categories"
        currentCategoryId={category.id}
        articles={categoryArticles}
      >
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 space-y-20">
        {/* Top: Recommended Products */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-spirit-900">
              Recommended Products
            </h2>
            <Link
              to="/store"
              className="text-accent-600 hover:text-accent-700 font-bold flex items-center gap-2"
            >
              View All Store <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onRevealWrap={setSelectedWrapProduct}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        </section>

        {/* Related Blogs/Articles: custom BlogSectionsRenderer sections take
            priority if configured; otherwise CategoryPageTemplate renders the
            admin-picked Articles section above (category.related_articles /
            category.page_extras.articles). */}
        {blogSections.length > 0 && (
            <div className="mt-20">
                <BlogSectionsRenderer sections={blogSections} allPosts={blogs} />
            </div>
        )}
      </div>
      </CategoryPageTemplate>

      {/* REVEAL WRAPPED IMAGE MODAL */}
      {selectedWrapProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
              className="absolute inset-0 bg-spirit-950/80 backdrop-blur-md" 
              onClick={() => setSelectedWrapProduct(null)}
          />
          <div className="relative bg-white rounded-[2rem] max-w-sm w-full overflow-hidden shadow-2xl border border-spirit-100 z-10 animate-scale-up">
            <div className="bg-gradient-to-br from-spirit-900 to-amber-950 p-6 text-center text-white relative">
              <button 
                onClick={() => setSelectedWrapProduct(null)} 
                className="absolute top-4 right-4 text-white/50 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition"
              >
                <X size={16} />
              </button>
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-3 text-amber-400">
                <Lock size={20} className="animate-pulse" />
              </div>
              <h3 className="font-serif font-bold text-lg uppercase tracking-wide text-amber-100 font-serif">Premium Image Wrapped</h3>
              <p className="text-[10px] text-slate-300 mt-1 font-sans">The original high-resolution original scan remains covered</p>
            </div>
            
            <div className="p-6 text-center space-y-4">
              <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden shadow-lg border border-slate-100 relative bg-slate-50">
                <img 
                  src={selectedWrapProduct.image} 
                  alt={selectedWrapProduct.name} 
                  className="w-full h-full object-cover" 
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 10%, 10% 100%, 0 100%)' }}
                />
                <div className="absolute inset-0 bg-gradient-to-br from-spirit-950 to-amber-950/80" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 10%, 10% 100%, 0 100%)' }} />
                <div className="absolute right-2 bottom-2 bg-amber-500 text-spirit-950 p-1 rounded-full"><Lock size={12} /></div>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-sans font-bold text-gray-800 uppercase tracking-wider text-xs">{selectedWrapProduct.name}</h4>
                <p className="text-[11px] text-gray-500 leading-relaxed max-w-xs mx-auto">
                  To protect the authentic physical/spiritual properties, this image is partially covered.
                </p>
                <p className="text-[11px] text-spirit-800 font-bold bg-spirit-50 py-2 px-3 rounded-lg border border-spirit-100 inline-block font-mono">
                  🔒 Buy this product to view the full image.
                </p>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => setSelectedWrapProduct(null)}
                className="flex-1 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-lg transition"
              >
                Close
              </button>
              <Link
                to={getProductUrl(selectedWrapProduct)}
                onClick={() => setSelectedWrapProduct(null)}
                className="flex-1 bg-spirit-900 text-white py-2 text-xs font-bold rounded-lg text-center hover:bg-spirit-800 transition shadow-md"
              >
                View Product
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
