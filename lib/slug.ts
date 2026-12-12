/**
 * Turns arbitrary text into a URL-friendly slug, e.g. "Natural Yemeni Aqeeq" -> "natural-yemeni-aqeeq".
 */
export function slugify(text: string): string {
  return text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface SluggableProduct {
  id: string | number;
  name?: string;
}

/** The canonical slug for a product, derived from its name (falls back to its id). */
export function getProductSlug(product: SluggableProduct): string {
  const base = product.name ? slugify(product.name) : "";
  return base || String(product.id);
}

/** The canonical product-page URL path, e.g. "/product/natural-yemeni-aqeeq". */
export function getProductUrl(product: SluggableProduct): string {
  return `/product/${getProductSlug(product)}`;
}
