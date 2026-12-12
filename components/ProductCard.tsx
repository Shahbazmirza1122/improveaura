import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Lock, Check, ShoppingCart, Star, Tag, ArrowRight, Coins } from 'lucide-react';
import { Product, DEFAULT_TAG_COLORS } from '../data/products';
import { getProductUrl } from '../lib/slug';
import { getDiscountPercent, formatPrice, isSaleActive } from '../lib/pricing';
import { effectiveCoinsReward, isCoinsPromoActive } from '../lib/coins';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

interface ProductCardProps {
  product: Product;
  showRating?: boolean;
  /** Called instead of navigating when a "wrap before buy" product's image is clicked (shows a reveal/unlock prompt). */
  onRevealWrap?: (product: Product) => void;
  /** Controlled wishlist state, for pages that track a shared wishlist array across their own cards (e.g. for a header count). Omit to let the card manage it on its own. */
  isWishlisted?: boolean;
  onToggleWishlist?: (id: string) => void;
}

/**
 * The single product card used everywhere a product is listed (store catalog, home page
 * carousel, category pages, etc.) so every listing looks and behaves identically.
 */
const ProductCard: React.FC<ProductCardProps> = ({ product, showRating = true, onRevealWrap, isWishlisted, onToggleWishlist }) => {
  const { addToCart } = useCart();
  const { purchasedProductIds } = useAuth();
  const [localWish, setLocalWish] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const isWish = isWishlisted !== undefined ? isWishlisted : localWish;

  const onSale = isSaleActive(product);
  const currentPrice = onSale ? product.salePrice : product.price;
  const discountPercent = onSale ? getDiscountPercent(product.price, product.salePrice) : null;
  const isPurchased = purchasedProductIds.includes(String(product.id));
  const shouldBlur = product.isBlurBeforeBuy && !isPurchased;
  const shouldWrap = product.isWrapBeforeBuy && !isPurchased;
  const hasStock = typeof product.stockCount === 'number' && product.stockCount > 0;
  const lowStock = hasStock && product.stockCount! <= 20;
  const tagColors = { ...DEFAULT_TAG_COLORS, ...(product.tagColors || {}) };
  const coinsReward = effectiveCoinsReward(product);
  const promoActive = isCoinsPromoActive(product);

  const toggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleWishlist) onToggleWishlist(product.id);
    else setLocalWish((prev) => !prev);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.isOutOfStock) return;
    addToCart(product);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  return (
    <div className="bg-white rounded-md border border-slate-200 hover:border-slate-300 hover:shadow-xl hover:scale-[1.04] hover:z-20 transition-all duration-300 flex flex-col group relative overflow-hidden">
      {/* Product Image Area */}
      <Link to={getProductUrl(product)} className="block w-full aspect-square overflow-hidden bg-slate-50 relative">
        <img
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover group-hover:scale-108 transition-transform duration-500
            ${product.isOutOfStock ? 'grayscale opacity-70' : ''}
            ${shouldBlur ? 'blur-md scale-110' : ''}
          `}
        />

        {/* Discount percent tag, top-left corner */}
        {discountPercent !== null && !product.isOutOfStock && !shouldWrap && (
          <div
            className="absolute top-1.5 left-1.5 z-10 text-[13px] font-extrabold px-2 py-0.5 rounded shadow-sm"
            style={{ backgroundColor: tagColors.discountBg, color: tagColors.discountText }}
          >
            -{discountPercent}%
          </div>
        )}

        {/* Subtle wishlist toggle, top-right corner */}
        <button
          onClick={toggleWishlist}
          className={`absolute top-2 right-2 z-10 w-9 h-9 rounded-full flex items-center justify-center text-white shadow-xs transition-all duration-200 hover:scale-125 ${
            isWish ? 'bg-spirit-900' : 'bg-accent-500 hover:bg-spirit-900'
          }`}
          title="Save to Wishlist"
        >
          <Heart className={`w-4 h-4 ${isWish ? 'fill-current' : ''}`} />
        </button>

        {/* Wrap Overlay */}
        {shouldWrap && !product.isOutOfStock && (
          <div
            className="absolute inset-0 z-20 cursor-pointer pointer-events-auto"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRevealWrap?.(product);
            }}
          >
            <div className="absolute inset-0 bg-amber-950/30" />
            <div className="absolute top-2 left-2 bg-amber-500 text-spirit-950 text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded shadow">
              <Lock size={10} className="inline mr-1" /> Wrapped
            </div>
          </div>
        )}

        {/* Out of Stock Overlay */}
        {product.isOutOfStock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-20">
            <span className="bg-red-600 text-white px-3 py-1 rounded-full font-bold uppercase text-[10px] tracking-wider shadow">
              Sold Out
            </span>
          </div>
        )}

        {/* "Welcome Deal · Free Shipping" ribbon (Super Deal items) */}
        {product.isSuperDeal && !product.isOutOfStock && (
          <div className="absolute bottom-0 inset-x-0 bg-[#ef1f6b] text-white text-[11px] font-bold px-2.5 py-1.5 z-10">
            <span className="uppercase">Welcome Deal</span>
            <span className="font-normal opacity-90"> · Free Shipping</span>
          </div>
        )}

        {/* Floating Add-to-Cart button */}
        <button
          onClick={handleAddToCart}
          disabled={!!product.isOutOfStock}
          className={`absolute bottom-2.5 right-2.5 z-20 w-12 h-12 rounded-full flex items-center justify-center shadow-md transition-all duration-200 ${
            product.isOutOfStock
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : isAdded
                ? 'bg-accent-600 text-white'
                : 'bg-spirit-900 hover:bg-accent-600 hover:scale-125 text-white'
          }`}
          title={product.isOutOfStock ? 'Out of stock' : 'Add to Cart'}
        >
          {isAdded ? <Check className="w-6 h-6" /> : <ShoppingCart className="w-6 h-6" />}
        </button>
      </Link>

      {/* Details */}
      <div className="flex flex-col p-2.5 gap-1">
        {/* Badge row: Choice + Sale on the left, Sold + Stock pushed to the right */}
        {(product.isChoice || (onSale && !product.isOutOfStock) || typeof product.soldCount === 'number' || (hasStock && !product.isOutOfStock)) && (
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {product.isChoice && (
                <span
                  className="text-[12px] font-extrabold px-2 py-0.5 rounded"
                  style={{ backgroundColor: tagColors.choiceBg, color: tagColors.choiceText }}
                >
                  Choice
                </span>
              )}
              {onSale && !product.isOutOfStock && (
                <span
                  className="text-[12px] font-extrabold px-2 py-0.5 rounded"
                  style={{ backgroundColor: tagColors.saleBg, color: tagColors.saleText }}
                >
                  {product.saleTag || 'Sale'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
              {typeof product.soldCount === 'number' && (
                <span
                  className="text-[12px] font-extrabold px-2 py-0.5 rounded"
                  style={{ backgroundColor: tagColors.soldBg, color: tagColors.soldText }}
                >
                  {product.soldCount.toLocaleString()}+ Sold
                </span>
              )}
              {hasStock && !product.isOutOfStock && (
                <span
                  className="text-[12px] font-extrabold px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: lowStock ? tagColors.stockLowBg : tagColors.stockBg,
                    color: lowStock ? tagColors.stockLowText : tagColors.stockText,
                  }}
                >
                  {lowStock ? `Only ${product.stockCount} left` : `${product.stockCount} in stock`}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Title */}
        <Link
          to={getProductUrl(product)}
          className="text-[15px] font-bold text-slate-800 hover:text-accent-600 transition-colors truncate"
        >
          {product.name}
        </Link>

        {/* Price row */}
        <div className="flex items-baseline gap-1.5 flex-wrap">
          {product.variants && product.variants.length > 1 && (
            <span className="text-[11px] font-bold text-slate-400">From</span>
          )}
          <span className="text-[18px] font-extrabold text-slate-900 leading-tight">
            {formatPrice(currentPrice, product.currency)}
          </span>
          {onSale && product.salePrice && (
            <span className="text-[13px] font-bold text-slate-400 line-through">
              {formatPrice(product.price, product.currency)}
            </span>
          )}
          {discountPercent !== null && (
            <span className="text-[13px] font-extrabold text-red-600">-{discountPercent}%</span>
          )}
        </div>

        {!!coinsReward && (
          <span className="flex items-center gap-1 text-[14px] font-extrabold text-amber-700">
            <Coins className="w-4 h-4" /> Earn {coinsReward.toLocaleString()} coins
            {promoActive && (
              <span className="ml-1 text-[10px] font-extrabold uppercase bg-amber-600 text-white px-1.5 py-0.5 rounded-full tracking-wide">
                Limited Time
              </span>
            )}
          </span>
        )}

        {/* Rating */}
        {showRating && typeof product.rating === 'number' && (
          <div className="flex items-center gap-1 text-[13px] font-bold text-slate-500">
            <span className="flex items-center gap-0.5 text-slate-700 font-extrabold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {product.rating.toFixed(1)}
            </span>
            {typeof product.reviewCount === 'number' && (
              <span className="text-slate-400">({product.reviewCount})</span>
            )}
          </div>
        )}

        {product.colors && product.colors.length > 0 && (
          <div className="flex items-center gap-1">
            {product.colors.slice(0, 5).map((color, idx) => (
              <span
                key={idx}
                title={color.name}
                className="w-3.5 h-3.5 rounded-full border border-slate-200"
                style={{ backgroundColor: color.hex }}
              />
            ))}
            {product.colors.length > 5 && (
              <span className="text-[11px] text-slate-400 font-extrabold ml-0.5">+{product.colors.length - 5}</span>
            )}
          </div>
        )}

        {/* Coupon line */}
        {product.couponText && (
          <div className="flex flex-col gap-0.5 mt-0.5">
            <span className="flex items-center gap-1 text-[12px] font-extrabold text-red-600">
              <Tag className="w-3.5 h-3.5" /> {product.couponText}
            </span>
          </div>
        )}
      </div>

      {/* View Product button — hidden until hover, then grows the card to reveal it, full card width */}
      <div className="max-h-0 group-hover:max-h-14 overflow-hidden transition-all duration-300 ease-out">
        <Link
          to={getProductUrl(product)}
          className="flex items-center justify-center gap-1.5 w-full bg-spirit-900 hover:bg-accent-600 text-white font-bold text-xs py-3 transition-colors"
        >
          <span>View Product</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default ProductCard;
