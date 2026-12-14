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

interface SluggableBlogPost {
  id: string | number;
  slug?: string | null;
  title?: string;
}

/**
 * The canonical slug for a blog post. Unlike products (always derived from
 * the name), a blog post's custom/admin-typed slug always wins when set —
 * that's the whole point of letting an admin type their own — falling back
 * to one derived from the title, and finally to its id.
 */
export function getBlogPostSlug(post: SluggableBlogPost): string {
  const custom = post.slug ? slugify(post.slug) : "";
  if (custom) return custom;
  const fromTitle = post.title ? slugify(post.title) : "";
  return fromTitle || String(post.id);
}

/** The canonical blog-post URL path, e.g. "/blog/finding-stillness-silent-heart". */
export function getBlogPostUrl(post: SluggableBlogPost): string {
  return `/blog/${getBlogPostSlug(post)}`;
}
