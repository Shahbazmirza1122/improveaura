
/** A selectable color option; `image` swaps into the product gallery in real time when chosen, falling back to the product's main image when unset. */
export interface ProductColorVariant {
  name: string; // e.g. "Midnight Black"
  hex: string; // swatch color, e.g. "#1a1a1a"
  image?: string; // color-specific image shown when this color is selected
}

// Fixed classifier that drives which type-specific fields the admin form (and the
// storefront selectors) show. Kept separate from `category`, which stays a freely
// editable merchandising label.
export const PRODUCT_TYPES = ['Clothing', 'Rings/Stones', 'Spiritual Item', 'Herbs', 'Cosmetics'] as const;
export type ProductType = typeof PRODUCT_TYPES[number];

// Ring/stone sizes offered, 12 through 26.
export const RING_SIZES: string[] = Array.from({ length: 26 - 12 + 1 }, (_, i) => String(12 + i));

export const MATERIAL_TYPES = ['Brass', 'Silver', 'Gold'] as const;
export type MaterialType = typeof MATERIAL_TYPES[number];

// Clothing sizes offered in the admin's Size dropdown.
export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;

// Standard weight/volume options offered in the admin's dropdown for Herbs & Cosmetics products.
export const WEIGHT_VOLUME_OPTIONS = ['25g', '50g', '100g', '150g', '200g', '250g', '500g', '1kg'] as const;

/**
 * A single variant combination (e.g. "Midnight Black, L" for Clothing, or
 * "50g, Rose Gold" for Herbs/Cosmetics). Variants share the product's base price & SKU;
 * `price`/`sku` only remain here for backward compatibility with older per-variant pricing.
 * `size` doubles as the clothing size or the weight/volume depending on the product's type.
 */
export interface ProductVariantOption {
  name?: string; // color/shade name, e.g. "Midnight Black" or "Rose Gold"
  colorHex?: string; // swatch color for the name, e.g. "#1a1a1a"
  size?: string; // clothing size (from CLOTHING_SIZES) or weight/volume (from WEIGHT_VOLUME_OPTIONS)
  image?: string; // optional photo shown when this variant is picked (Clothing)
  price?: string; // legacy: price override for this specific combination
  sku?: string; // legacy: SKU override for this specific combination
}

// Gradient swatches for ring/stone material options, shared by the admin form and the storefront selector.
export const MATERIAL_SWATCH_STYLES: Record<string, string> = {
  Gold: 'linear-gradient(135deg, #fef3c7 0%, #f6c453 40%, #b8860b 75%, #7a5c00 100%)',
  Silver: 'linear-gradient(135deg, #f8fafc 0%, #d8dee6 40%, #9aa5b1 75%, #6b7480 100%)',
  Brass: 'linear-gradient(135deg, #f3dba0 0%, #c89a4c 40%, #8a5a2b 75%, #5c3a1a 100%)',
};

// Per-product background/text color overrides for the small merchandising badges on
// the product card & page (Choice, Sale, Sold, Stock, Discount %). Any field left unset
// falls back to DEFAULT_TAG_COLORS, so admins only need to override the ones they want to restyle.
export interface ProductTagColors {
  choiceBg?: string;
  choiceText?: string;
  saleBg?: string;
  saleText?: string;
  soldBg?: string;
  soldText?: string;
  stockBg?: string; // "X in stock" (plenty left)
  stockText?: string;
  stockLowBg?: string; // "Only X left" (20 or fewer — the urgency state)
  stockLowText?: string;
  discountBg?: string;
  discountText?: string;
}

export const DEFAULT_TAG_COLORS: Required<ProductTagColors> = {
  choiceBg: '#f6e9c9',
  choiceText: '#7a5c1e',
  saleBg: '#dc2626',
  saleText: '#ffffff',
  soldBg: '#0d9488',
  soldText: '#ffffff',
  stockBg: '#64748b',
  stockText: '#ffffff',
  stockLowBg: '#ea580c',
  stockLowText: '#ffffff',
  discountBg: '#dc2626',
  discountText: '#ffffff',
};

