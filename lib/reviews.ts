/**
 * Recalculates a product's average rating & review count from its *visible* reviews
 * and writes the aggregate back onto the product row. Every page that lists products
 * (ProductCard, Home, Store, category pages) already reads `rating`/`reviewCount`
 * straight off the product, so this keeps that number correct without needing a
 * live join against `reviews` on every render.
 *
 * Goes through the server (not a direct `products` write) since `products` only
 * accepts writes from admins now — this one narrow recompute stays public because
 * it's triggered right after an anonymous visitor submits a review and only ever
 * recalculates from reviews already in the database, never from client input.
 */
export const recomputeProductRatingAggregate = async (
  productId: string
): Promise<{ rating: number | null; reviewCount: number }> => {
  try {
    const res = await fetch('/api/recompute-product-rating', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || 'Failed to recompute rating.');
    return { rating: data.rating ?? null, reviewCount: data.reviewCount ?? 0 };
  } catch (e) {
    console.warn('Could not sync rating aggregate to product:', e);
    return { rating: null, reviewCount: 0 };
  }
};
