/**
 * Strips HTML tags down to plain text, for contexts that need a short preview
 * or plain-text match (product cards, search, <meta> tags) from a field that
 * may contain rich HTML (e.g. a description edited with SimpleRichTextEditor).
 * Safe to call on already-plain text too — it's a no-op in that case.
 */
export function stripHtml(html: string | undefined | null): string {
  if (!html) return "";
  if (typeof document !== "undefined") {
    const div = document.createElement("div");
    div.innerHTML = html;
    return (div.textContent || "").trim();
  }
  return html.replace(/<[^>]*>/g, "").trim();
}
