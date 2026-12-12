import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Product, products as staticProducts } from '../../data/products';
import { useWishlist } from '../../context/WishlistContext';
import ProductCard from '../ProductCard';

/** Full product cards for everything the customer has saved — pulled live from Supabase so sale
 *  price, stock, rating etc. stay accurate even for items wishlisted a while ago. */
export const WishlistSection: React.FC = () => {
  const { wishlistIds, toggleWishlist, loading: wishlistLoading } = useWishlist();
  const [allProducts, setAllProducts] = useState<Product[]>(staticProducts);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase.from('products').select('*');
        if (!error && data) {
          setAllProducts(
            data.map((p: any) => ({
              id: p.id,
              name: p.name,
              price: p.price,
              currency: p.currency,
              image: p.image,
              category: p.category,
              description: p.description,
              gallery: Array.isArray(p.gallery) ? p.gallery : [],
              salePrice: p.sale_price,
              saleStart: p.sale_start,
              saleEnd: p.sale_end,
              saleTag: p.sale_tag,
              isOutOfStock: p.is_out_of_stock,
              slug: p.slug,
              brand: p.brand,
              isChoice: p.is_choice,
              isSuperDeal: p.is_super_deal,
              couponText: p.coupon_text,
              rating: p.rating,
              reviewCount: p.review_count,
              soldCount: p.sold_count,
              stockCount: p.stock_count,
              tagColors: p.tag_colors || {},
            }))
          );
        }
      } catch (e) {
        console.warn('Failed to load products for wishlist:', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const wishlistedProducts = allProducts.filter((p) => wishlistIds.includes(String(p.id)));

  if (isLoading || wishlistLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="animate-spin text-accent-500 w-10 h-10" />
      </div>
    );
  }

  if (wishlistedProducts.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Heart className="w-10 h-10 text-slate-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Your wishlist is empty</h2>
        <p className="text-slate-500 mb-8">Tap the heart icon on any product to save it here.</p>
        <Link to="/store" className="inline-flex items-center text-accent-600 font-bold hover:underline">
          Browse Store <ArrowRight className="ml-2 w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {wishlistedProducts.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          isWishlisted
          onToggleWishlist={() => toggleWishlist(product.id)}
        />
      ))}
    </div>
  );
};

export default WishlistSection;
