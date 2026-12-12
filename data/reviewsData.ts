// Customer-submitted reviews for a product. Unlike FAQs/testimonials (admin-authored,
// localStorage-cacheable per-browser), reviews are written by many different customers
// across many different browsers, so Supabase is the actual source of truth — the
// localStorage cache here only exists as an offline fallback, mirroring the pattern
// already used by data/faqsData.ts and data/testimonialsData.ts.
export interface ProductReview {
  id: string;
  productId: string;
  customerName: string;
  customerEmail?: string;
  rating: number; // 1-5
  comment: string;
  status: 'visible' | 'hidden'; // admin-controlled; new reviews start 'visible'
  createdAt?: string;
}

const STORAGE_KEY = 'sacred_reviews';

export const getStoredReviews = (): ProductReview[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Failed reading reviews from localStorage', e);
    return [];
  }
};

export const saveStoredReviews = (reviews: ProductReview[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  } catch (e) {
    console.warn('Failed saving reviews to localStorage', e);
  }
};

export const getVisibleReviewsForProduct = (reviews: ProductReview[], productId: string): ProductReview[] =>
  reviews
    .filter((r) => r.status === 'visible' && String(r.productId) === String(productId))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

export interface RatingAggregate {
  average: number | null;
  count: number;
}

/** Rounds to 1 decimal so "4.83333..." reads as "4.8", matching how the rating is displayed everywhere. */
export const computeRatingAggregate = (reviews: ProductReview[]): RatingAggregate => {
  if (reviews.length === 0) return { average: null, count: 0 };
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
  return { average: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
};