export interface Product {
  id: string;
  name: string;
  price: string;
  currency?: string; // ISO 4217 code (e.g. "USD", "PKR", "EUR"); defaults to USD when unset
  image: string;
  category: string;
  description?: string;
  gallery?: string[]; // Additional image URLs shown on the product detail page, alongside the main `image`
  productType?: ProductType; // Clothing | Rings/Stones | Spiritual Item | Herbs | Cosmetics
  colors?: ProductColorVariant[]; // Selectable color variants (e.g. for clothing)
  sizes?: string[]; // Selectable size labels (e.g. ["S", "M", "L", "XL"], or ring sizes "12".."26")
  materials?: string[]; // Selectable material variants (e.g. for Rings/Stones: "Brass" | "Silver" | "Gold")
  variants?: ProductVariantOption[]; // Weight/volume & shade combinations (e.g. for Herbs/Cosmetics)
  // Merchandising & Placement Fields
  displayArea?: string; // 'catalog' | 'featured' | 'best_sellers' | 'flash_deal' | 'hero'
  assignedSections?: string[]; // IDs of specific custom sections where this product appears
  sku?: string;
  salePrice?: string;
  saleStart?: string;
  saleEnd?: string;
  saleTag?: string; // Custom badge text shown on the product while on sale (e.g. "Flash Sale", "Clearance"); defaults to "Sale"
  isOutOfStock?: boolean;
  isBlurBeforeBuy?: boolean;
  isWrapBeforeBuy?: boolean;
  // Marketplace-style merchandising badges (AliExpress-inspired)
  brand?: string; // Brand/manufacturer name shown as a small verified tag above the title
  isChoice?: boolean; // Shows a "Choice" quality-endorsement badge on the image
  isSuperDeal?: boolean; // Shows a "Super Deal" badge on the image
  couponText?: string; // e.g. "$5 OFF Coupon"; shown as a dashed-border tag when set
  rating?: number; // 0-5 star rating shown next to the sold count
  reviewCount?: number; // Number of reviews backing the rating
  soldCount?: number; // Units sold, shown as "1,234 sold"
  stockCount?: number; // Units remaining; shows an urgency bar when 20 or fewer remain
  tagColors?: ProductTagColors; // Per-product color overrides for the Choice/Sale/Sold/Stock/Discount badges
  coinsReward?: number; // Noor Coins credited to the buyer's wallet per unit, once the order is Paid
  coinsPromoBonus?: number; // Extra Noor Coins per unit on top of coinsReward, only while the promo below is active
  coinsPromoEnd?: string; // ISO datetime — the bonus above applies until this moment, then reverts to just coinsReward
  // Digital delivery
  isVirtual?: boolean; // marks this as a downloadable/virtual product
  downloadFilePath?: string; // object path inside the 'product-downloads' Supabase Storage bucket
  // Page design & SEO fields
  slug?: string; // URL-friendly identifier, for SEO/display purposes
  content?: string; // Full designable product page body (RichTextEditor JSON, same format as BlogPost.content)
  metaTitle?: string; // SEO <title> override
  metaDescription?: string; // SEO meta description
  seoKeywords?: string; // Comma-separated SEO keywords
  searchTags?: string; // Comma-separated tags used for on-site search
}

