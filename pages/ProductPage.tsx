
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Heart, Star, Check, Loader2, Tag, XCircle, Lock, ChevronRight, ChevronLeft, ZoomIn, ZoomOut, Sparkles, Minus, Plus, PlayCircle, Film } from 'lucide-react';
import { products as staticProducts, Product, MATERIAL_SWATCH_STYLES } from '../data/products';
import { 
  getStoreSettings, 
  StoreSettings, 
  syncStoreSettingsFromServer,
  ProductCountdown,
  ProductPageCountdownPosition,
  getNextPositionUp,
  getNextPositionDown,
  saveStoreSettings
} from '../data/storeSettings';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { ProductCountdownTimer } from '../components/ProductCountdownTimer';
import { ShareMenu } from '../components/ShareMenu';
import { getProductSlug, getProductUrl } from '../lib/slug';
import FaqAccordion from '../components/FaqAccordion';
import { FaqItem, getStoredFaqs, getFaqsForProduct } from '../data/faqsData';
import ProductReviews from '../components/ProductReviews';
import BlogContentRenderer from '../components/BlogContentRenderer';
import { stripHtml } from '../lib/html';
import { getDiscountPercent, formatPrice, parsePriceNumber } from '../lib/pricing';
import { COIN_NAME, effectiveCoinsReward, isCoinsPromoActive } from '../lib/coins';
import { isVideoUrl, getVideoEmbedUrl, getVideoThumbnail } from '../lib/videoUrl';

const ProductPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  // Hover-to-zoom magnifier: tracks where the cursor sits over the main image (as a
  // percentage, for `background-position`) and where the cursor sits on screen (to float
  // the zoomed panel beside it). `zoomLevel` is user-adjustable via the +/- buttons.
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPct, setZoomPct] = useState({ x: 50, y: 50 });
  // The lens's own center, in px relative to the image box — kept separate from `zoomPct`
  // (which drives the magnified panel's `background-position`) so the lens can be a small
  // fixed-size circle clamped to stay fully inside the image, independent of zoom level.
  const [lensPos, setLensPos] = useState({ x: 0, y: 0 });
  const LENS_SIZE = 90; // px diameter
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [zoomLevel, setZoomLevel] = useState(2);
  const imageBoxRef = useRef<HTMLDivElement>(null);
  // Hover-drag magnification doesn't mean anything on touch — avoids a stray zoom panel
  // getting stuck on screen after a tap on mobile, where browsers still fire one mousemove.
  const [supportsHoverZoom] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches,
  );
  const [selectedColorIndex, setSelectedColorIndex] = useState<number | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number | null>(null);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(getStoreSettings());
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const { addToCart } = useCart();
  const { purchasedProductIds } = useAuth();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [faqs, setFaqs] = useState<FaqItem[]>(getStoredFaqs());

  useEffect(() => {
    let cancelled = false;
    const loadFaqs = async () => {
      try {
        const { data, error } = await supabase
          .from('faqs')
          .select('*')
          .order('order_index', { ascending: true });
        if (cancelled || error || !data || data.length === 0) return;
        setFaqs(
          data.map((f: any) => ({
            id: f.id,
            question: f.question,
            answer: f.answer || '',
            showOnFaqPage: f.show_on_faq_page ?? true,
            showOnStorePage: f.show_on_store_page ?? false,
            productScope: f.product_scope || 'none',
            productIds: f.product_ids || [],
            order: f.order_index ?? 0,
            status: f.status === 'inactive' ? 'inactive' : 'active',
            createdAt: f.created_at,
          })),
        );
      } catch (e) {
        console.warn('Error loading FAQs for product page:', e);
      }
    };
    loadFaqs();
    const onUpdate = (e: Event) => setFaqs((e as CustomEvent<FaqItem[]>).detail || getStoredFaqs());
    window.addEventListener('faqs-updated', onUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener('faqs-updated', onUpdate);
    };
  }, []);

  useEffect(() => {
    syncStoreSettingsFromServer();
    const handleSettingsUpdate = () => {
      setStoreSettings(getStoreSettings());
    };
    window.addEventListener('store_settings_updated', handleSettingsUpdate);
    window.addEventListener('storage', handleSettingsUpdate);
    window.addEventListener('focus', handleSettingsUpdate);
    return () => {
      window.removeEventListener('store_settings_updated', handleSettingsUpdate);
      window.removeEventListener('storage', handleSettingsUpdate);
      window.removeEventListener('focus', handleSettingsUpdate);
    };
  }, []);

  const isPurchased = product ? purchasedProductIds.includes(String(product.id)) : false;
  const shouldBlur = product?.isBlurBeforeBuy && !isPurchased;
  const shouldWrap = product?.isWrapBeforeBuy && !isPurchased;

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProduct = async () => {
      if (!slug) return;

      // Products are looked up primarily by their name-derived slug; matching by
      // raw id is kept as a fallback so older "/product/<id>" links still resolve
      // (and then get canonicalized to the readable slug URL below).
      const matchesSlug = (p: Product) => getProductSlug(p) === slug;
      const matchesLegacyId = (p: Product) => String(p.id) === String(slug);

      const getRelated = (list: Product[], found: Product) =>
        list
          .filter(p => p.category?.toLowerCase() === found.category?.toLowerCase() && String(p.id) !== String(found.id))
          .slice(0, 4);

      const applyFound = (found: Product, list: Product[]) => {
        setProduct(found);
        setRelatedProducts(getRelated(list, found));
        if (!matchesSlug(found)) {
          navigate(getProductUrl(found), { replace: true });
        }
      };

      // Supabase is the source of truth; localStorage/bundled data are only an
      // offline fallback. Checking the cache first (as this used to) meant a
      // product's data here could go permanently stale and disagree with every
      // other page that reads straight from the database.
      const fallbackToCache = () => {
        const localProductsRaw = localStorage.getItem('sacred_store_products');
        let allProducts: Product[] = staticProducts;
        if (localProductsRaw) {
          try {
            const parsed = JSON.parse(localProductsRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              allProducts = parsed;
            }
          } catch (e) {}
        }

        const found = allProducts.find(matchesSlug) || allProducts.find(matchesLegacyId);
        if (found) {
          applyFound(found, allProducts);
        } else {
          navigate('/store'); // Redirect if not found
        }
      };

      try {
        const { data, error } = await supabase
          .from('products')
          .select('*');

        if (error || !data) {
          fallbackToCache();
        } else {
          // Map DB columns to Product Type
          const mapped: Product[] = data.map((d: any) => ({
            id: d.id,
            name: d.name,
            price: d.price,
            currency: d.currency,
            image: d.image,
            category: d.category,
            description: d.description,
            gallery: Array.isArray(d.gallery) ? d.gallery : [],
            productType: d.product_type || undefined,
            colors: Array.isArray(d.colors) ? d.colors : [],
            sizes: Array.isArray(d.sizes) ? d.sizes : [],
            materials: Array.isArray(d.materials) ? d.materials : [],
            variants: Array.isArray(d.variants) ? d.variants : [],
            sku: d.sku,
            salePrice: d.sale_price,
            saleStart: d.sale_start,
            saleEnd: d.sale_end,
            saleTag: d.sale_tag,
            isOutOfStock: d.is_out_of_stock,
            isBlurBeforeBuy: d.is_blur_before_buy,
            isWrapBeforeBuy: d.is_wrap_before_buy,
            isVirtual: d.is_virtual,
            downloadFilePath: d.download_file_path,
            slug: d.slug,
            content: d.content,
            metaTitle: d.meta_title,
            metaDescription: d.meta_description,
            seoKeywords: d.seo_keywords,
            searchTags: d.search_tags,
            brand: d.brand,
            isChoice: d.is_choice,
            isSuperDeal: d.is_super_deal,
            couponText: d.coupon_text,
            rating: d.rating,
            reviewCount: d.review_count,
            soldCount: d.sold_count,
            stockCount: d.stock_count,
            tagColors: d.tag_colors || {},
            coinsReward: d.coins_reward,
            coinsPromoBonus: d.coins_promo_bonus,
            coinsPromoEnd: d.coins_promo_end,
          }));

          const dbProduct = mapped.find(matchesSlug) || mapped.find(matchesLegacyId);
          if (dbProduct) {
            applyFound(dbProduct, mapped);
          } else {
            fallbackToCache();
          }
        }
      } catch (err) {
        fallbackToCache();
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [slug, navigate]);

  useEffect(() => {
    if (!product) return;
    const previousTitle = document.title;
    document.title = product.metaTitle || `${product.name} | Improveaura`;

    const setMetaTag = (name: string, content: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    const description = product.metaDescription || stripHtml(product.description);
    if (description) setMetaTag('description', description);
    if (product.seoKeywords) setMetaTag('keywords', product.seoKeywords);
    // Product pages are reached via the store/cart flow rather than surfaced
    // in the public nav/homepage, so kept out of search results.
    setMetaTag('robots', 'noindex, nofollow');

    return () => {
      document.title = previousTitle;
    };
  }, [product]);

  useEffect(() => {
    const defaultColor = product?.colors && product.colors.length > 0 ? product.colors[0] : null;
    const defaultVariant = product?.variants && product.variants.length > 0 ? product.variants[0] : null;
    setSelectedColorIndex(defaultColor ? 0 : null);
    setSelectedImage(defaultVariant?.image || defaultColor?.image || product?.image || null);
    setSelectedSize(product?.sizes && product.sizes.length > 0 ? product.sizes[0] : null);
    setSelectedMaterial(product?.materials && product.materials.length > 0 ? product.materials[0] : null);
    setSelectedVariantIndex(defaultVariant ? 0 : null);
    setQuantity(1);
  }, [product?.id]);

  const handleSelectColor = (index: number) => {
    setSelectedColorIndex(index);
    const color = product?.colors?.[index];
    setSelectedImage(color?.image || product?.image || null);
  };

  const galleryImages = product
    ? Array.from(new Set([product.image, ...(product.gallery || [])].filter(Boolean)))
    : [];

  const stepGalleryImage = (direction: 1 | -1) => {
    if (galleryImages.length < 2) return;
    const currentIndex = galleryImages.indexOf(selectedImage || galleryImages[0]);
    const nextIndex = (currentIndex + direction + galleryImages.length) % galleryImages.length;
    setSelectedImage(galleryImages[nextIndex]);
  };

  useEffect(() => {
    if (galleryImages.length < 2) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || (document.activeElement as HTMLElement)?.isContentEditable) return;
      if (e.key === 'ArrowLeft') stepGalleryImage(-1);
      else if (e.key === 'ArrowRight') stepGalleryImage(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [galleryImages, selectedImage]);

  const activeMediaUrl = selectedImage || product?.image || '';
  const isActiveVideo = isVideoUrl(activeMediaUrl);

  // Blurred/wrapped/out-of-stock images are deliberately obscured until purchase — the
  // magnifier reads straight from the same image URL, so letting it run there would hand
  // the user a clear, full-resolution view of exactly what's supposed to stay hidden.
  // Zooming a video makes no sense either, so it's excluded the same way.
  const zoomAllowed = !shouldBlur && !shouldWrap && !product?.isOutOfStock && !isActiveVideo;

  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomAllowed || !supportsHoverZoom) return;
    const rect = imageBoxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const x = Math.min(100, Math.max(0, (relX / rect.width) * 100));
    const y = Math.min(100, Math.max(0, (relY / rect.height) * 100));
    setZoomPct({ x, y });
    setCursorPos({ x: e.clientX, y: e.clientY });
    const half = LENS_SIZE / 2;
    setLensPos({
      x: Math.min(Math.max(relX, half), rect.width - half),
      y: Math.min(Math.max(relY, half), rect.height - half),
    });
  };

  const handleImageMouseEnter = () => {
    if (zoomAllowed && supportsHoverZoom) setIsZooming(true);
  };

  const handleImageMouseLeave = () => setIsZooming(false);

  const adjustZoom = (delta: number) => {
    setZoomLevel((z) => Math.min(4, Math.max(1.5, +(z + delta).toFixed(1))));
  };

  const activeVariant =
    product?.variants && selectedVariantIndex !== null ? product.variants[selectedVariantIndex] : undefined;

  const getSelectedVariant = () => {
    const paletteColor = product?.colors && selectedColorIndex !== null ? product.colors[selectedColorIndex] : undefined;
    const color = activeVariant?.name
      ? { name: activeVariant.name, hex: activeVariant.colorHex || '#1a1a1a', image: activeVariant.image }
      : paletteColor
      ? { name: paletteColor.name, hex: paletteColor.hex, image: paletteColor.image }
      : undefined;
    return {
      color,
      size: activeVariant?.size || selectedSize || undefined,
      material: selectedMaterial || undefined,
      price: activeVariant?.price,
      sku: activeVariant?.sku,
    };
  };

  const handleAddToCart = () => {
    if (product && !product.isOutOfStock) {
      for (let i = 0; i < quantity; i++) {
        addToCart(product, getSelectedVariant());
      }
      console.warn(`${product.name} added to cart!`);
    }
  };

  const handleBuyNow = () => {
    if (product && !product.isOutOfStock) {
        for (let i = 0; i < quantity; i++) {
          addToCart(product, getSelectedVariant());
        }
        // Navigate to cart with a state flag to open checkout immediately
        navigate('/cart', { state: { openCheckout: true } });
    }
  };

  const isSaleActive = (product: Product) => {
      if (!product.salePrice) return false;
      const now = new Date();
      const start = product.saleStart ? new Date(product.saleStart) : null;
      const end = product.saleEnd ? new Date(product.saleEnd) : null;
      
      if (start && now < start) return false;
      if (end && now > end) return false;
      return true;
  };

  if (isLoading) {
    return (
      <div className="bg-white min-h-screen  pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse">
          {/* Back Button Skeleton */}
          <div className="h-6 w-32 bg-slate-100 rounded mb-8"></div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
            {/* Image Skeleton */}
            <div className="space-y-6">
              <div className="aspect-square bg-slate-100 rounded-[2rem] border border-slate-50"></div>
            </div>

            {/* Details Skeleton */}
            <div className="flex flex-col">
              {/* Badges */}
              <div className="flex gap-2 mb-6">
                <div className="h-6 w-20 bg-slate-100 rounded-full"></div>
                <div className="h-6 w-24 bg-slate-100 rounded-full"></div>
              </div>
              
              {/* Title */}
              <div className="h-12 w-3/4 bg-slate-100 rounded-xl mb-6"></div>
              
              {/* Price & Rating */}
              <div className="flex items-center space-x-4 mb-8">
                <div className="h-10 w-24 bg-slate-100 rounded-lg"></div>
                <div className="h-6 w-32 bg-slate-100 rounded-lg"></div>
              </div>

              {/* Description */}
              <div className="space-y-4 mb-8">
                <div className="h-4 w-full bg-slate-100 rounded"></div>
                <div className="h-4 w-full bg-slate-100 rounded"></div>
                <div className="h-4 w-2/3 bg-slate-100 rounded"></div>
              </div>

              {/* Checklist */}
              <div className="space-y-4 mb-8">
                <div className="h-5 w-48 bg-slate-100 rounded"></div>
                <div className="h-5 w-48 bg-slate-100 rounded"></div>
                <div className="h-5 w-48 bg-slate-100 rounded"></div>
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="h-24 bg-slate-100 rounded-xl"></div>
                <div className="h-24 bg-slate-100 rounded-xl"></div>
                <div className="h-24 bg-slate-100 rounded-xl"></div>
              </div>

              {/* Buttons */}
              <div className="mt-auto flex flex-row gap-2 sm:gap-4">
                <div className="h-14 sm:h-16 flex-1 bg-slate-100 rounded-xl"></div>
                <div className="h-14 sm:h-16 flex-1 bg-slate-100 rounded-xl"></div>
                <div className="h-14 sm:h-16 w-14 sm:w-20 bg-slate-100 rounded-xl"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const onSale = isSaleActive(product) && !activeVariant;
  // A variant without its own price falls back to the product's own admin-entered
  // price/sale price, rather than silently showing $0 — a variant price is an
  // optional override, not a required field.
  const currentPrice = activeVariant?.price || (onSale ? product.salePrice : product.price);
  const discountPercent = onSale ? getDiscountPercent(product.price, product.salePrice) : null;
  const unitPrice = parsePriceNumber(currentPrice) ?? 0;
  const unitOriginalPrice = parsePriceNumber(product.price) ?? 0;
  const totalPrice = unitPrice * quantity;
  const totalOriginalPrice = unitOriginalPrice * quantity;
  const categoryInfo = storeSettings.categories?.find(
    c => c.name.toLowerCase() === product.category?.toLowerCase()
  );

  // Check for active countdown timers for this product
  const activeCountdowns = (storeSettings.productCountdowns || []).filter(
    c => c.enabled && (String(c.productId) === String(product.id) || c.productId === 'all')
  );

  // Fallback: If no multi-product countdown matches, check legacy flashDeal
  const legacyFlashDealCountdown: ProductCountdown | null = 
    activeCountdowns.length === 0 && storeSettings.flashDeal?.enabled && 
    (String(storeSettings.flashDeal.productId) === String(product.id) || !storeSettings.flashDeal.productId)
      ? {
          id: 'legacy-flash-deal',
          productId: storeSettings.flashDeal.productId || String(product.id),
          enabled: storeSettings.flashDeal.enabled,
          title: storeSettings.flashDeal.customTitle || product.name,
          tag: storeSettings.flashDeal.tag || 'Flash Blessed Deal',
          discountPrice: storeSettings.flashDeal.customPrice || product.salePrice || product.price,
          originalPrice: storeSettings.flashDeal.customOriginalPrice || product.price,
          days: storeSettings.flashDeal.days || '02',
          hours: storeSettings.flashDeal.hours || '14',
          minutes: storeSettings.flashDeal.minutes || '38',
          seconds: storeSettings.flashDeal.seconds || '45',
          theme: 'amber',
          showOnProductPage: true,
          productPagePosition: 'above_cta',
          showOnStorePage: true,
        }
      : null;

  const displayCountdowns = activeCountdowns.length > 0 
    ? activeCountdowns 
    : (legacyFlashDealCountdown ? [legacyFlashDealCountdown] : []);

  const isAdmin = typeof window !== 'undefined' && (localStorage.getItem('sacred_admin_logged_in') === 'true' || window.location.search.includes('admin=true'));

  const handleMoveCountdown = (countdownId: string, direction: 'up' | 'down') => {
    let target = (storeSettings.productCountdowns || []).find(c => c.id === countdownId);
    let allCountdowns = [...(storeSettings.productCountdowns || [])];

    if (!target && countdownId === 'legacy-flash-deal' && legacyFlashDealCountdown) {
      target = { ...legacyFlashDealCountdown, id: `cd-${Date.now()}` };
      allCountdowns.push(target);
    }

    if (!target) return;

    const newPos = direction === 'up' 
      ? getNextPositionUp(target.productPagePosition) 
      : getNextPositionDown(target.productPagePosition);

    const updatedList = allCountdowns.map(c => 
      c.id === target?.id ? { ...c, productPagePosition: newPos } : c
    );

    const updatedSettings: StoreSettings = {
      ...storeSettings,
      productCountdowns: updatedList,
    };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
  };

  const renderCountdownAt = (pos: ProductPageCountdownPosition) => {
    const matching = displayCountdowns.filter(c => c.productPagePosition === pos && c.showOnProductPage !== false);
    if (matching.length === 0) return null;

    return (
      <div className="my-2">
        {matching.map(cd => (
          <ProductCountdownTimer
            key={cd.id}
            countdown={cd}
            product={product}
            position={pos}
            isAdmin={isAdmin}
            onMoveUp={() => handleMoveCountdown(cd.id, 'up')}
            onMoveDown={() => handleMoveCountdown(cd.id, 'down')}
            onBuyNowClick={handleBuyNow}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white min-h-screen  pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section 1: Top of Page Full-Width Header Banner */}
        {renderCountdownAt('top_banner')}

        {/* Top Breadcrumbs & Back Navigation with Category Picture */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 font-medium">
            <Link to="/store" className="hover:text-spirit-900 transition-colors">Store</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link 
              to={`/store?category=${encodeURIComponent(product.category)}`}
              className="hover:text-spirit-900 transition-colors inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200"
            >
              {categoryInfo?.image && (
                <img src={categoryInfo.image} alt={product.category} className="w-4 h-4 rounded-full object-cover" />
              )}
              <span className="font-semibold text-spirit-900">{product.category}</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 truncate max-w-[180px] sm:max-w-[300px]">{product.name}</span>
          </div>

          <button 
            onClick={() => navigate(-1)} 
            className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-spirit-900 transition-colors"
          >
            <ArrowLeft size={16} className="mr-1.5" /> Back to Store
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
          {/* Image Gallery Side */}
          <div className="space-y-6">
            <div
              ref={imageBoxRef}
              onMouseEnter={handleImageMouseEnter}
              onMouseMove={handleImageMouseMove}
              onMouseLeave={handleImageMouseLeave}
              className="aspect-square bg-spirit-50 rounded-[2rem] overflow-hidden shadow-lg border border-spirit-100 relative group"
            >
              {isActiveVideo ? (
                (() => {
                  const embedUrl = getVideoEmbedUrl(activeMediaUrl);
                  return embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={`${product.name} video`}
                      className="w-full h-full"
                      frameBorder="0"
                      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      key={activeMediaUrl}
                      src={activeMediaUrl}
                      controls
                      className="w-full h-full object-contain bg-black"
                    />
                  );
                })()
              ) : (
                <img
                  src={activeMediaUrl}
                  alt={product.name}
                  className={`w-full h-full object-cover transition-transform duration-700
                      ${product.isOutOfStock ? 'grayscale opacity-60' : zoomAllowed && supportsHoverZoom ? '' : 'hover:scale-105'}
                      ${shouldBlur ? 'blur-xl scale-110' : ''}
                  `}
                  style={shouldWrap ? { clipPath: 'polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)' } : undefined}
                />
              )}

               {/* Lens: a small circle that tracks the cursor — purely a "you are here"
                   indicator, not a literal crop outline, so it stays compact regardless
                   of zoom level while the magnifier panel shows the actual result. */}
               {isZooming && zoomAllowed && (
                 <div
                   className="absolute z-30 rounded-full border-2 border-white/90 bg-white/10 pointer-events-none shadow-[0_0_8px_rgba(0,0,0,0.25)]"
                   style={{
                     left: lensPos.x - LENS_SIZE / 2,
                     top: lensPos.y - LENS_SIZE / 2,
                     width: LENS_SIZE,
                     height: LENS_SIZE,
                   }}
                 />
               )}

               {/* Zoom in/out controls */}
               {zoomAllowed && (
                 <div className="absolute top-3 right-3 z-30 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button
                     type="button"
                     onClick={(e) => { e.stopPropagation(); adjustZoom(0.5); }}
                     aria-label="Zoom in"
                     title="Zoom in"
                     className="w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center text-spirit-900 hover:bg-white transition-colors disabled:opacity-40"
                     disabled={zoomLevel >= 4}
                   >
                     <ZoomIn className="w-4 h-4" />
                   </button>
                   <button
                     type="button"
                     onClick={(e) => { e.stopPropagation(); adjustZoom(-0.5); }}
                     aria-label="Zoom out"
                     title="Zoom out"
                     className="w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center text-spirit-900 hover:bg-white transition-colors disabled:opacity-40"
                     disabled={zoomLevel <= 1.5}
                   >
                     <ZoomOut className="w-4 h-4" />
                   </button>
                 </div>
               )}

               {/* Wrap Overlay (Top-Left diagonal shroud) */}
               {shouldWrap && !product.isOutOfStock && (
                    <div 
                        className="absolute inset-0 z-20 cursor-pointer group/wrap-cover pointer-events-auto"
                        onClick={() => setShowRevealModal(true)}
                    >
                        <div 
                            className="absolute inset-0 bg-amber-950/40 pointer-events-none"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)' }}
                        />
                        <div className="absolute top-6 left-6 bg-amber-500/80 backdrop-blur-sm text-spirit-950 text-xs uppercase font-bold tracking-widest px-3 py-1.5 rounded-md flex items-center gap-1.5 shadow-lg">
                            <Lock size={14} className="animate-pulse" /> Premium Shrouded Artifact
                        </div>
                    </div>
               )}

               {/* Blur Overlay */}
               {shouldBlur && !product.isOutOfStock && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 p-6 text-center">
                        <div className="bg-black/30 backdrop-blur-sm p-4 rounded-2xl border border-white/20 text-white shadow-2xl">
                            <Lock size={32} className="mx-auto mb-2 opacity-80" />
                            <p className="font-bold uppercase tracking-widest text-sm">Purchase to Unlock</p>
                            <p className="text-[10px] text-slate-200 mt-1">This item contains hidden spiritual content.</p>
                        </div>
                    </div>
               )}

               {product.isOutOfStock && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none z-20">
                         <div className="bg-red-600 text-white px-6 py-3 rounded-full font-bold uppercase tracking-widest text-lg shadow-2xl transform rotate-[-5deg]">
                            Out of Stock
                         </div>
                    </div>
               )}

               {galleryImages.length > 1 && (
                 <>
                   <button
                     type="button"
                     onClick={() => stepGalleryImage(-1)}
                     aria-label="Previous image"
                     className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center text-spirit-900 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                   >
                     <ChevronLeft className="w-5 h-5" />
                   </button>
                   <button
                     type="button"
                     onClick={() => stepGalleryImage(1)}
                     aria-label="Next image"
                     className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center text-spirit-900 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                   >
                     <ChevronRight className="w-5 h-5" />
                   </button>
                 </>
               )}
            </div>

            {/* Floating magnifier — `position: fixed` so it isn't clipped by the image
                box's own `overflow-hidden`, and follows the cursor (offset so the panel
                itself never sits under the pointer) rather than living in a fixed spot. */}
            {isZooming && zoomAllowed && (() => {
              const panelSize = 320;
              const margin = 16;
              const left = Math.min(Math.max(cursorPos.x + 24, margin), window.innerWidth - panelSize - margin);
              const top = Math.min(Math.max(cursorPos.y - panelSize / 2, margin), window.innerHeight - panelSize - margin);
              return (
                <div
                  className="hidden md:block fixed z-[200] rounded-2xl border-4 border-white shadow-2xl pointer-events-none bg-white overflow-hidden"
                  style={{
                    left,
                    top,
                    width: panelSize,
                    height: panelSize,
                    backgroundImage: `url(${selectedImage || product.image})`,
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: `${zoomLevel * 100}%`,
                    backgroundPosition: `${zoomPct.x}% ${zoomPct.y}%`,
                  }}
                />
              );
            })()}

            {/* Thumbnail Gallery */}
            {galleryImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {galleryImages.map((img, index) => {
                  const isVideo = isVideoUrl(img);
                  const videoThumb = isVideo ? getVideoThumbnail(img) : null;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedImage(img)}
                      className={`relative shrink-0 w-9 h-9 sm:w-11 sm:h-11 rounded-lg overflow-hidden border-2 transition-all ${
                        activeMediaUrl === img
                          ? 'border-spirit-900 shadow-md'
                          : 'border-spirit-100 opacity-70 hover:opacity-100 hover:border-spirit-300'
                      }`}
                    >
                      {isVideo ? (
                        <>
                          {videoThumb ? (
                            <img src={videoThumb} alt={`${product.name} video ${index + 1}`} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-800">
                              <Film className="w-3.5 h-3.5 text-slate-300" />
                            </div>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                            <PlayCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow" />
                          </div>
                        </>
                      ) : (
                        <img src={img} alt={`${product.name} ${index + 1}`} className="w-full h-full object-cover" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Details Side */}
          <div className="flex flex-col">
            <div className="mb-4 flex flex-wrap items-center gap-2">
               {/* Category Badge with updated category image */}
               <Link
                 to={`/store?category=${encodeURIComponent(product.category)}`}
                 className="inline-flex items-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all shadow-2xs group"
               >
                 {categoryInfo?.image && (
                   <img 
                     src={categoryInfo.image} 
                     alt={product.category} 
                     className="w-4 h-4 rounded-full object-cover group-hover:scale-110 transition-transform" 
                   />
                 )}
                 <span>{product.category}</span>
               </Link>

               {product.sku && (
                   <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                     SKU: {product.sku}
                   </span>
               )}
               {onSale && !product.isOutOfStock && (
                   <span className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                     <Tag size={12} /> {product.saleTag || "On Sale"}
                     {discountPercent !== null && ` -${discountPercent}%`}
                   </span>
               )}
            </div>

            {/* Position 2: Above Title & Badges */}
            {renderCountdownAt('above_title')}
            
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-spirit-900 mb-3 leading-tight">{product.name}</h1>

            <div className="flex items-center mb-4">
              {typeof product.rating === "number" ? (
                <div className="flex items-center text-yellow-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${i < Math.round(product.rating!) ? "fill-current" : "fill-none text-slate-200"}`}
                    />
                  ))}
                  <span className="text-slate-700 text-xs ml-1.5 font-bold">{product.rating.toFixed(1)}</span>
                  {typeof product.reviewCount === "number" && (
                    <span className="text-slate-400 text-xs ml-1">
                      ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-slate-400 text-xs">No reviews yet</span>
              )}
            </div>

            <div className="space-y-4 mb-4">
              {/* Position 4: Above CTA Buttons (High Urgency) */}
              {renderCountdownAt('above_cta')}

              <div className="flex flex-row flex-wrap items-center gap-2.5 sm:gap-3">
                {/* Amount — recalculated live as the quantity stepper below changes */}
                {onSale ? (
                    <div className="flex items-baseline gap-2">
                        <div className="text-xl font-bold text-accent-600">{formatPrice(totalPrice, product.currency)}</div>
                        <div className="text-sm text-slate-400 line-through">{formatPrice(totalOriginalPrice, product.currency)}</div>
                        {discountPercent !== null && (
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                            -{discountPercent}% OFF
                          </span>
                        )}
                    </div>
                ) : (
                    <div className="text-xl font-bold text-accent-600">{formatPrice(totalPrice, product.currency)}</div>
                )}

                {/* Quantity Stepper */}
                <div className="flex items-center bg-spirit-50/70 border-2 border-spirit-200 rounded-full shadow-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 flex items-center justify-center text-spirit-700 hover:bg-spirit-100 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-extrabold text-sm text-spirit-900 select-none">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="w-9 h-9 flex items-center justify-center text-spirit-700 hover:bg-spirit-100 active:scale-95 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Add to Cart */}
                <button
                  onClick={handleAddToCart}
                  disabled={!!product.isOutOfStock}
                  className={`font-bold py-2.5 px-5 rounded-full shadow-md flex items-center justify-center gap-1.5 text-xs sm:text-sm transition-all ${product.isOutOfStock ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' : 'bg-spirit-900 text-white hover:bg-accent-600 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'}`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span className="sm:hidden">Add</span>
                  <span className="hidden sm:inline">Add to Cart</span>
                </button>

                {/* Wishlist */}
                <button
                  onClick={() => setIsWishlisted(!isWishlisted)}
                  aria-label="Add to wishlist"
                  title="Add to wishlist"
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 flex items-center justify-center shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 ${
                    isWishlisted
                      ? 'border-accent-500 bg-accent-50 text-accent-600'
                      : 'border-spirit-200 bg-white text-spirit-400 hover:border-accent-400 hover:text-accent-600 hover:bg-accent-50'
                  }`}
                >
                  <Heart className={`w-4 h-4 sm:w-5 sm:h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>

                {/* Share */}
                <ShareMenu
                  url={typeof window !== 'undefined' ? window.location.href : ''}
                  title={product.name}
                  text={`Check out ${product.name} on Improveaura`}
                />
              </div>

              {/* Position 5: Below Action Buttons */}
              {renderCountdownAt('below_cta')}
            </div>

            {!!effectiveCoinsReward(product) && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full mb-6">
                <Sparkles size={14} /> Earn {effectiveCoinsReward(product).toLocaleString()} {COIN_NAME} on this purchase
                {isCoinsPromoActive(product) && (
                  <span className="ml-1 text-[10px] font-extrabold uppercase bg-amber-600 text-white px-1.5 py-0.5 rounded-full tracking-wide">
                    Limited Time
                  </span>
                )}
              </div>
            )}

            {/* Position 3: Below Price & Rating */}
            {renderCountdownAt('below_price')}

            {/* Color Variants */}
            {product.colors && product.colors.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-bold text-spirit-900 mb-2.5">
                  Color{selectedColorIndex !== null && product.colors[selectedColorIndex] ? `: ${product.colors[selectedColorIndex].name}` : ''}
                </p>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map((color, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectColor(index)}
                      title={color.name}
                      aria-label={color.name}
                      className={`w-10 h-10 rounded-full border-2 shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 ${
                        selectedColorIndex === index
                          ? 'border-accent-500 ring-2 ring-accent-500 shadow-md scale-105'
                          : 'border-white ring-1 ring-spirit-200 hover:ring-accent-400'
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Size Variants */}
            {product.sizes && product.sizes.length > 0 && (
              product.productType === 'Rings/Stones' ? (
                <div className="mb-6">
                  <p className="text-sm font-bold text-spirit-900 mb-2.5">
                    Ring Size{selectedSize ? `: ${selectedSize}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {product.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        aria-label={`Ring size ${size}`}
                        className={`w-11 h-11 shrink-0 rounded-full border-2 flex items-center justify-center leading-none text-sm font-bold shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 ${
                          selectedSize === size
                            ? 'border-accent-500 bg-accent-50 text-accent-600 shadow-md scale-105'
                            : 'border-spirit-200 text-spirit-700 bg-white hover:border-accent-400 hover:bg-accent-50 hover:text-accent-600'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mb-6">
                  <p className="text-sm font-bold text-spirit-900 mb-2.5">
                    Size{selectedSize ? `: ${selectedSize}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {product.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`w-10 h-10 shrink-0 rounded-full border-2 flex items-center justify-center leading-none text-sm font-bold shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 ${
                          selectedSize === size
                            ? 'border-accent-500 bg-accent-50 text-accent-600 shadow-md scale-105'
                            : 'border-spirit-200 text-spirit-700 bg-white hover:border-accent-400 hover:bg-accent-50 hover:text-accent-600'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* Material Type Variants */}
            {product.materials && product.materials.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-bold text-spirit-900 mb-2.5">
                  Material{selectedMaterial ? `: ${selectedMaterial}` : ''}
                </p>
                <div className="flex flex-wrap gap-3">
                  {product.materials.map((material) => (
                    <button
                      key={material}
                      type="button"
                      onClick={() => setSelectedMaterial(material)}
                      className={`flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full border-2 text-sm font-bold shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 ${
                        selectedMaterial === material
                          ? 'border-accent-500 bg-accent-50 text-accent-600 shadow-md scale-105'
                          : 'border-spirit-200 bg-white text-spirit-700 hover:border-accent-400 hover:bg-accent-50 hover:text-accent-600'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border-2 border-white shadow-inner shrink-0 ring-1 ring-black/5"
                        style={{ background: MATERIAL_SWATCH_STYLES[material] || '#cbd5e1' }}
                      />
                      <span>{material}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Variant combinations (Clothing: color & size; Herbs/Cosmetics: shade & weight/volume) */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-bold text-spirit-900 mb-2.5">Variants</p>
                <div className="flex flex-wrap gap-3">
                  {product.variants.map((variant, index) => {
                    const label = [variant.name, variant.size].filter(Boolean).join(' · ');
                    const isSelected = selectedVariantIndex === index;
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => {
                          setSelectedVariantIndex(index);
                          if (variant.image) setSelectedImage(variant.image);
                        }}
                        title={label}
                        aria-label={label}
                        className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center shadow-sm transition-all hover:scale-105 hover:shadow-md active:scale-95 ${
                          isSelected
                            ? 'ring-2 ring-accent-500 shadow-md scale-105'
                            : 'ring-[0.5px] ring-spirit-200 hover:ring-accent-400'
                        }`}
                        style={{ backgroundColor: variant.colorHex || '#f8fafc' }}
                      >
                        {!variant.colorHex && (
                          <span className={`text-sm font-bold leading-none text-center px-0.5 ${isSelected ? 'text-accent-600' : 'text-spirit-700'}`}>
                            {variant.size || variant.name}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="text-slate-600 mb-8 font-light leading-relaxed text-base sm:text-lg">
              {(() => {
                const shortText = stripHtml(product.description) ||
                  'Experience spiritual tranquility with this sacred item, curated to enhance your connection and bring peace to your daily life.';
                const LIMIT = 180;
                return shortText.length > LIMIT ? `${shortText.slice(0, LIMIT).trimEnd()}…` : shortText;
              })()}
            </p>

            <div className="space-y-4 mb-8">
               <div className="flex items-center text-sm text-slate-600">
                  {product.isOutOfStock ? (
                      <span className="flex items-center text-red-600 font-bold"><XCircle className="w-5 h-5 mr-3" /> Currently Out of Stock</span>
                  ) : (
                      <span className="flex items-center"><Check className="w-5 h-5 text-green-500 mr-3" /> In Stock & Ready to Ship</span>
                  )}
               </div>
               <div className="flex items-center text-sm text-slate-600">
                 <Check className="w-5 h-5 text-green-500 mr-3" /> Spiritually Cleansed
               </div>
               <div className="flex items-center text-sm text-slate-600">
                 <Check className="w-5 h-5 text-green-500 mr-3" /> Includes Usage Instructions
               </div>
            </div>

            {/* Position 6: Below Description & Checklist */}
            {renderCountdownAt('below_description')}

          </div>
        </div>

        {/* Full-Width Product Description */}
        {(product.content || product.description) && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-spirit-900 mb-6">Product Description</h2>
            <div className="prose prose-lg max-w-none text-slate-600 font-light leading-relaxed">
              {product.content ? (
                <BlogContentRenderer content={product.content} />
              ) : (
                <div dangerouslySetInnerHTML={{ __html: product.description! }} />
              )}
            </div>
          </div>
        )}

        {/* Category Showcase & Related Collection Section */}
        {categoryInfo && (
          <div className="mt-16 pt-10 border-t border-slate-200">
            {/* Category Banner Card */}
            <div className="group relative bg-gradient-to-r from-amber-50 via-white to-amber-50/40 rounded-3xl p-6 sm:p-8 border border-amber-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden mb-12">
              <div className="flex items-center gap-5 z-10 w-full md:w-auto">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 border-2 border-white shadow-md bg-slate-100">
                  <img 
                    src={categoryInfo.image} 
                    alt={categoryInfo.name} 
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500" 
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 text-amber-700 text-xs font-bold uppercase tracking-wider mb-1">
                    <span>Category Collection</span>
                  </div>
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-spirit-950">
                    {categoryInfo.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 font-light mt-0.5 max-w-md">
                    {categoryInfo.subtitle || `Explore blessed items curated for our ${categoryInfo.name} collection.`}
                  </p>
                </div>
              </div>

              <Link
                to={`/store?category=${encodeURIComponent(categoryInfo.name)}`}
                className="shrink-0 w-full md:w-auto text-center inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white text-xs font-bold py-3 px-6 rounded-full transition-all shadow-sm z-10"
              >
                <span>Explore All {categoryInfo.name} Items</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Related Products in Category */}
            {relatedProducts.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-serif font-bold text-spirit-900">
                      More From {product.category}
                    </h3>
                    <p className="text-xs text-slate-500 font-light mt-0.5">Complementary spiritual items in this category</p>
                  </div>
                  <Link
                    to={`/store?category=${encodeURIComponent(product.category)}`}
                    className="text-xs font-bold text-accent-700 hover:text-accent-800 flex items-center gap-1"
                  >
                    <span>View Collection</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                  {relatedProducts.map(rel => (
                    <Link
                      key={rel.id}
                      to={getProductUrl(rel)}
                      className="group bg-white rounded-2xl p-3 border border-slate-100 shadow-xs hover:shadow-lg hover:border-accent-200 transition-all flex flex-col"
                    >
                      <div className="aspect-square rounded-xl overflow-hidden bg-slate-50 mb-3 relative">
                        <img 
                          src={rel.image} 
                          alt={rel.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      </div>
                      <span className="text-[10px] font-bold text-accent-700 uppercase tracking-wider">{rel.category}</span>
                      <h4 className="font-serif font-bold text-sm text-spirit-900 group-hover:text-accent-600 transition-colors line-clamp-1 mt-0.5">
                        {rel.name}
                      </h4>
                      <div className="mt-auto pt-2 flex items-baseline gap-2">
                        <span className="font-bold text-sm text-spirit-900">{formatPrice(rel.salePrice || rel.price, rel.currency)}</span>
                        {rel.salePrice && <span className="text-xs text-slate-400 line-through">{formatPrice(rel.price, rel.currency)}</span>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Position 7: Bottom of Product Page */}
        {renderCountdownAt('bottom_page')}

        {/* Product FAQs (admin-managed, via the FAQs tab in the admin panel) */}
        {product && (() => {
          const productFaqItems = getFaqsForProduct(faqs, product.id).map((f) => ({
            id: f.id,
            question: f.question,
            answer: f.answer,
          }));
          if (productFaqItems.length === 0) return null;
          return (
            <div className="mt-10 bg-white rounded-3xl p-6 sm:p-10 border border-slate-200">
              <FaqAccordion items={productFaqItems} title="Frequently Asked Questions" />
            </div>
          );
        })()}

        {/* Customer Reviews — visible immediately on submit; admin can hide/edit/delete from the "Product Reviews" tab */}
        {product && (
          <ProductReviews
            productId={String(product.id)}
            rating={product.rating}
            reviewCount={product.reviewCount}
            onAggregateChange={(rating, reviewCount) =>
              setProduct((prev) => (prev ? { ...prev, rating: rating ?? undefined, reviewCount } : prev))
            }
          />
        )}
      </div>

      {/* REVEAL WRAPPED IMAGE MODAL */}
      {showRevealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
              className="absolute inset-0 bg-spirit-950/80 backdrop-blur-md" 
              onClick={() => setShowRevealModal(false)}
          />
          <div className="relative bg-white rounded-[2rem] max-w-sm w-full overflow-hidden shadow-2xl border border-spirit-100 z-10 animate-scale-up">
            {/* Top header banner in modal with gold design */}
            <div className="bg-gradient-to-br from-spirit-900 to-amber-950 p-6 text-center text-white relative">
              <button 
                onClick={() => setShowRevealModal(false)} 
                className="absolute top-4 right-4 text-white/50 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition"
              >
                <XCircle size={16} />
              </button>
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-3 text-amber-400">
                <Lock size={20} className="animate-pulse" />
              </div>
              <h3 className="font-serif font-bold text-lg uppercase tracking-wide text-amber-100">Premium Image Wrapped</h3>
              <p className="text-[10px] text-slate-300 mt-1 font-sans">The original high-resolution physical item remains covered</p>
            </div>
            
            {/* Product Preview Body */}
            <div className="p-6 text-center space-y-4">
              <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden shadow-lg border border-slate-100 relative bg-slate-50">
                <img 
                  src={product.image} 
                  alt={product.name} 
                  className="w-full h-full object-cover" 
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 10%, 10% 100%, 0 100%)' }}
                />
                <div className="absolute inset-0 bg-gradient-to-br from-spirit-950 to-amber-950/80" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 10%, 10% 100%, 0 100%)' }} />
                <div className="absolute right-2 bottom-2 bg-amber-500 text-spirit-950 p-1 rounded-full"><Lock size={12} /></div>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-sans font-bold text-gray-800 uppercase tracking-wider text-xs">{product.name}</h4>
                <p className="text-[11px] text-gray-500 leading-relaxed max-w-xs mx-auto">
                  To preserve the sacred and pristine energetic properties of this premium article, its high-definition digital representation is diagonally shrouded.
                </p>
                <p className="text-[11px] text-spirit-800 font-bold bg-spirit-50 py-2 px-3 rounded-lg border border-spirit-100 inline-block font-mono">
                  🔒 Buy this product to view/unlock the full image.
                </p>
              </div>
            </div>
            
            {/* Buy / Close Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => setShowRevealModal(false)}
                className="flex-1 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-lg transition"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowRevealModal(false);
                  handleBuyNow();
                }}
                className="flex-1 bg-spirit-900 text-white py-2 text-xs font-bold rounded-lg text-center hover:bg-spirit-800 transition shadow-md"
              >
                Buy This Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductPage;
