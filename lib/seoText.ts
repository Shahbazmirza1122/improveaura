// Shared helpers for turning a blog/product RichTextEditor `content` blob
// (either the legacy raw string, or the structured `{version:1, rows:[...]}`
// JSON used by the Elementor-style editor) into plain text, so SEO tooling
// (word counts, keyword-in-content checks) doesn't need to know that format.

interface AnyBlock {
  content?: string;
  html?: string;
  text?: string;
  [key: string]: any;
}

export function extractPlainText(content: string): string {
  if (!content) return "";

  let raw = content;
  try {
    const trimmed = content.trim();
    if (trimmed.startsWith("{")) {
      const parsed = JSON.parse(trimmed);
      if (parsed && Array.isArray(parsed.rows)) {
        const parts: string[] = [];
        for (const row of parsed.rows) {
          for (const col of row.columns || []) {
            if (Array.isArray(col.blocks)) {
              for (const block of col.blocks as AnyBlock[]) {
                if (typeof block.content === "string") parts.push(block.content);
                if (typeof block.html === "string") parts.push(block.html);
              }
            } else if (typeof col.content === "string") {
              parts.push(col.content);
            }
          }
        }
        raw = parts.join(" ");
      }
    }
  } catch {
    // Not JSON (or malformed) — fall back to treating it as raw HTML/text.
  }

  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string): number {
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}
