import React, { useEffect, useState } from 'react';
import { Sparkles, Loader2, ArrowUpRight, ArrowDownRight, Settings2, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { isSaleActive } from '../../lib/pricing';
import {
  COIN_NAME,
  CoinSettings,
  CoinLedgerEntry,
  fetchCoinSettings,
  fetchCoinHistory,
  coinsToAmount,
  effectiveCoinsReward,
  isCoinsPromoActive,
} from '../../lib/coins';
import { formatPrice } from '../../lib/pricing';
import { Product } from '../../data/products';
import ProductCard from '../ProductCard';

const MAX_FEATURED = 6;

/** Noor Coins wallet — balance, its real-money value, recent earn/redeem history, and a
 *  showcase of sale/bonus-coin products to encourage spending (and earning) more coins. */
export const WalletSection: React.FC = () => {
  const { user, coinBalance, refreshCoinBalance } = useAuth();
  const [coinSettings, setCoinSettings] = useState<CoinSettings>({});
  const [history, setHistory] = useState<CoinLedgerEntry[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setIsLoading(true);
      await refreshCoinBalance();
      const [settings, ledger] = await Promise.all([
        fetchCoinSettings(),
        fetchCoinHistory(user.id),
        loadFeaturedProducts(),
      ]);
      setCoinSettings(settings);
      setHistory(ledger);
      setIsLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Products that are either on sale or currently running a limited-time coins
  // bonus — the two "earn more / pay less" hooks worth surfacing here — sorted
  // so whatever pays out the most coins right now shows first.
  const loadFeaturedProducts = async () => {
    try {
      const { data, error } = await supabase.from('products').select('*').gt('coins_reward', 0);
      if (error || !data) return;
      const mapped: Product[] = data.map((p: any) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        currency: p.currency || 'USD',
        image: p.image,
        category: p.category,
        description: p.description,
        gallery: Array.isArray(p.gallery) ? p.gallery : [],
        productType: p.product_type || undefined,
        salePrice: p.sale_price,
        saleStart: p.sale_start,
        saleEnd: p.sale_end,
        saleTag: p.sale_tag,
        isOutOfStock: p.is_out_of_stock,
        soldCount: p.sold_count,
        stockCount: p.stock_count,
        tagColors: p.tag_colors || {},
        coinsReward: p.coins_reward,
        coinsPromoBonus: p.coins_promo_bonus,
        coinsPromoEnd: p.coins_promo_end,
      }));
      const featured = mapped
        .filter((p) => !p.isOutOfStock && (isSaleActive(p) || isCoinsPromoActive(p)))
        .sort((a, b) => effectiveCoinsReward(b) - effectiveCoinsReward(a))
        .slice(0, MAX_FEATURED);
      setFeaturedProducts(featured);
    } catch (e) {
      console.warn('Failed to load featured Noor Coins offers:', e);
    }
  };

  const usdValue = coinsToAmount(coinBalance, coinSettings, 'USD');
  const pkrValue = coinsToAmount(coinBalance, coinSettings, 'PKR');

  return (
    <div className="space-y-5">
      {/* Balance banner */}
      <div className="bg-gradient-to-br from-spirit-900 to-accent-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
            <Sparkles size={26} />
          </div>
          <div>
            <p className="text-accent-200 font-sans font-extrabold text-xs uppercase tracking-[0.2em] mb-1">
              Your {COIN_NAME} Balance
            </p>
            {isLoading ? (
              <Loader2 className="animate-spin w-5 h-5" />
            ) : (
              <>
                <p className="text-3xl font-serif font-bold">{coinBalance.toLocaleString()}</p>
                <p className="text-white/70 text-sm mt-1">
                  ≈ {formatPrice(usdValue, 'USD')} &middot; {formatPrice(pkrValue, 'PKR')}
                </p>
              </>
            )}
          </div>
        </div>
        <Link
          to="/cart"
          className="relative inline-flex items-center gap-2 mt-5 bg-white/15 hover:bg-white/25 border border-white/30 rounded-xl px-5 py-2.5 text-sm font-bold transition"
        >
          Redeem at Checkout <ArrowUpRight size={16} />
        </Link>
      </div>

      {/* Featured sale / bonus-coin products */}
      {!isLoading && featuredProducts.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-1 flex items-center gap-2">
            <Flame size={16} className="text-amber-600" /> Earn More — Limited-Time Offers
          </h3>
          <p className="text-slate-500 text-sm mb-4">
            These picks are on sale, offering bonus {COIN_NAME}, or both — grab them before the offer ends.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} showRating={false} />
            ))}
          </div>
        </div>
      )}

      {/* How it works */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-3">
          How {COIN_NAME} Work
        </h3>
        <ul className="list-disc list-inside text-slate-600 space-y-1.5 leading-relaxed">
          <li>Earn coins automatically whenever an order is confirmed as Paid — how many depends on the product.</li>
          <li>Spend them at checkout as a discount toward any purchase, on their own or alongside a coupon.</li>
          <li>Your balance updates the moment coins are earned or redeemed — no need to request anything.</li>
        </ul>
      </div>

      {/* Recent activity */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-4 flex items-center gap-2">
          <Settings2 size={14} /> Recent Activity
        </h3>
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="animate-spin w-5 h-5 text-accent-500" />
          </div>
        ) : history.length === 0 ? (
          <p className="text-slate-400 text-sm">No {COIN_NAME} activity yet — make a purchase to start earning.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {history.map((entry) => {
              const isCredit = entry.amount > 0;
              return (
                <div key={entry.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {isCredit ? <ArrowDownRight size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 capitalize">
                        {entry.type === 'earn' ? 'Earned' : entry.type === 'redeem' ? 'Redeemed' : 'Adjusted'}
                      </p>
                      <p className="text-xs text-slate-400">{new Date(entry.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${isCredit ? 'text-green-600' : 'text-amber-700'}`}>
                    {isCredit ? '+' : ''}
                    {entry.amount.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default WalletSection;
