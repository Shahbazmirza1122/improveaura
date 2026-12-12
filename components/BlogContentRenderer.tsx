import React, { useMemo, useRef, useEffect } from 'react';
import {
  BUTTON_SIZE_PADDING,
  BUTTON_ALIGN_TEXT,
  DEFAULT_BUTTON_FONT_SIZE,
  type ButtonAlign,
  type ButtonSize,
  type ButtonFontWeight,
  type ButtonFontStyle,
} from '../lib/buttonBlock';
import { spacingToCss, cornersToCss, type BoxSpacing, type BoxCorners } from '../lib/spacing';

declare global {
  interface Window {
    instgrm?: { Embeds?: { process?: () => void } };
  }
}

// Module-scope (not per-mount) so a platform's widget script is loaded at
// most once per page, no matter how many posts/re-renders embed one.
const loadedEmbedScripts = new Set<string>();

// A <script> inside HTML handed to dangerouslySetInnerHTML is inert — React
// (like plain .innerHTML) parses it into the DOM but never executes it. The
// official embed codes from Instagram and TikTok are a <blockquote> that
// only turns into an actual player once their widget script runs, so that
// script has to be re-created as a real element to execute at all.
const runEmbedScripts = (container: HTMLElement) => {
  container.querySelectorAll('.custom-embed script:not([data-embed-executed])').forEach((oldScript) => {
    const src = oldScript.getAttribute('src');

    if (src && src.includes('instagram.com/embed.js')) {
      oldScript.setAttribute('data-embed-executed', '1');
      if (window.instgrm?.Embeds?.process) {
        window.instgrm.Embeds.process();
      } else if (!loadedEmbedScripts.has(src)) {
        loadedEmbedScripts.add(src);
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = () => window.instgrm?.Embeds?.process?.();
        document.body.appendChild(s);
      }
      return;
    }

    if (src && src.includes('tiktok.com/embed.js')) {
      oldScript.setAttribute('data-embed-executed', '1');
      // TikTok's widget scans the DOM for unrendered blockquotes once, when
      // it loads — skip re-adding it if this one's already a live player.
      const bq = oldScript.closest('.custom-embed')?.querySelector('blockquote.tiktok-embed');
      if (bq?.querySelector('iframe')) return;
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      document.body.appendChild(s);
      return;
    }

    // Any other script a pasted embed code relies on (inline or external).
    const s = document.createElement('script');
    Array.from(oldScript.attributes).forEach((attr) => s.setAttribute(attr.name, attr.value));
    s.setAttribute('data-embed-executed', '1');
    s.text = oldScript.textContent || '';
    oldScript.replaceWith(s);
  });
};

// Mirrors the Elementor-style block types from the admin's RichTextEditor.
// A column is either legacy mode (one `content` HTML blob — how every
// article was saved before this existed) or block mode (`blocks` present,
// a stack of independent elements), exactly as in the editor.
type BlockType = "heading" | "text" | "image" | "video" | "button" | "product" | "faq" | "blog_posts";
interface HeadingBlock { id: string; type: "heading"; level: 1 | 2 | 3 | 4; content: string; }
interface TextBlock { id: string; type: "text"; content: string; }
interface ButtonBlock {
  id: string;
  type: "button";
  text: string;
  link: string;
  color: string;
  align?: ButtonAlign;
  size?: ButtonSize;
  fontSize?: string; // a px value, e.g. "15px"
  fontWeight?: ButtonFontWeight;
  fontStyle?: ButtonFontStyle;
}
interface EmbedBlock { id: string; type: "image" | "video" | "product" | "faq" | "blog_posts"; html: string; }
type ContentBlock = HeadingBlock | TextBlock | ButtonBlock | EmbedBlock;

interface Column {
  id: string;
  width: number;
  content: string;
  blocks?: ContentBlock[];
  backgroundColor?: string;
  borderRadius?: BoxCorners;
  borderWidth?: BoxSpacing;
  borderColor?: string;
  padding?: BoxSpacing;
  margin?: BoxSpacing;
}

interface Row {
  id: string;
  columns: Column[];
  backgroundColor?: string;
  borderRadius?: BoxCorners;
  borderWidth?: BoxSpacing;
  borderColor?: string;
  padding?: BoxSpacing;
  margin?: BoxSpacing;
  widthMode?: "contained" | "full";
  widthPercent?: number;
}

interface ContentData {
  version: number;
  rows: Row[];
}

