// Imperatively applies page-level SEO tags (title, meta description/keywords,
// robots, canonical, Open Graph, Twitter Card, and optional JSON-LD) to
// `document.head`, and returns a cleanup function that restores the previous
// title. Pages call this from a `useEffect` keyed on the data it depends on.

export interface SeoMetaOptions {
  title: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
  structuredData?: object | object[];
}

function setNamedMetaTag(attr: "name" | "property", key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export function applySeoMeta(options: SeoMetaOptions): () => void {
  const previousTitle = document.title;
  document.title = options.title;

  if (options.description) setNamedMetaTag("name", "description", options.description);
  if (options.keywords) setNamedMetaTag("name", "keywords", options.keywords);
  setNamedMetaTag("name", "robots", options.noindex ? "noindex, nofollow" : "index, follow");

  setNamedMetaTag("property", "og:title", options.title);
  if (options.description) setNamedMetaTag("property", "og:description", options.description);
  setNamedMetaTag("property", "og:type", options.type || "website");
  if (options.image) setNamedMetaTag("property", "og:image", options.image);
  if (options.canonical) setNamedMetaTag("property", "og:url", options.canonical);

  setNamedMetaTag("name", "twitter:card", options.image ? "summary_large_image" : "summary");
  setNamedMetaTag("name", "twitter:title", options.title);
  if (options.description) setNamedMetaTag("name", "twitter:description", options.description);
  if (options.image) setNamedMetaTag("name", "twitter:image", options.image);

  let canonicalTag: HTMLLinkElement | null = null;
  if (options.canonical) {
    canonicalTag = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalTag) {
      canonicalTag = document.createElement("link");
      canonicalTag.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalTag);
    }
    canonicalTag.setAttribute("href", options.canonical);
  }

  let structuredDataTag: HTMLScriptElement | null = null;
  if (options.structuredData) {
    structuredDataTag = document.createElement("script");
    structuredDataTag.type = "application/ld+json";
    structuredDataTag.textContent = JSON.stringify(options.structuredData);
    document.head.appendChild(structuredDataTag);
  }

  return () => {
    document.title = previousTitle;
    if (structuredDataTag) structuredDataTag.remove();
  };
}