export const products: Product[] = [
  {
    id: '1',
    name: 'Natural Yemeni Aqeeq',
    price: '$85.00',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=800&auto=format&fit=crop',
    category: 'Gemstones',
    description: 'A rare, authentic Yemeni Aqeeq stone known for its grounding properties and ability to ward off negative energy. Polished to perfection, this gemstone is perfect for rings or pendants.',
    sku: 'GEM-001',
    isOutOfStock: false,
    displayArea: 'featured',
    assignedSections: ['featured_products'],
    brand: 'Haramain Gems',
    isChoice: true,
    rating: 4.8,
    reviewCount: 1243,
    soldCount: 2300,
    stockCount: 14
  },
  {
    id: '2',
    name: 'Crystal Tasbih (33 Beads)',
    price: '$25.00',
    image: 'https://images.unsplash.com/photo-1548925081-d5087ef8f683?q=80&w=800&auto=format&fit=crop',
    category: 'Accessories',
    description: 'Hand-strung crystal Tasbih designed for dhikr and meditation. The cool touch of the beads aids in focus and tranquility during your spiritual recitations.',
    sku: 'ACC-002',
    displayArea: 'featured',
    assignedSections: ['featured_products'],
    brand: 'Noor Essentials',
    couponText: '$3 OFF Coupon',
    rating: 4.6,
    reviewCount: 587,
    soldCount: 5100
  },
  {
    id: '3',
    name: 'Pure Musk Al-Tahara',
    price: '$40.00',
    image: 'https://images.unsplash.com/photo-1702475139208-f2ddabb4fc80?q=80&w=800&auto=format&fit=crop',
    category: 'Fragrance',
    description: 'A thick, creamy, and long-lasting musk with a clean, powdery scent. Traditionally used for purification, its aroma brings a sense of absolute cleanliness and serenity.',
    sku: 'FRG-003',
    displayArea: 'featured',
    assignedSections: ['featured_products'],
    isSuperDeal: true,
    rating: 4.9,
    reviewCount: 982,
    soldCount: 3400,
    stockCount: 8
  },
  {
    id: '4',
    name: 'Hand-Engraved Loh-e-Qurani',
    price: '$150.00',
    image: 'https://images.unsplash.com/photo-1676928117296-66bc2882ec6a?q=80&w=800&auto=format&fit=crop',
    category: 'Art',
    description: 'Exquisite brass plate featuring hand-engraved Loh-e-Qurani script. A powerful symbol of protection and blessings for your home or office.',
    displayArea: 'featured',
    assignedSections: ['featured_products'],
    brand: 'Madina Artisans',
    isChoice: true,
    rating: 5.0,
    reviewCount: 214,
    soldCount: 460
  },
  {
    id: '5',
    name: 'Healing Zamzam Set',
    price: '$55.00',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=800&auto=format&fit=crop',
    category: 'Essentials',
    description: 'A curated set containing authentic Zamzam water and Ajwa dates. A spiritual remedy for physical ailments and a source of immense blessings.',
    displayArea: 'best_sellers',
    assignedSections: ['best_sellers'],
    couponText: '$5 OFF Coupon',
    rating: 4.7,
    reviewCount: 1560,
    soldCount: 8700,
    stockCount: 5
  },
  {
    id: '6',
    name: 'Brass Bakhoor Burner',
    price: '$70.00',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
    category: 'Home',
    description: 'An elegant brass burner for Bakhoor and Oud. Its intricate latticework allows the fragrant smoke to diffuse gently, creating a calming atmosphere.',
    displayArea: 'best_sellers',
    assignedSections: ['best_sellers'],
    brand: 'Haramain Gems',
    rating: 4.5,
    reviewCount: 329,
    soldCount: 1200
  },
  {
    id: '7',
    name: 'Dur-e-Najaf Natural Ring',
    price: '$95.00',
    salePrice: '$79.00',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=800&auto=format&fit=crop',
    category: 'Gemstones',
    description: 'Pure clear quartz from holy Najaf, traditionally regarded for inner serenity, spiritual insight, and protection.',
    sku: 'GEM-007',
    displayArea: 'best_sellers',
    assignedSections: ['best_sellers'],
    isSuperDeal: true,
    isChoice: true,
    rating: 4.8,
    reviewCount: 701,
    soldCount: 2900,
    stockCount: 3
  },
  {
    id: '8',
    name: 'Cold-Pressed Black Seed Oil',
    price: '$35.00',
    salePrice: '$28.00',
    image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?q=80&w=800&auto=format&fit=crop',
    category: 'Essentials',
    description: '100% virgin Ethiopian black seed oil (Habbat al-Barakah), revered in prophetic medicine for complete physical and spiritual vitality.',
    sku: 'ESS-008',
    displayArea: 'best_sellers',
    assignedSections: ['best_sellers'],
    brand: 'Noor Essentials',
    couponText: '$2 OFF Coupon',
    rating: 4.6,
    reviewCount: 1890,
    soldCount: 6200
  }
];