const BlogContentRenderer: React.FC<{ content: string }> = ({ content }) => {
  const structuredContent: ContentData | null = useMemo(() => {
    try {
      if (content.trim().startsWith('{')) {
        const parsed = JSON.parse(content);
        if (parsed.version === 1 && Array.isArray(parsed.rows)) {
          return parsed;
        }
      }
    } catch (e) {
      // Not JSON or invalid
    }
    return null;
  }, [content]);

  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (containerRef.current) runEmbedScripts(containerRef.current);
  }, [content]);

  // Mirrors the structural CSS from the admin's RichTextEditor so a resized
  // image/video renders at the same size and aspect ratio for visitors.
  // (Editor-only controls like toolbars/handles are stripped before saving,
  // so none of that admin-only CSS is needed here.) Not scoped under
  // `.prose` — a block-mode column's image/video/product block renders this
  // same markup directly, with no `.prose` ancestor, so these rules need to
  // apply regardless of what's around them. The class names themselves
  // (rte-image-wrap, product-embed, video-wrapper/aspect) are distinctive
  // enough that this is still effectively scoped in practice.
  const mediaSizingStyle = (
    <style>{`
      .rte-image-wrap { position: relative; display: block; margin: 4px 0; overflow: hidden; }
      .rte-image-wrap img { width: 100%; height: auto; display: block; margin: 0; }
      .product-embed img { width: 100%; height: 100%; border-radius: 0; margin: 0; box-shadow: none; }
      .video-wrapper { position: relative; width: 100%; margin: 4px 0; overflow: hidden; }
      .video-wrapper video { width: 100%; height: auto; display: block; }
      .video-wrapper iframe { width: 100%; max-width: 100%; height: auto; display: block; border: 0; }
      .video-aspect { position: relative; width: 100%; padding-top: 56.25%; }
      .video-aspect iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: block; border: 0; }
      .video-aspect.video-aspect-square { padding-top: 100%; }
      .video-aspect.video-aspect-portrait { padding-top: 177.78%; max-width: 325px; margin-left: auto; margin-right: auto; }
      .custom-embed { width: 100%; }
      .custom-embed iframe { width: 100%; max-width: 100%; display: block; border: 0; }
      .custom-embed blockquote { max-width: 100%; margin-left: auto; margin-right: auto; }
      .custom-embed-landscape iframe { aspect-ratio: 16 / 9; height: auto; }
      .custom-embed-portrait iframe { aspect-ratio: 9 / 16; height: auto; max-width: 325px; margin-left: auto; margin-right: auto; }
      .custom-embed-square iframe { aspect-ratio: 1 / 1; height: auto; }
      .video-wrapper:has(.custom-embed) { overflow: visible; }
      .faq-block { display: flex; flex-direction: column; gap: 10px; margin: 4px 0; }
      .faq-item { border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background: #fff; }
      .faq-item summary { cursor: pointer; list-style: none; padding: 16px 20px; font-weight: 700; font-family: serif; color: #0b4d45; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .faq-item summary::-webkit-details-marker { display: none; }
      .faq-item summary::after { content: ''; width: 9px; height: 9px; border-right: 2px solid var(--faq-chevron-color, #94a3b8); border-bottom: 2px solid var(--faq-chevron-color, #94a3b8); transform: rotate(45deg); transition: transform .2s ease; flex-shrink: 0; }
      .faq-item[open] summary::after { transform: rotate(-135deg); }
      .faq-item .faq-answer { padding: 0 20px 20px; margin-top: -4px; border-top: 1px solid #f1f5f9; padding-top: 14px; color: #475569; font-size: 0.925rem; line-height: 1.6; white-space: pre-line; }
    `}</style>
  );

  const HEADING_SIZE_CLASS: Record<1 | 2 | 3 | 4, string> = {
    1: "text-3xl",
    2: "text-2xl",
    3: "text-xl",
    4: "text-lg",
  };

  // Renders one block exactly as the editor's live preview shows it, minus
  // editing chrome (no hover toolbars, no contenteditable, no drag handles).
  const renderBlock = (block: ContentBlock) => {
    switch (block.type) {
      case "heading": {
        const className = `font-serif font-bold text-spirit-900 ${HEADING_SIZE_CLASS[block.level]} mb-2`;
        const html = { __html: block.content };
        switch (block.level) {
          case 1: return <h1 key={block.id} className={className} dangerouslySetInnerHTML={html} />;
          case 3: return <h3 key={block.id} className={className} dangerouslySetInnerHTML={html} />;
          case 4: return <h4 key={block.id} className={className} dangerouslySetInnerHTML={html} />;
          default: return <h2 key={block.id} className={className} dangerouslySetInnerHTML={html} />;
        }
      }
      case "text":
        return (
          <div
            key={block.id}
            className="prose prose-lg prose-spirit max-w-none text-gray-700 leading-loose font-sans
            [&_img]:w-full [&_img]:rounded-none [&_img]:shadow-none [&_img]:my-2
            [&_.video-wrapper]:rounded-none [&_.video-wrapper]:shadow-none
            [&_video]:rounded-none"
            dangerouslySetInnerHTML={{ __html: block.content }}
          />
        );
      case "button":
        return (
          <div key={block.id} className="py-1" style={{ textAlign: BUTTON_ALIGN_TEXT[block.align || "center"] }}>
            <a
              href={block.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-block",
                padding: BUTTON_SIZE_PADDING[block.size || "md"],
                backgroundColor: block.color,
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: 8,
                fontWeight: block.fontWeight || "bold",
                fontStyle: block.fontStyle || "normal",
                fontSize: block.fontSize || DEFAULT_BUTTON_FONT_SIZE,
              }}
            >
              {block.text}
            </a>
          </div>
        );
      case "image":
      case "video":
      case "product":
      case "faq":
      case "blog_posts":
        if (!block.html) return null;
        return <div key={block.id} dangerouslySetInnerHTML={{ __html: block.html }} />;
      default:
        return null;
    }
  };

  if (!structuredContent) {
    // Legacy Render
    return (
      <>
        {mediaSizingStyle}
        <div className="prose prose-lg prose-spirit max-w-none text-gray-700 leading-loose whitespace-pre-line font-sans [&_img]:w-full [&_img]:rounded-none [&_img]:shadow-none [&_img]:my-2">
          {content}
        </div>
      </>
    );
  }

  // Structured Grid Render
  return (
    <>
      {mediaSizingStyle}
      <div className="space-y-6" ref={containerRef}>
        {structuredContent.rows.map((row) => {
          const hasBg = !!row.backgroundColor;
          const isFullWidth = row.widthMode === "full";
          const narrowPercent =
            !isFullWidth && row.widthPercent && row.widthPercent !== 100
              ? row.widthPercent
              : null;

          // The article card wraps its content in p-8 md:p-12 (see BlogPostPage.tsx
          // / ArticlePreviewModal.tsx); cancel exactly that with a negative margin
          // so "Full Width" bleeds edge-to-edge within the card, then re-add the
          // same amount as padding so the content inside stays inset.
          const rowClassName = [
            "flex flex-col md:flex-row gap-6 md:gap-8",
            isFullWidth ? "-mx-8 md:-mx-12 px-8 md:px-12" : "",
            hasBg && !isFullWidth ? "p-6 md:p-8" : "",
            hasBg && isFullWidth ? "py-8" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              key={row.id}
              className={rowClassName}
              style={{
                backgroundColor: row.backgroundColor,
                borderRadius: !isFullWidth ? cornersToCss(row.borderRadius) : undefined,
                borderWidth: row.borderWidth ? spacingToCss(row.borderWidth) : undefined,
                borderColor: row.borderWidth ? row.borderColor || "#000000" : undefined,
                borderStyle: row.borderWidth ? "solid" : undefined,
                padding: !isFullWidth ? spacingToCss(row.padding) : undefined,
                marginTop: row.margin ? `${row.margin.top ?? 0}px` : undefined,
                marginBottom: row.margin ? `${row.margin.bottom ?? 0}px` : undefined,
                width: narrowPercent ? `${narrowPercent}%` : undefined,
                marginLeft: narrowPercent ? "auto" : row.margin ? `${row.margin.left ?? 0}px` : undefined,
                marginRight: narrowPercent ? "auto" : row.margin ? `${row.margin.right ?? 0}px` : undefined,
              }}
            >
              {row.columns.map((col) => (
                <div
                  key={col.id}
                  className="flex-1"
                  style={{
                    flexBasis: `${col.width}%`,
                    backgroundColor: col.backgroundColor,
                    borderRadius: cornersToCss(col.borderRadius),
                    borderWidth: col.borderWidth ? spacingToCss(col.borderWidth) : undefined,
                    borderColor: col.borderWidth ? col.borderColor || "#000000" : undefined,
                    borderStyle: col.borderWidth ? "solid" : undefined,
                    padding: col.padding ? spacingToCss(col.padding) : col.backgroundColor ? "16px" : undefined,
                    margin: spacingToCss(col.margin),
                  }}
                >
                  {col.blocks !== undefined ? (
                    <div className="flex flex-col gap-4">
                      {col.blocks.map((block) => renderBlock(block))}
                    </div>
                  ) : (
                    <div
                      className="prose prose-lg prose-spirit max-w-none text-gray-700 leading-loose font-sans
                      [&_img]:w-full [&_img]:rounded-none [&_img]:shadow-none [&_img]:my-2
                      [&_.video-wrapper]:rounded-none [&_.video-wrapper]:shadow-none
                      [&_video]:rounded-none"
                      dangerouslySetInnerHTML={{ __html: col.content }}
                    />
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
};

export default BlogContentRenderer;