
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface WishlistContextType {
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  /** Toggles the product for the signed-in user. No-ops (and leaves it to the caller to
   *  redirect to /login) when nobody is signed in — the wishlist is account-bound. */
  toggleWishlist: (productId: string) => void;
  loading: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setWishlistIds([]);
      return;
    }
    let cancelled = false;
    const loadWishlist = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.from('wishlists').select('product_id').eq('user_id', user.id);
        if (!cancelled && !error && data) {
          setWishlistIds(data.map((row: any) => String(row.product_id)));
        }
      } catch (e) {
        console.warn('Failed to load wishlist:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadWishlist();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user]);

  const isWishlisted = (productId: string) => wishlistIds.includes(String(productId));

  const toggleWishlist = (productId: string) => {
    if (!isAuthenticated || !user) return;
    const id = String(productId);
    const alreadyIn = wishlistIds.includes(id);

    // Reflect immediately, sync to Supabase in the background.
    setWishlistIds((prev) => (alreadyIn ? prev.filter((p) => p !== id) : [...prev, id]));

    (async () => {
      try {
        if (alreadyIn) {
          await supabase.from('wishlists').delete().eq('user_id', user.id).eq('product_id', id);
        } else {
          await supabase.from('wishlists').insert([{ user_id: user.id, product_id: id }]);
        }
      } catch (e) {
        console.warn('Could not sync wishlist change to Supabase:', e);
      }
    })();
  };

  return (
    <WishlistContext.Provider value={{ wishlistIds, isWishlisted, toggleWishlist, loading }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within a WishlistProvider');
  return context;
};
