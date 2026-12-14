import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Image as ImageIcon,
  Video,
  Trash2,
  Layout,
  Palette,
  Type as TypeIcon,
  Highlighter,
  X,
  CloudUpload,
  Link as LinkIcon,
  Monitor,
  Check,
  ShoppingBag,
  Newspaper,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  MousePointerClick,
  Pencil,
  ZoomIn,
  Eye,
  PaintBucket,
  Ban,
  StretchHorizontal,
  AlertTriangle,
  Strikethrough,
  Subscript,
  Superscript,
  AlignJustify,
  ListOrdered,
  List,
  Indent,
  Outdent,
  Eraser,
  Undo2,
  Redo2,
  Printer,
  Code2,
  Maximize2,
  Minimize2,
  Link2,
  ChevronDown,
  AlignVerticalSpaceAround,
  Youtube,
  Facebook,
  Instagram,
  Music2,
  Clapperboard,
  FileVideo,
  AlertCircle,
  GripVertical,
  Plus,
  Heading1,
  RectangleHorizontal,
  RectangleVertical,
  Square,
  HelpCircle,
  Settings,
} from "lucide-react";
import Cropper, { type Area } from "react-easy-crop";
import { supabase } from "../lib/supabase";
import { getCoverImageStyle, type CoverCrop } from "../lib/coverImageCrop";
import { getProductUrl, getBlogPostUrl } from "../lib/slug";
import { stripHtml } from "../lib/html";
import {
  BUTTON_SIZE_PADDING,
  BUTTON_ALIGN_TEXT,
  BUTTON_FONT_SIZE_OPTIONS,
  DEFAULT_BUTTON_FONT_SIZE,
  type ButtonAlign,
  type ButtonSize,
  type ButtonFontWeight,
  type ButtonFontStyle,
} from "../lib/buttonBlock";
import { spacingToCss, cornersToCss, type BoxSpacing, type BoxCorners, type SpacingUnit } from "../lib/spacing";
import { formatPrice } from "../lib/pricing";
import { getStoredFaqs } from "../data/faqsData";
import BlogContentRenderer from "./BlogContentRenderer";

// Elementor-style block system for a column's content. A column is either:
//  - legacy mode: one big `content` HTML blob (how every column worked
//    before this existed, and still how any already-saved article's columns
//    work — `blocks` is simply absent for them, so nothing about rendering
//    or editing old content changes).
//  - block mode: `blocks` is present (possibly empty) and the column
//    renders as a stack of independent, reorderable elements instead — a
//    heading, then an image below it, then a button, etc., each addable,
//    removable, and drag-reorderable on its own.
//
// "heading"/"text" are real contenteditable regions and reuse the exact
// same editing engine (execCmd, the main + floating toolbars, selection
// handling) as a legacy column — they just target a block's `content`
// instead of a column's. "image"/"video"/"product" are raw embed HTML
// (`html`) reusing the existing image-wrap/video-wrap/product-embed
// resize+remove+change-url machinery verbatim, by hosting them in a div
// with the same `editable-<id>` id convention those systems already key off
// of. "button" is the only fully structured block (no HTML parsing needed
// to edit it).
type BlockType = "heading" | "text" | "image" | "video" | "button" | "product" | "faq" | "blog_posts";

interface HeadingBlock {
  id: string;
  type: "heading";
  level: 1 | 2 | 3 | 4;
  content: string;
}
interface TextBlock {
  id: string;
  type: "text";
  content: string;
}
interface ButtonBlock {
  id: string;
  type: "button";
  text: string;
  link: string;
  color: string;
  align?: ButtonAlign; // defaults to "center"
  size?: ButtonSize; // button padding; defaults to "md"
  fontSize?: string; // a px value, e.g. "15px"; defaults to DEFAULT_BUTTON_FONT_SIZE
  fontWeight?: ButtonFontWeight; // defaults to "bold"
  fontStyle?: ButtonFontStyle; // defaults to "normal"
}
interface EmbedBlock {
  id: string;
  type: "image" | "video" | "product" | "faq" | "blog_posts";
  html: string;
}
type ContentBlock = HeadingBlock | TextBlock | ButtonBlock | EmbedBlock;

interface Column {
  id: string;
  width: number; // Percentage
  content: string; // HTML — legacy mode only; ignored once `blocks` is set
  blocks?: ContentBlock[]; // present (even if empty) => block mode
  backgroundColor?: string;
  borderRadius?: BoxCorners;
  borderWidth?: BoxSpacing; // px, per side
  borderColor?: string;
  padding?: BoxSpacing;
  margin?: BoxSpacing;
}

interface Row {
  id: string;
  columns: Column[];
  backgroundColor?: string;
  borderRadius?: BoxCorners;
  borderWidth?: BoxSpacing; // px, per side
  borderColor?: string;
  padding?: BoxSpacing; // overrides the default section padding (contained width only) when set
  margin?: BoxSpacing; // top/bottom always apply; left/right only when not auto-centered by a narrow section width
  widthMode?: "contained" | "full"; // "full" bleeds edge-to-edge on the article page
  widthPercent?: number; // used when widthMode is "contained"; 100 = normal content width
}

interface RichTextEditorProps {
  initialValue: string;
  onChange: (value: string) => void;
  // When true, a brand-new (no initialValue) editor starts with zero rows
  // instead of auto-seeding one empty column, so the user picks their own
  // first layout via the "Add Layout" prompt.
  startEmpty?: boolean;
  // Canvas min-height in px. Defaults to 500 (a full writing canvas, right
  // for long-form blog content). Callers editing something inherently short
  // (e.g. a marketing email) can pass a smaller value so the editor doesn't
  // leave a large empty gap below the content.
  minHeight?: number;
}

type VideoPlatform = "youtube" | "vimeo" | "tiktok" | "instagram" | "facebook" | "direct" | "embed";

// How the embedded player's box is shaped. Picked explicitly by the admin
// at insert time (with a sensible per-platform default) instead of being
// locked to one fixed shape per platform — a platform's own default was
// often wrong for the actual clip (e.g. every Instagram link used to be
// forced into a square box even though most Instagram video links today are
// vertical Reels, which came out letterboxed/cropped).
type VideoOrientation = "landscape" | "portrait" | "square";
const VIDEO_ASPECT_CLASS: Record<VideoOrientation, string> = {
  landscape: "video-aspect",
  portrait: "video-aspect video-aspect-portrait",
  square: "video-aspect video-aspect-square",
};
// A pasted embed code's own iframe carries whatever width/height attributes
// the platform generated — but squeezing an iframe to width:100% and relying
// on height:auto to scale it proportionally from those attributes does NOT
// work (browsers don't treat an iframe's width/height attributes as
// intrinsic size for that purpose the way they do for an <img>): the iframe
// just collapses to a ~150px fallback height, cropping a portrait video down
// to a sliver of its top. The fix is the same explicit-orientation box used
// above, via the `aspect-ratio` CSS property instead of the padding-top
// trick (so it still works however deep the iframe ends up nested — e.g.
// inside a TikTok/Instagram <blockquote> that only gets its iframe after
// their widget script runs).
const CUSTOM_EMBED_ORIENTATION_CLASS: Record<VideoOrientation, string> = {
  landscape: "custom-embed-landscape",
  portrait: "custom-embed-portrait",
  square: "custom-embed-square",
};

// Fixed design size an embedded product card is built at. Resizing scales
// this whole box uniformly via CSS transform (see startProductScaleResize)
// instead of reflowing it, so width and height always change together.
const PRODUCT_CARD_BASE_W = 300;
const PRODUCT_CARD_BASE_H = 480;

// Every freshly-added content image defaults to this box shape (width /
// height), regardless of its own natural dimensions or which column it lands
// in — so images dropped into side-by-side columns line up instead of each
// taking on a different height from its own aspect ratio. The admin can still
// pick a different preset (Square/Landscape/Portrait/Original) in the adjust
// popup, or resize a box bigger afterward — this is only the shared default.
const DEFAULT_IMAGE_ASPECT = 4 / 3;

const VIDEO_PLATFORMS: {
  id: VideoPlatform;
  label: string;
  icon: React.ElementType;
  placeholder: string;
  accent: string; // active-state classes
  defaultOrientation?: VideoOrientation; // omitted => no orientation picker for this platform
}[] = [
  {
    id: "youtube",
    label: "YouTube",
    icon: Youtube,
    placeholder: "https://www.youtube.com/watch?v=...",
    accent: "bg-red-600 border-red-600 text-white",
    defaultOrientation: "landscape",
  },
  {
    id: "vimeo",
    label: "Vimeo",
    icon: Clapperboard,
    placeholder: "https://vimeo.com/123456789",
    accent: "bg-sky-600 border-sky-600 text-white",
    defaultOrientation: "landscape",
  },
  {
    id: "tiktok",
    label: "TikTok",
    icon: Music2,
    placeholder: "https://www.tiktok.com/@user/video/1234567890123456789",
    accent: "bg-gray-900 border-gray-900 text-white",
    defaultOrientation: "portrait",
  },
  {
    id: "instagram",
    label: "Instagram",
    icon: Instagram,
    placeholder: "https://www.instagram.com/reel/...",
    accent: "bg-pink-600 border-pink-600 text-white",
    defaultOrientation: "portrait",
  },
  {
    id: "facebook",
    label: "Facebook",
    icon: Facebook,
    placeholder:
      "https://www.facebook.com/PageName/videos/1234567890/ — copy this from the browser's address bar while watching the video, not from Share → Copy Link",
    accent: "bg-blue-600 border-blue-600 text-white",
    defaultOrientation: "landscape",
  },
  {
    id: "direct",
    label: "Direct Link",
    icon: FileVideo,
    placeholder: "https://example.com/video.mp4",
    accent: "bg-spirit-600 border-spirit-600 text-white",
  },
  {
    id: "embed",
    label: "Embed Code",
    icon: Code2,
    placeholder:
      '<iframe src="..."></iframe> — paste the "Embed" code from the platform (works for Facebook, X/Twitter, LinkedIn, Spotify, and anything else that offers one)',
    accent: "bg-slate-700 border-slate-700 text-white",
    defaultOrientation: "landscape",
  },
];

const ORIENTATION_OPTIONS: { id: VideoOrientation; label: string; icon: React.ElementType }[] = [
  { id: "landscape", label: "Landscape (16:9)", icon: RectangleHorizontal },
  { id: "portrait", label: "Portrait / Short (9:16)", icon: RectangleVertical },
  { id: "square", label: "Square (1:1)", icon: Square },
];

// A platform the URL-shape validators above can't recognize but that still
// offers its own "Embed" / "Copy embed code" button (Facebook posts, X/Twitter,
// LinkedIn, Spotify, Twitch...). Accepting arbitrary HTML straight from the
// platform sidesteps guessing at an iframe URL ourselves — which is exactly
// what breaks for Facebook, since only Facebook's own embed dialog reliably
// produces a player its video plugin won't reject as "unavailable".
const isLikelyEmbedMarkup = (value: string): boolean =>
  /<iframe[\s>]|<blockquote[\s>]|<div[^>]*class=["'][^"']*\b(fb-video|fb-post)\b/i.test(value);

// Helper component for the width input to handle focus/blur logic correctly
const ColumnWidthInput: React.FC<{
  width: number;
  onUpdate: (val: number) => void;
}> = ({ width, onUpdate }) => {
  // `width` itself can be a repeating decimal (e.g. 33.333...% for an even
  // 3-way split — see addRow) so every column is pixel-exact equal; only the
  // *displayed* number is rounded for readability, not the value columns
  // actually render at.
  const [val, setVal] = useState<string | number>(Math.round(width));
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync with external changes (e.g. neighbor balancing) only when not focused
  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setVal(Math.round(width));
    }
  }, [width]);

  const commit = () => {
    let num = parseInt(val.toString());
    if (isNaN(num)) {
      // Revert to prop if invalid
      setVal(width);
      return;
    }
    // Clamp locally before sending
    if (num < 5) num = 5;
    if (num > 95) num = 95;

    onUpdate(num);
    setVal(num);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault(); // Prevent form submission
      e.currentTarget.blur(); // Triggers onBlur -> commit
    }
  };

  return (
    <input
      ref={inputRef}
      type="number"
      value={val}
      min="5"
      max="95"
      onChange={(e) => setVal(e.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      className="w-12 text-center border border-gray-200 rounded bg-gray-50 focus:border-spirit-500 outline-none text-xs py-1"
    />
  );
};

// Fires `fn` on mousedown AND touchstart, both with preventDefault. Most
// mobile browsers synthesize a compatibility mousedown/click a moment after a
// real tap, but not reliably in every embedded WebView/PWA context — so
// toolbar toggles (opening a flyout, a dropdown, a color picker) listen for
// both event types directly instead of depending on that synthesis.
const pressHandlers = (fn: () => void) => ({
  onMouseDown: (e: React.SyntheticEvent) => {
    e.preventDefault();
    fn();
  },
  onTouchStart: (e: React.SyntheticEvent) => {
    e.preventDefault();
    fn();
  },
});

// A dropdown built from plain buttons instead of a native <select>. A native
// select/color-input steals browser focus the instant it's opened, which
// clears whatever text was selected in the editor before the command can
// apply to it (that was the root cause of formatting "deselecting" and
// several toolbar commands silently doing nothing). Every clickable element
// here uses onMouseDown+preventDefault, which stops the browser's default
// focus-shift so the editor's selection is never disturbed.
const ToolbarDropdown: React.FC<{
  label: React.ReactNode;
  options: { label: string; value: string; style?: React.CSSProperties }[];
  onSelect: (value: string) => void;
  widthClass?: string;
  title?: string;
}> = ({ label, options, onSelect, widthClass = "w-40", title }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocPress = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocPress);
    document.addEventListener("touchstart", onDocPress);
    return () => {
      document.removeEventListener("mousedown", onDocPress);
      document.removeEventListener("touchstart", onDocPress);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title={title}
        {...pressHandlers(() => setOpen((v) => !v))}
        className="flex items-center gap-1 px-2 py-1.5 text-sm hover:bg-gray-100 rounded text-gray-700 whitespace-nowrap"
      >
        {label}
      </button>
      {open && (
        <div
          className={`absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-30 py-1 ${widthClass} max-h-64 overflow-y-auto`}
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              style={opt.style}
              {...pressHandlers(() => {
                onSelect(opt.value);
                setOpen(false);
              })}
              className="block w-full text-left px-3 py-1.5 text-sm hover:bg-spirit-50 text-gray-700"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Same focus-preserving idea as ToolbarDropdown, for color pickers. A preset
// swatch grid covers the common case without ever touching a native
// <input type="color"> (and the focus-stealing that comes with it); "Custom"
// is an escape hatch for anything else.
const ToolbarColorPicker: React.FC<{
  icon: React.ReactNode;
  title: string;
  onSelect: (color: string) => void;
}> = ({ icon, title, onSelect }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const colors = [
    "#000000", "#374151", "#ef4444", "#f97316", "#f59e0b",
    "#eab308", "#84cc16", "#22c55e", "#14b8a6", "#06b6d4",
    "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899", "#ffffff",
  ];

  useEffect(() => {
    if (!open) return;
    const onDocPress = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocPress);
    document.addEventListener("touchstart", onDocPress);
    return () => {
      document.removeEventListener("mousedown", onDocPress);
      document.removeEventListener("touchstart", onDocPress);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title={title}
        {...pressHandlers(() => setOpen((v) => !v))}
        className="p-2 hover:bg-gray-100 text-gray-700 rounded"
      >
        {icon}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-30 p-2 w-40">
          <div className="grid grid-cols-5 gap-1">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                title={c}
                {...pressHandlers(() => {
                  onSelect(c);
                  setOpen(false);
                })}
                className="w-6 h-6 rounded border border-gray-300"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <label className="mt-2 flex items-center justify-center gap-1.5 text-[10px] text-gray-500 cursor-pointer border-t border-gray-100 pt-2">
            Custom
            <input
              type="color"
              onMouseDown={(e) => e.stopPropagation()}
              onChange={(e) => {
                onSelect(e.target.value);
                setOpen(false);
              }}
              className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
            />
          </label>
        </div>
      )}
    </div>
  );
};

// One labeled px input, used four times inside SpacingControl's "unlinked" grid.
const SpacingSideInput: React.FC<{ label: string; value: number; onChange: (n: number) => void; max?: number }> = ({
  label,
  value,
  onChange,
  max = 200,
}) => (
  <label className="flex flex-col items-center gap-0.5">
    <span className="text-[9px] font-bold text-gray-400">{label}</span>
    <input
      type="number"
      min={0}
      max={max}
      value={value}
      onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      onMouseDown={(e) => e.stopPropagation()}
      className="w-11 text-center border border-gray-200 rounded px-1 py-1 text-xs outline-none focus:ring-2 focus:ring-spirit-500"
    />
  </label>
);

// px/% switch shared by every spacing control (padding, margin, corner radius) that legally
// accepts a percentage in CSS. Border-WIDTH deliberately never gets this — see lib/spacing.ts.
const UnitToggle: React.FC<{ unit: SpacingUnit; onChange: (u: SpacingUnit) => void }> = ({ unit, onChange }) => (
  <div className="flex rounded-md border border-gray-200 overflow-hidden shrink-0">
    {(["px", "%"] as const).map((u) => (
      <button
        key={u}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onChange(u)}
        className={`px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
          unit === u ? "bg-spirit-600 text-white" : "text-gray-400 hover:text-spirit-600"
        }`}
      >
        {u}
      </button>
    ))}
  </div>
);

// Padding/margin control: a small trigger button that opens a popover offering either one
// "linked" input (sets all four sides at once) or, after clicking the chain icon, four
// independent Top/Right/Bottom/Left inputs — so a user can set uniform spacing in one click
// or dial in just one side without the main toolbar needing four permanent inputs.
const SpacingControl: React.FC<{
  label: string;
  shortLabel: string;
  value?: BoxSpacing;
  onChange: (value: BoxSpacing) => void;
}> = ({ label, shortLabel, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [linked, setLinked] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocPress = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocPress);
    document.addEventListener("touchstart", onDocPress);
    return () => {
      document.removeEventListener("mousedown", onDocPress);
      document.removeEventListener("touchstart", onDocPress);
    };
  }, [open]);

  const unit = value?.unit ?? "px";
  const top = value?.top ?? 0;
  const right = value?.right ?? 0;
  const bottom = value?.bottom ?? 0;
  const left = value?.left ?? 0;
  const allEqual = top === right && right === bottom && bottom === left;
  const maxVal = unit === "%" ? 100 : 200;

  const setAll = (n: number) => onChange({ top: n, right: n, bottom: n, left: n, unit });
  const setSide = (side: keyof BoxSpacing, n: number) => onChange({ top, right, bottom, left, unit, [side]: n });
  const setUnit = (u: SpacingUnit) => onChange({ top, right, bottom, left, unit: u });

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
          value ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
        }`}
        title={label}
      >
        {shortLabel}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-3 z-30 w-52">
          <div className="flex items-center justify-between mb-2.5 gap-2">
            <span className="text-xs font-bold text-gray-700">{label}</span>
            <div className="flex items-center gap-1.5">
              <UnitToggle unit={unit} onChange={setUnit} />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setLinked((v) => !v)}
                className={`p-1 rounded transition-colors ${linked ? "text-spirit-600 bg-spirit-50" : "text-gray-400 hover:text-spirit-600"}`}
                title={linked ? "All sides linked — click to set each side independently" : "Each side independent — click to link them"}
              >
                <Link2 size={13} />
              </button>
            </div>
          </div>
          {linked ? (
            <input
              type="number"
              min={0}
              max={maxVal}
              value={allEqual ? top : ""}
              placeholder={allEqual ? "0" : "Mixed"}
              onChange={(e) => setAll(Math.max(0, Number(e.target.value) || 0))}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-spirit-500"
            />
          ) : (
            <div className="grid grid-cols-3 gap-1.5 place-items-center">
              <div />
              <SpacingSideInput label="Top" value={top} onChange={(n) => setSide("top", n)} max={maxVal} />
              <div />
              <SpacingSideInput label="Left" value={left} onChange={(n) => setSide("left", n)} max={maxVal} />
              <div className="text-[9px] text-gray-300 self-center">+</div>
              <SpacingSideInput label="Right" value={right} onChange={(n) => setSide("right", n)} max={maxVal} />
              <div />
              <SpacingSideInput label="Bottom" value={bottom} onChange={(n) => setSide("bottom", n)} max={maxVal} />
              <div />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Border + Border Radius in one popup: border color, border width (linked or per-side,
// same linked/unlinked pattern as SpacingControl), and corner roundness (linked or per-corner).
// Replaces the old lone "corner roundness" slider that used to sit next to the background
// color swatch — border width/color had no home before this.
const BorderControl: React.FC<{
  borderWidth?: BoxSpacing;
  onBorderWidthChange: (v: BoxSpacing) => void;
  borderColor?: string;
  onBorderColorChange: (v: string) => void;
  borderRadius?: BoxCorners;
  onBorderRadiusChange: (v: BoxCorners) => void;
}> = ({ borderWidth, onBorderWidthChange, borderColor, onBorderColorChange, borderRadius, onBorderRadiusChange }) => {
  const [open, setOpen] = useState(false);
  const [widthLinked, setWidthLinked] = useState(true);
  const [radiusLinked, setRadiusLinked] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocPress = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocPress);
    document.addEventListener("touchstart", onDocPress);
    return () => {
      document.removeEventListener("mousedown", onDocPress);
      document.removeEventListener("touchstart", onDocPress);
    };
  }, [open]);

  const wTop = borderWidth?.top ?? 0;
  const wRight = borderWidth?.right ?? 0;
  const wBottom = borderWidth?.bottom ?? 0;
  const wLeft = borderWidth?.left ?? 0;
  const widthAllEqual = wTop === wRight && wRight === wBottom && wBottom === wLeft;
  const setAllWidth = (n: number) => onBorderWidthChange({ top: n, right: n, bottom: n, left: n });
  const setWidthSide = (side: keyof BoxSpacing, n: number) =>
    onBorderWidthChange({ top: wTop, right: wRight, bottom: wBottom, left: wLeft, [side]: n });

  const radiusUnit = borderRadius?.unit ?? "px";
  const rTL = borderRadius?.topLeft ?? 12;
  const rTR = borderRadius?.topRight ?? 12;
  const rBR = borderRadius?.bottomRight ?? 12;
  const rBL = borderRadius?.bottomLeft ?? 12;
  const radiusAllEqual = rTL === rTR && rTR === rBR && rBR === rBL;
  const setAllRadius = (n: number) =>
    onBorderRadiusChange({ topLeft: n, topRight: n, bottomRight: n, bottomLeft: n, unit: radiusUnit });
  const setRadiusCorner = (corner: keyof BoxCorners, n: number) =>
    onBorderRadiusChange({ topLeft: rTL, topRight: rTR, bottomRight: rBR, bottomLeft: rBL, unit: radiusUnit, [corner]: n });
  const setRadiusUnit = (u: SpacingUnit) =>
    onBorderRadiusChange({ topLeft: rTL, topRight: rTR, bottomRight: rBR, bottomLeft: rBL, unit: u });

  const hasBorder = !!borderWidth;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
          hasBorder ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
        }`}
        title="Border & corner radius"
      >
        BRD
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-3 z-30 w-56">
          {/* Border */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-700">Border (px)</span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setWidthLinked((v) => !v)}
              className={`p-1 rounded transition-colors ${widthLinked ? "text-spirit-600 bg-spirit-50" : "text-gray-400 hover:text-spirit-600"}`}
              title={widthLinked ? "All sides linked — click to set each side independently" : "Each side independent — click to link them"}
            >
              <Link2 size={13} />
            </button>
          </div>
          <div className="flex items-center gap-2 mb-1">
            <label className="relative w-7 h-7 rounded border border-gray-200 shrink-0 cursor-pointer" title="Border color">
              <span className="absolute inset-0.5 rounded-sm" style={{ backgroundColor: borderColor || "#000000" }} />
              <input
                type="color"
                value={borderColor || "#000000"}
                onChange={(e) => onBorderColorChange(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
            {widthLinked ? (
              <input
                type="number"
                min={0}
                max={40}
                value={widthAllEqual ? wTop : ""}
                placeholder={widthAllEqual ? "0" : "Mixed"}
                onChange={(e) => setAllWidth(Math.max(0, Number(e.target.value) || 0))}
                onMouseDown={(e) => e.stopPropagation()}
                className="flex-1 text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-spirit-500"
              />
            ) : null}
          </div>
          {!widthLinked && (
            <div className="grid grid-cols-3 gap-1.5 place-items-center mb-1">
              <div />
              <SpacingSideInput label="Top" value={wTop} onChange={(n) => setWidthSide("top", n)} />
              <div />
              <SpacingSideInput label="Left" value={wLeft} onChange={(n) => setWidthSide("left", n)} />
              <div className="text-[9px] text-gray-300 self-center">+</div>
              <SpacingSideInput label="Right" value={wRight} onChange={(n) => setWidthSide("right", n)} />
              <div />
              <SpacingSideInput label="Bottom" value={wBottom} onChange={(n) => setWidthSide("bottom", n)} />
              <div />
            </div>
          )}

          <div className="h-px bg-gray-100 my-3" />

          {/* Corner radius */}
          <div className="flex items-center justify-between mb-2 gap-2">
            <span className="text-xs font-bold text-gray-700">Corner Radius</span>
            <div className="flex items-center gap-1.5">
              <UnitToggle unit={radiusUnit} onChange={setRadiusUnit} />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setRadiusLinked((v) => !v)}
                className={`p-1 rounded transition-colors ${radiusLinked ? "text-spirit-600 bg-spirit-50" : "text-gray-400 hover:text-spirit-600"}`}
                title={radiusLinked ? "All corners linked — click to set each corner independently" : "Each corner independent — click to link them"}
              >
                <Link2 size={13} />
              </button>
            </div>
          </div>
          {radiusLinked ? (
            <input
              type="number"
              min={0}
              max={100}
              value={radiusAllEqual ? rTL : ""}
              placeholder={radiusAllEqual ? "12" : "Mixed"}
              onChange={(e) => setAllRadius(Math.max(0, Number(e.target.value) || 0))}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-spirit-500"
            />
          ) : (
            <div className="grid grid-cols-3 gap-1.5 place-items-center">
              <SpacingSideInput label="↖ TL" value={rTL} onChange={(n) => setRadiusCorner("topLeft", n)} max={100} />
              <div />
              <SpacingSideInput label="↗ TR" value={rTR} onChange={(n) => setRadiusCorner("topRight", n)} max={100} />
              <div />
              <div className="text-[9px] text-gray-300 self-center">+</div>
              <div />
              <SpacingSideInput label="↙ BL" value={rBL} onChange={(n) => setRadiusCorner("bottomLeft", n)} max={100} />
              <div />
              <SpacingSideInput label="↘ BR" value={rBR} onChange={(n) => setRadiusCorner("bottomRight", n)} max={100} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// A gear icon that opens a dark settings flyout — the one shared component behind every
// "layout settings" gear in this editor (the row/layout's and each column's). Drop it next
// to any row/column/block and wire up whichever props apply; anything left undefined simply
// doesn't render its row in the flyout, so the same component fits a row (move up/down,
// section width) and a column (move left/right, width %) without two near-duplicate blocks
// of JSX to keep in sync.
interface LayoutSettingsGearProps {
  id: string; // unique per instance — backs both the open/close state and the click-outside scope
  position?: "left" | "right"; // which corner of the parent box the gear sits in
  size?: "sm" | "md";
  onMoveBack?: () => void;
  onMoveForward?: () => void;
  moveBackDisabled?: boolean;
  moveForwardDisabled?: boolean;
  moveBackTitle?: string;
  moveForwardTitle?: string;
  moveBackIcon?: React.ReactNode;
  moveForwardIcon?: React.ReactNode;
  onPreview?: () => void;
  backgroundColor?: string;
  onBackgroundColorChange?: (color: string | undefined) => void;
  borderRadius?: BoxCorners;
  onBorderRadiusChange?: (radius: BoxCorners) => void;
  borderWidth?: BoxSpacing;
  onBorderWidthChange?: (borderWidth: BoxSpacing) => void;
  borderColor?: string;
  onBorderColorChange?: (borderColor: string) => void;
  padding?: BoxSpacing;
  onPaddingChange?: (padding: BoxSpacing) => void;
  margin?: BoxSpacing;
  onMarginChange?: (margin: BoxSpacing) => void;
  /** Caller-supplied width control, since a row's (a mode+percent dropdown) and a column's
   *  (a plain percentage number) are different enough in kind that forcing one shape on both
   *  would make one of them awkward — this keeps the gear itself width-concept-agnostic. */
  widthControl?: React.ReactNode;
  /** Anything else specific to just one caller (e.g. a column's legacy-text formatting toggle). */
  extraActions?: React.ReactNode;
  onDelete?: () => void;
  deleteTitle?: string;
}

const LayoutSettingsGear: React.FC<LayoutSettingsGearProps> = ({
  id,
  position = "right",
  size = "md",
  onMoveBack,
  onMoveForward,
  moveBackDisabled,
  moveForwardDisabled,
  moveBackTitle = "Move back",
  moveForwardTitle = "Move forward",
  moveBackIcon = <ArrowUp size={15} />,
  moveForwardIcon = <ArrowDown size={15} />,
  onPreview,
  backgroundColor,
  onBackgroundColorChange,
  borderRadius,
  onBorderRadiusChange,
  borderWidth,
  onBorderWidthChange,
  borderColor,
  onBorderColorChange,
  padding,
  onPaddingChange,
  margin,
  onMarginChange,
  widthControl,
  extraActions,
  onDelete,
  deleteTitle = "Delete",
}) => {
  const [open, setOpen] = useState(false);
  const attr = `data-layout-gear-${id}`;
  const gearBtnRef = useRef<HTMLButtonElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  // Screen-space (not parent-relative) coords for the flyout, recomputed from the gear
  // button's actual on-screen position. The flyout used to be `position: absolute` inside
  // the row/column, which meant it (a) got clipped sideways by the editor canvas's
  // `overflow-y-auto` — an ancestor with overflow-y set other than visible also clips the
  // x-axis — whenever it ran past a narrow column's or the viewport's edge, and (b) always
  // opened downward, straight over whatever content (the next column, the row below) sat
  // under the gear. Switching it to `position: fixed` with these measured coords escapes
  // that clipping ancestor entirely (fixed's containing block is the viewport, not the
  // nearest overflow:hidden/auto parent) and lets it flip above/below and clamp left/right
  // so it always lands fully on screen.
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left: number; wrap: boolean } | null>(null);

  const computePosition = () => {
    const gearEl = gearBtnRef.current;
    const flyoutEl = flyoutRef.current;
    if (!gearEl || !flyoutEl) return;
    const margin = 8;
    const gearRect = gearEl.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const flyoutWidth = flyoutEl.offsetWidth;
    const flyoutHeight = flyoutEl.offsetHeight;

    // `position` says which side the flyout should grow toward by default (right-anchored
    // columns grow left, left-anchored ones grow right), but a column sitting near the edge
    // of the screen may not actually have room in that direction — forcing it anyway just
    // wraps the toolbar onto a second row (double height) instead of actually fitting.
    // Flip to whichever side has room for a single row; only fall back to wrapping if
    // neither side does.
    const fitsRight = viewportW - gearRect.left - margin >= flyoutWidth;
    const fitsLeft = gearRect.right - margin >= flyoutWidth;
    let leftAligned = position === "left";
    if (leftAligned && !fitsRight && fitsLeft) leftAligned = false;
    if (!leftAligned && !fitsLeft && fitsRight) leftAligned = true;
    const wrap = leftAligned ? !fitsRight : !fitsLeft;

    let left = leftAligned ? gearRect.left : gearRect.right - flyoutWidth;
    left = Math.min(Math.max(left, margin), Math.max(margin, viewportW - flyoutWidth - margin));

    // Prefer opening upward (above the gear); only drop below it if there's
    // genuinely not enough room above the viewport's top edge.
    const openAbove = gearRect.top - flyoutHeight - margin >= 0;
    setCoords(
      openAbove
        ? { left, bottom: window.innerHeight - gearRect.top + margin, wrap }
        : { left, top: gearRect.bottom + margin, wrap },
    );
  };

  useLayoutEffect(() => {
    computePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onReposition = () => computePosition();
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDocPress = (e: Event) => {
      if (!(e.target as HTMLElement).closest(`[${attr}]`)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocPress);
    document.addEventListener("touchstart", onDocPress);
    return () => {
      document.removeEventListener("mousedown", onDocPress);
      document.removeEventListener("touchstart", onDocPress);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const gearSize = size === "sm" ? "w-6 h-6" : "w-7 h-7";
  const iconSize = size === "sm" ? 12 : 14;
  const corner = position === "right" ? "right-2" : "left-1";

  return (
    <div className={`absolute -top-3 ${corner} z-30 group/gear`} {...{ [attr]: true }}>
      <button
        ref={gearBtnRef}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={computePosition}
        onClick={() => setOpen((v) => !v)}
        className={`${gearSize} rounded-full bg-spirit-900 hover:bg-accent-600 text-white flex items-center justify-center shadow-lg border-2 border-white transition-colors`}
        title="Settings"
      >
        <Settings size={iconSize} />
      </button>
      <div
        ref={flyoutRef}
        style={{
          top: coords?.top,
          bottom: coords?.bottom,
          left: coords?.left,
          visibility: coords ? "visible" : "hidden",
        }}
        className={`fixed flex items-center gap-1 bg-spirit-900 border border-spirit-700 rounded-xl shadow-lg px-1.5 py-1 z-[200] transition-opacity group-hover/gear:opacity-100 group-hover/gear:pointer-events-auto ${
          coords?.wrap ? "flex-wrap max-w-[92vw]" : "flex-nowrap"
        } ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        {(onMoveBack || onMoveForward) && (
          <>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onMoveBack}
              disabled={moveBackDisabled}
              className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-colors"
              title={moveBackTitle}
            >
              {moveBackIcon}
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onMoveForward}
              disabled={moveForwardDisabled}
              className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-colors"
              title={moveForwardTitle}
            >
              {moveForwardIcon}
            </button>
            <div className="w-px h-4 bg-white/20 mx-0.5"></div>
          </>
        )}

        {onPreview && (
          <>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onPreview}
              className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              title="Preview"
            >
              <Eye size={15} />
            </button>
            <div className="w-px h-4 bg-white/20 mx-0.5"></div>
          </>
        )}

        {onBackgroundColorChange && (
          <>
            <label
              className="relative p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer flex items-center"
              title="Background color"
            >
              <PaintBucket size={15} />
              <input
                type="color"
                value={backgroundColor || "#ffffff"}
                onChange={(e) => onBackgroundColorChange(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
            {backgroundColor && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onBackgroundColorChange(undefined)}
                className="p-1.5 rounded-lg text-white/70 hover:bg-red-500/80 hover:text-white transition-colors"
                title="Clear background color"
              >
                <Ban size={15} />
              </button>
            )}
          </>
        )}

        {onBorderRadiusChange && onBorderWidthChange && onBorderColorChange && (
          <BorderControl
            borderWidth={borderWidth}
            onBorderWidthChange={onBorderWidthChange}
            borderColor={borderColor}
            onBorderColorChange={onBorderColorChange}
            borderRadius={borderRadius}
            onBorderRadiusChange={onBorderRadiusChange}
          />
        )}

        {onPaddingChange && (
          <SpacingControl label="Padding" shortLabel="PAD" value={padding} onChange={onPaddingChange} />
        )}

        {onMarginChange && (
          <SpacingControl label="Margin" shortLabel="MGN" value={margin} onChange={onMarginChange} />
        )}

        {widthControl && (
          <>
            <div className="w-px h-4 bg-white/20 mx-0.5"></div>
            {widthControl}
          </>
        )}

        {extraActions && (
          <>
            <div className="w-px h-4 bg-white/20 mx-0.5"></div>
            {extraActions}
          </>
        )}

        {onDelete && (
          <>
            <div className="w-px h-4 bg-white/20 mx-0.5"></div>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onDelete}
              className="p-1.5 rounded-lg text-white/70 hover:bg-red-500/80 hover:text-white transition-colors"
              title={deleteTitle}
            >
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

// A compact "split button with hover flyout": only the primary action shows
// by default; hovering (desktop) or tapping the small chevron (touch, where
// hover doesn't exist) reveals the related secondary actions beside it. Used
// to fold related-but-rarely-all-needed groups (text style, scripts,
// alignment, lists) down to one icon each so the toolbar fits in far fewer
// rows, while every option stays one interaction away.
const ToolbarHoverGroup: React.FC<{
  primary: { icon: React.ReactNode; title: string; onActivate: () => void };
  secondary: { icon: React.ReactNode; title: string; onActivate: () => void }[];
}> = ({ primary, secondary }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openNow = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOpen(true);
  };
  const closeSoon = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 250);
  };

  useEffect(() => {
    if (!open) return;
    const onDocPress = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocPress);
    document.addEventListener("touchstart", onDocPress);
    return () => {
      document.removeEventListener("mousedown", onDocPress);
      document.removeEventListener("touchstart", onDocPress);
    };
  }, [open]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // On touch devices there's no hover: tapping the primary icon should just
  // open the flyout (rather than only running its action), since that's the
  // only way to discover the secondary options at all.
  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (open) {
      primary.onActivate();
      setOpen(false);
    } else {
      setOpen(true);
    }
  };

  return (
    <div
      ref={ref}
      className="relative flex items-stretch rounded-lg"
      onMouseEnter={openNow}
      onMouseLeave={closeSoon}
    >
      <button
        type="button"
        title={primary.title}
        onMouseDown={(e) => {
          e.preventDefault();
          primary.onActivate();
        }}
        onTouchStart={handleTouchStart}
        className="p-2 rounded-l-lg hover:bg-gray-100 text-gray-600 transition-colors"
      >
        {primary.icon}
      </button>
      <button
        type="button"
        title="More options"
        {...pressHandlers(openNow)}
        className="px-0.5 rounded-r-lg hover:bg-gray-100 text-gray-400 transition-colors"
      >
        <ChevronDown size={10} />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-30 flex p-1 gap-0.5">
          {secondary.map((s) => (
            <button
              key={s.title}
              type="button"
              title={s.title}
              {...pressHandlers(() => {
                s.onActivate();
                setOpen(false);
              })}
              className="p-2 hover:bg-spirit-50 text-gray-700 rounded-lg"
            >
              {s.icon}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  initialValue,
  onChange,
  startEmpty = false,
  minHeight = 500,
}) => {
  const [rows, setRowsState] = useState<Row[]>([]);

  // --- UNDO / REDO HISTORY ---
  // A plain linear undo stack over full `rows` snapshots. Kept in refs, not
  // state, so pushing to history never itself triggers a render — only the
  // resulting setRowsState() does, same as any other setRows() call already did.
  // `historyTick` exists purely to re-render the toolbar so the Undo/Redo
  // buttons' disabled state stays in sync with what's actually on the stacks.
  const MAX_HISTORY = 50;
  const HISTORY_DEBOUNCE_MS = 500;
  const historyPastRef = useRef<Row[][]>([]);
  const historyFutureRef = useRef<Row[][]>([]);
  const lastHistoryPushRef = useRef(0);
  const [historyTick, setHistoryTick] = useState(0);

  // Every structural change (add/delete a row or column, insert/remove a
  // block, drop in a video/image/button/product, change a background color,
  // etc.) already goes through setRows() — that was true before this
  // existed. Wrapping it here, under the same name, means every one of those
  // call sites gets undo history for free, with no call site needing to
  // change. Rapid-fire updates within HISTORY_DEBOUNCE_MS of each other (a
  // column-width drag, a color-slider drag, …) are coalesced into a single
  // undo step instead of one per intermediate value.
  const setRows = (update: React.SetStateAction<Row[]>) => {
    const now = Date.now();
    if (now - lastHistoryPushRef.current > HISTORY_DEBOUNCE_MS) {
      historyPastRef.current.push(rows);
      if (historyPastRef.current.length > MAX_HISTORY) historyPastRef.current.shift();
    }
    historyFutureRef.current = [];
    lastHistoryPushRef.current = now;
    setRowsState(update);
    setHistoryTick((t) => t + 1);
  };

  // If the user hits Ctrl+Z mid-typing (before the field's blur has synced
  // its content into `rows` — see handleEditableBlur), commit it first
  // instead of silently discarding it. Routed through setRows/handleContentChange
  // like a normal edit, so it becomes its own undo-able step; undo() then
  // pops that step straight back off, which is exactly "Ctrl+Z undoes what I
  // just typed" even though it hadn't formally "saved" yet.
  const flushActiveEditable = () => {
    const active = document.activeElement as HTMLElement | null;
    if (active?.id?.startsWith("editable-") && active.getAttribute("contenteditable") === "true") {
      handleContentChange(active.id.slice("editable-".length), active.innerHTML);
    }
  };

  const undo = () => {
    flushActiveEditable();
    const past = historyPastRef.current;
    if (past.length === 0) return;
    const previous = past.pop()!;
    historyFutureRef.current.push(rows);
    lastHistoryPushRef.current = 0; // force the next edit to snapshot, not coalesce into this jump
    setRowsState(previous);
    setHistoryTick((t) => t + 1);
  };

  const redo = () => {
    flushActiveEditable();
    const future = historyFutureRef.current;
    if (future.length === 0) return;
    const next = future.pop()!;
    historyPastRef.current.push(rows);
    lastHistoryPushRef.current = 0;
    setRowsState(next);
    setHistoryTick((t) => t + 1);
  };

  // State for popups
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showButtonModal, setShowButtonModal] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [adminFaqs, setAdminFaqs] = useState<{ id: string; question: string; answer: string }[]>([]);
  const [selectedFaqIds, setSelectedFaqIds] = useState<string[]>([]);
  const [inlineFaqItems, setInlineFaqItems] = useState<{ id: string; question: string; answer: string }[]>([]);
  // Empty fontFamily/fontSize = "use the site's default" (no inline override,
  // same look as before this existed); color fields always have a concrete
  // value since there's no clean "default" to fall back to for a <input
  // type="color">.
  const [faqStyle, setFaqStyle] = useState({
    textColor: "#0b4d45",
    bgColor: "#ffffff",
    fontFamily: "",
    fontSize: "",
  });
  const [products, setProducts] = useState<any[]>([]);
  const [productCategoryFilter, setProductCategoryFilter] = useState("All");
  const [showBlogPostsModal, setShowBlogPostsModal] = useState(false);
  const [blogPostsMode, setBlogPostsMode] = useState<"manual" | "category">("category");
  const [blogCategories, setBlogCategories] = useState<string[]>([]);
  const [blogPostsCategory, setBlogPostsCategory] = useState("");
  const [publishedPosts, setPublishedPosts] = useState<{ id: string; slug?: string; title: string; excerpt: string; author: string; date: string; imageUrl: string; category: string }[]>([]);
  const [selectedBlogPostIds, setSelectedBlogPostIds] = useState<string[]>([]);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  
  // State for button insertion
  const [btnText, setBtnText] = useState("Click Here");
  const [btnLink, setBtnLink] = useState("https://");
  const [btnColor, setBtnColor] = useState("#0f4c3a");
  const [btnAlign, setBtnAlign] = useState<NonNullable<ButtonBlock["align"]>>("center");
  const [btnSize, setBtnSize] = useState<NonNullable<ButtonBlock["size"]>>("md");
  const [btnFontSize, setBtnFontSize] = useState<string>(DEFAULT_BUTTON_FONT_SIZE);
  const [btnFontWeight, setBtnFontWeight] = useState<NonNullable<ButtonBlock["fontWeight"]>>("bold");
  const [btnFontStyle, setBtnFontStyle] = useState<NonNullable<ButtonBlock["fontStyle"]>>("normal");
  const [mediaTab, setMediaTab] = useState<"upload" | "url">("upload");

  // State for media inputs
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);

  // Selection management
  const [activeColId, setActiveColId] = useState<string | null>(null);
  const savedRange = useRef<Range | null>(null);
  // Set right before intentionally opening a modal that will steal focus
  // (Link/Image/Video/Button/Product). Without this, the resulting blur syncs
  // any formatting applied earlier in the session to React state for the
  // first time, which changes dangerouslySetInnerHTML and makes React replace
  // the editable's DOM nodes — silently invalidating the very selection we
  // just captured for the modal to use. The modal's own submit handler
  // (insertLink/handleMediaSubmit/etc.) already syncs the final content
  // itself, so skipping this one sync is safe.
  const suppressBlurSync = useRef(false);

  // --- BLOCK SYSTEM (Elementor-style columns) ---

  // When set, the next media/button/product modal submission fills THIS
  // block instead of inserting inline HTML at the current selection. Set by
  // the block-type picker right before opening the relevant existing modal,
  // and cleared the moment that modal closes (submit or cancel) so a later,
  // unrelated inline insert never accidentally lands in a stale block.
  const blockInsertTarget = useRef<{ rowId: string; colId: string; blockId: string } | null>(null);

  // Which column's "+ Add Element" was clicked, and which block (if any) it
  // should be inserted after — null means "append at the end".
  const [blockPickerFor, setBlockPickerFor] = useState<{
    rowId: string;
    colId: string;
    afterBlockId: string | null;
  } | null>(null);

  // Native HTML5 drag-and-drop state for reordering blocks, including across
  // columns/sections.
  const draggingBlockRef = useRef<{ rowId: string; colId: string; blockId: string } | null>(null);
  const [dropIndicator, setDropIndicator] = useState<{
    rowId: string;
    colId: string;
    index: number;
  } | null>(null);

  // State for per-section preview (quick "review this section" modal)
  const [previewingRow, setPreviewingRow] = useState<Row | null>(null);

  // Warning toast shown when a resize drag hits the column's width limit
  const [resizeWarning, setResizeWarning] = useState<string | null>(null);

  // State for the Link toolbar button
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");

  // State for the View Source (HTML code) modal
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [sourceValue, setSourceValue] = useState("");

  // State for the Full Screen toggle
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Floating formatting toolbar that follows the current text selection, so
  // formatting any section doesn't require scrolling back up to the fixed
  // toolbar above the canvas. It can also be pinned open on demand (the
  // per-block/column "Format" icon) without needing a text selection at
  // all — e.g. to pick a font size before typing anything, or just because
  // scrolling up to the main toolbar is inconvenient on a long article.
  const [bubbleToolbar, setBubbleToolbar] = useState<{ top: number; left: number } | null>(null);
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});
  // The current selection's actual font family/size, shown on the toolbar's
  // Font/Size dropdowns instead of a generic label, so it's clear what's
  // already applied instead of having to guess.
  const [activeTextStyle, setActiveTextStyle] = useState<{ fontFamily: string; fontSize: string }>({
    fontFamily: "",
    fontSize: "",
  });
  const [manualToolbarAnchor, setManualToolbarAnchor] = useState<string | null>(null);
  const mainToolbarRef = useRef<HTMLDivElement | null>(null);

  // State for inline image controls (view / change url / remove / resize)
  const [showImageUrlEdit, setShowImageUrlEdit] = useState(false);
  const [editingImage, setEditingImage] = useState<{ colId: string; imgId: string } | null>(null);
  const [editImgUrlValue, setEditImgUrlValue] = useState("");

  // State for the image pan/zoom adjustment modal (same idea as the cover image cropper)
  const [showImageAdjust, setShowImageAdjust] = useState(false);
  const [adjustingImage, setAdjustingImage] = useState<{ colId: string; imgId: string; src: string } | null>(null);
  const [adjustAspect, setAdjustAspect] = useState(16 / 9);
  const [adjustCropPos, setAdjustCropPos] = useState({ x: 0, y: 0 });
  const [adjustZoom, setAdjustZoom] = useState(1);
  const [adjustPendingCrop, setAdjustPendingCrop] = useState<Area | null>(null);
  const [adjustInitialSnapshot, setAdjustInitialSnapshot] = useState<Area | undefined>(undefined);
  const [adjustNaturalAspect, setAdjustNaturalAspect] = useState<number | null>(null);

  // Where a just-picked image (URL or upload, not yet inserted anywhere)
  // should land once the admin confirms its view area in the adjust popup —
  // either a specific block, or the cursor position inside a text column.
  // `isNewImageInsert` switches the shared adjust popup from "editing an
  // image already on the page" to "pick the view area for the image you're
  // about to add", and changes what closing it without Apply does (see the
  // popup's handlers).
  const pendingImageInsertRef = useRef<
    { kind: "block"; rowId: string; colId: string; blockId: string } | { kind: "inline"; colId: string } | null
  >(null);
  const [isNewImageInsert, setIsNewImageInsert] = useState(false);

  // State for inline video controls (change url / remove / resize)
  const [showVideoUrlEdit, setShowVideoUrlEdit] = useState(false);
  const [editVideoUrlValue, setEditVideoUrlValue] = useState("");
  const [editVideoPlatform, setEditVideoPlatform] = useState<VideoPlatform>("youtube");
  const [editVideoOrientation, setEditVideoOrientation] = useState<VideoOrientation>("landscape");
  const [editVideoUrlError, setEditVideoUrlError] = useState<string | null>(null);
  const editingVideoRef = useRef<{ colId: string; wrapEl: HTMLElement } | null>(null);

  // State for the platform picker in the "Insert Video" modal
  const [videoPlatform, setVideoPlatform] = useState<VideoPlatform>("youtube");
  const [videoOrientation, setVideoOrientation] = useState<VideoOrientation>("landscape");
  const [videoUrlError, setVideoUrlError] = useState<string | null>(null);

  // Initialize state
  useEffect(() => {
    try {
      if (initialValue && initialValue.trim().startsWith("{")) {
        const parsed = JSON.parse(initialValue);
        if (parsed.version === 1 && Array.isArray(parsed.rows)) {
          setRows(parsed.rows);
          return;
        }
      }
    } catch (e) {
      // Not JSON
    }

    if (!rows.length && initialValue) {
      setRows([
        {
          id: Date.now().toString(),
          columns: [{ id: "col-1", width: 100, content: initialValue }],
        },
      ]);
    } else if (!rows.length && startEmpty) {
      // Leave rows empty — the "Click 'Add Layout' to start writing" prompt
      // below handles this case, so the user picks their own first layout.
      return;
    } else if (!rows.length) {
      // A genuinely brand-new post (no existing content at all) starts in
      // block mode too, same as a freshly "Add Layout"-ed row.
      setRows([
        {
          id: Date.now().toString(),
          columns: [{ id: "col-1", width: 100, content: "", blocks: [] }],
        },
      ]);
    }
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data) setProducts(data);
      } catch (e) { console.warn(e); }
    };
    fetchProducts();
  }, []);

  // Read-only list for the FAQ block's picker — "pick from existing" reads
  // whatever the admin has already set up on the FAQs tab (same
  // Supabase-first-with-localStorage-fallback source the FAQs admin UI and
  // the public FAQ/Store/Product pages all already use), independent of
  // whatever placement (FAQ page / Store page / product) each one happens to
  // be assigned to — a post author picking FAQs for an article isn't bound
  // by that admin-side page-placement setting.
  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const { data, error } = await supabase
          .from("faqs")
          .select("*")
          .order("order_index", { ascending: true });
        if (!error && data && data.length > 0) {
          setAdminFaqs(
            data
              .filter((f: any) => f.status !== "inactive")
              .map((f: any) => ({ id: f.id, question: f.question, answer: f.answer || "" })),
          );
          return;
        }
      } catch (e) {
        console.warn("Error loading FAQs for editor picker, using local:", e);
      }
      const stored = getStoredFaqs();
      setAdminFaqs(
        stored
          .filter((f) => f.status !== "inactive")
          .map((f) => ({ id: f.id, question: f.question, answer: f.answer })),
      );
    };
    fetchFaqs();
  }, []);

  // Read-only list for the "Blog Posts" block's picker — every published
  // post (for hand-picking specific ones) plus the distinct list of blog
  // categories (marker rows with category === '_blog_category_', same
  // convention Admin > Blog's own category dropdown uses).
  useEffect(() => {
    const RESERVED_CATEGORIES = ["_page_section_", "_form_lead_", "_banner_", "_blog_section_", "_blog_category_"];
    const fetchBlogPosts = async () => {
      try {
        const { data, error } = await supabase
          .from("posts")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data) {
          setBlogCategories(
            data.filter((p: any) => p.category === "_blog_category_").map((p: any) => p.title),
          );
          setPublishedPosts(
            data
              .filter((p: any) => p.status === "published" && !RESERVED_CATEGORIES.includes(p.category))
              .map((p: any) => ({
                id: p.id,
                slug: p.slug,
                title: p.title,
                excerpt: p.excerpt,
                author: p.author,
                date: p.date,
                imageUrl: p.image_url,
                category: p.category,
              })),
          );
        }
      } catch (e) {
        console.warn("Error loading posts for editor's Blog Posts picker:", e);
      }
    };
    fetchBlogPosts();
  }, []);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Sync parent
  useEffect(() => {
    const data = JSON.stringify({ version: 1, rows });
    onChangeRef.current(data);
  }, [rows]);

  // --- SELECTION HELPERS ---

  const saveSelection = () => {
    const sel = window.getSelection();
    // Only save if we are selecting inside the editor
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      // Verify the selection is actually inside our active column
      if (activeColId) {
        const container = document.getElementById(`editable-${activeColId}`);
        if (container && container.contains(range.commonAncestorContainer)) {
          savedRange.current = range.cloneRange();
        }
      }
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const handleFocus = (colId: string) => {
    setActiveColId(colId);
    // Moving to a different section than the one a manually-pinned toolbar
    // was opened for — close it rather than leave it pointing at stale
    // content; re-opening it for the new section is one click away.
    if (manualToolbarAnchor && manualToolbarAnchor !== colId) {
      setManualToolbarAnchor(null);
      setBubbleToolbar(null);
    }
  };

  // Shared by the legacy column editable *and* every heading/text block —
  // same blur-sync dance either way (see suppressBlurSync above).
  const handleEditableBlur = (id: string, e: React.FocusEvent<HTMLElement>) => {
    if (suppressBlurSync.current) {
      suppressBlurSync.current = false;
      saveSelection();
      return;
    }
    handleContentChange(id, e.currentTarget.innerHTML);
    saveSelection();
  };

  // --- FLOATING SELECTION TOOLBAR ---
  // Shows a compact formatting toolbar right above whatever text is
  // currently selected, in whichever column that happens to be — so
  // formatting a section deep in a long article doesn't mean scrolling back
  // up to the fixed toolbar every time.
  const BUBBLE_HEIGHT = 44;
  const FULL_TOOLBAR_HEIGHT = 52; // single row now, not the old two-row layout
  const BUBBLE_GAP = 10;
  // Half of the single-row toolbar's typical rendered width (it has a lot in
  // it now: format, font, size, colors, …) — used to keep it from
  // overhanging either edge.
  const TOOLBAR_HALF_WIDTH = 350;

  // Clamps the toolbar's horizontal center so it stays within the *editor's
  // own container* — not the raw browser viewport. The editor lives inside
  // the admin layout's sidebar + content area, so clamping to
  // window.innerWidth alone let the (now much wider, single-row) toolbar
  // render underneath the sidebar whenever the selection was near the left
  // edge of the content column.
  const clampToolbarLeft = (desiredCenter: number): number => {
    const editorRect = mainToolbarRef.current?.getBoundingClientRect();
    const minLeft = (editorRect?.left ?? 0) + TOOLBAR_HALF_WIDTH;
    const maxLeft = (editorRect?.right ?? window.innerWidth) - TOOLBAR_HALF_WIDTH;
    // If the editor itself is narrower than the toolbar, fall back to
    // centering on the editor rather than producing an inverted range.
    if (minLeft > maxLeft) return ((editorRect?.left ?? 0) + (editorRect?.right ?? window.innerWidth)) / 2;
    return Math.min(Math.max(minLeft, desiredCenter), maxLeft);
  };

  // Shared by the main toolbar's Font dropdown and the floating toolbar's,
  // so both always offer exactly the same choices.
  const FONT_FAMILY_OPTIONS: { label: string; value: string; style: React.CSSProperties }[] = [
    { label: "Arial", value: "Arial", style: { fontFamily: "Arial" } },
    { label: "Georgia", value: "Georgia", style: { fontFamily: "Georgia" } },
    { label: "Times New Roman", value: "Times New Roman", style: { fontFamily: "'Times New Roman'" } },
    { label: "Courier New", value: "Courier New", style: { fontFamily: "'Courier New'" } },
    { label: "Verdana", value: "Verdana", style: { fontFamily: "Verdana" } },
    { label: "Tahoma", value: "Tahoma", style: { fontFamily: "Tahoma" } },
    { label: "Trebuchet MS", value: "Trebuchet MS", style: { fontFamily: "'Trebuchet MS'" } },
    { label: "Poppins", value: "Poppins", style: { fontFamily: "Poppins" } },
    { label: "Jameel Noori Nastaliq (Urdu)", value: "'Noto Nastaliq Urdu'", style: { fontFamily: "'Noto Nastaliq Urdu'" } },
    { label: "Arabic (Naskh)", value: "'Noto Naskh Arabic'", style: { fontFamily: "'Noto Naskh Arabic'" } },
  ];

  // Reads what's actually applied at the current caret/selection — both the
  // boolean toggles (bold, alignment, …) and the font family/size — so the
  // toolbar's buttons and dropdowns reflect reality instead of always
  // looking the same regardless of what you've selected.
  const syncActiveFormatting = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strikeThrough: document.queryCommandState("strikeThrough"),
        justifyLeft: document.queryCommandState("justifyLeft"),
        justifyCenter: document.queryCommandState("justifyCenter"),
        justifyRight: document.queryCommandState("justifyRight"),
      });
    } catch {
      // queryCommandState can throw outside a valid editing context — ignore
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    // Not `sel.anchorNode` directly: applyFontSize re-selects its new
    // <span style="font-size:..."> via range.setStartBefore/setEndAfter,
    // which makes the range's start container the span's *parent* (at the
    // boundary right before it), not the span itself — so naively reading
    // the anchor node's computed style would report the parent's inherited
    // size forever, never the size that command just applied. Resolving
    // through the range's actual boundary (and indexing into childNodes
    // when the container is an element, not a text node) finds the real
    // element the selection starts in/at.
    const range = sel.getRangeAt(0);
    let startNode: Node = range.startContainer;
    if (startNode.nodeType === Node.ELEMENT_NODE) {
      const children = startNode.childNodes;
      startNode = children[range.startOffset] ?? children[range.startOffset - 1] ?? startNode;
    }
    const el = startNode instanceof Element ? startNode : startNode.parentElement;
    if (!el) return;
    const cs = getComputedStyle(el);
    const rawFamily = cs.fontFamily.split(",")[0]?.replace(/['"]/g, "").trim() ?? "";
    const known = FONT_FAMILY_OPTIONS.find(
      (f) => f.value.replace(/['"]/g, "").toLowerCase() === rawFamily.toLowerCase(),
    );
    setActiveTextStyle({
      fontFamily: known ? known.label : rawFamily,
      fontSize: cs.fontSize ? `${Math.round(parseFloat(cs.fontSize))}px` : "",
    });
  };

  const updateBubbleToolbar = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      // A manually-pinned toolbar (the per-section "Format" icon) stays open
      // with no selection at all — that's the whole point of it.
      if (!manualToolbarAnchor) setBubbleToolbar(null);
      return;
    }
    const anchorEl =
      sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
    // Scope to an actual editable column, so selecting text in a modal
    // (e.g. the Insert Link URL field) never triggers this.
    const editableHost = anchorEl?.closest('[id^="editable-"]');
    if (!editableHost) {
      if (!manualToolbarAnchor && !userMovedToolbarRef.current) setBubbleToolbar(null);
      return;
    }

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      if (!manualToolbarAnchor && !userMovedToolbarRef.current) setBubbleToolbar(null);
      return;
    }

    // A real selection takes over from a manually-pinned toolbar — once
    // there's something to act on, tracking it is more useful than staying
    // anchored to wherever the icon was clicked.
    setManualToolbarAnchor(null);

    // Once the user has dragged the toolbar themselves, leave it exactly
    // where they put it — a new selection shouldn't yank it back.
    if (userMovedToolbarRef.current) {
      syncActiveFormatting();
      return;
    }

    // Prefer floating above the selection (clear of the text being edited);
    // flip below it when there isn't enough room above the selection *or*
    // above the (sticky) main toolbar — e.g. a selection on the very first
    // line of a section, right under the toolbar — so the two never overlap.
    const minTop = (mainToolbarRef.current?.getBoundingClientRect().bottom ?? 0) + BUBBLE_GAP;
    const aboveTop = rect.top - BUBBLE_HEIGHT - BUBBLE_GAP;
    const top = aboveTop >= minTop ? aboveTop : rect.bottom + BUBBLE_GAP;

    setBubbleToolbar({
      top,
      left: clampToolbarLeft(rect.left + rect.width / 2),
    });

    syncActiveFormatting();
  };

  // Opens (or closes, if already open for this same id) the full floating
  // toolbar anchored to a specific section, independent of any text
  // selection — the "Format" icon on a block/column. Lets you reach every
  // tool (font, size, lists, colors, …) right where you're working instead
  // of scrolling back up to the fixed toolbar, even before you've selected
  // or typed anything.
  const toggleManualToolbar = (id: string) => {
    if (manualToolbarAnchor === id) {
      closeFloatingToolbar();
      return;
    }
    const el = document.getElementById(`editable-${id}`);
    if (!el) return;
    el.focus();
    setActiveColId(id);
    // A fresh "open" always starts at the natural anchor point, even if a
    // previous instance of the toolbar had been dragged elsewhere.
    userMovedToolbarRef.current = false;

    const rect = el.getBoundingClientRect();
    const minTop = (mainToolbarRef.current?.getBoundingClientRect().bottom ?? 0) + BUBBLE_GAP;
    const aboveTop = rect.top - FULL_TOOLBAR_HEIGHT - BUBBLE_GAP;
    const top = aboveTop >= minTop ? aboveTop : rect.bottom + BUBBLE_GAP;

    setBubbleToolbar({
      top,
      left: clampToolbarLeft(rect.left + rect.width / 2),
    });
    setManualToolbarAnchor(id);

    syncActiveFormatting();
  };

  // Lets the scroll handler below know whether the toolbar is currently
  // open without needing to recreate the listener every time `bubbleToolbar`
  // changes — only re-reads it, via a ref kept in sync with the state.
  const bubbleToolbarShownRef = useRef(false);
  useEffect(() => {
    bubbleToolbarShownRef.current = bubbleToolbar !== null;
  }, [bubbleToolbar]);

  // Once the user drags the toolbar somewhere themselves (e.g. because it's
  // covering the text they're trying to read), every other thing that would
  // normally reposition it — a new selection, a scroll — backs off and
  // leaves it exactly where it was put, until it's closed and opened again.
  const userMovedToolbarRef = useRef(false);

  const startToolbarDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!bubbleToolbar) return;
    userMovedToolbarRef.current = true;

    const startX = e.clientX;
    const startY = e.clientY;
    const startTop = bubbleToolbar.top;
    const startLeft = bubbleToolbar.left;

    const shield = document.createElement("div");
    shield.style.position = "fixed";
    shield.style.inset = "0";
    shield.style.zIndex = "100001";
    shield.style.cursor = "grabbing";
    shield.style.userSelect = "none";
    document.body.appendChild(shield);

    let frame: number | null = null;
    let latestEv: MouseEvent | null = null;
    const apply = () => {
      frame = null;
      if (!latestEv) return;
      setBubbleToolbar({
        top: startTop + (latestEv.clientY - startY),
        left: startLeft + (latestEv.clientX - startX),
      });
    };
    const onMove = (ev: MouseEvent) => {
      latestEv = ev;
      if (frame === null) frame = requestAnimationFrame(apply);
    };
    const onUp = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      shield.remove();
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const closeFloatingToolbar = () => {
    setManualToolbarAnchor(null);
    setBubbleToolbar(null);
    // The next time the toolbar opens — a new selection, a fresh icon click
    // — it should start at its normal anchored position again, not wherever
    // this instance was last dragged to.
    userMovedToolbarRef.current = false;
  };

  useEffect(() => {
    document.addEventListener("selectionchange", updateBubbleToolbar);

    // "scroll" doesn't bubble, but capture-phase listeners on an ancestor
    // still receive it. The toolbar used to just hide on any scroll, which
    // made it vanish mid-edit the moment the page moved at all — instead it
    // now tracks whatever it's anchored to (the pinned section, or the live
    // selection) and only ever closes via its own close button. rAF-throttled
    // since "scroll" can fire dozens of times a second.
    let frame: number | null = null;
    const reposition = () => {
      frame = null;
      if (!bubbleToolbarShownRef.current) return;
      // Dragged by the user — scrolling must not snap it back.
      if (userMovedToolbarRef.current) return;

      if (manualToolbarAnchor) {
        const el = document.getElementById(`editable-${manualToolbarAnchor}`);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const minTop = (mainToolbarRef.current?.getBoundingClientRect().bottom ?? 0) + BUBBLE_GAP;
        const aboveTop = rect.top - FULL_TOOLBAR_HEIGHT - BUBBLE_GAP;
        const top = aboveTop >= minTop ? aboveTop : rect.bottom + BUBBLE_GAP;
        setBubbleToolbar({
          top,
          left: clampToolbarLeft(rect.left + rect.width / 2),
        });
        return;
      }

      // Selection-driven: follow the live selection if it's still there.
      // If it's gone (collapsed, cleared, whatever), just leave the toolbar
      // exactly where it is rather than hiding it — scrolling alone should
      // never make it disappear.
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        if (rect.width || rect.height) {
          const minTop = (mainToolbarRef.current?.getBoundingClientRect().bottom ?? 0) + BUBBLE_GAP;
          const aboveTop = rect.top - BUBBLE_HEIGHT - BUBBLE_GAP;
          const top = aboveTop >= minTop ? aboveTop : rect.bottom + BUBBLE_GAP;
          setBubbleToolbar({
            top,
            left: clampToolbarLeft(rect.left + rect.width / 2),
          });
        }
      }
    };
    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(reposition);
    };
    window.addEventListener("scroll", onScroll, true);

    return () => {
      document.removeEventListener("selectionchange", updateBubbleToolbar);
      window.removeEventListener("scroll", onScroll, true);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [manualToolbarAnchor]);

  // Runs a formatting command from the bubble toolbar, then refreshes its
  // position/active-state immediately (bold/underline etc. can change the
  // selection's on-screen size and the active-button highlighting).
  const onBubbleBtnClick = (e: React.MouseEvent, command: string, value?: string) => {
    e.preventDefault();
    execCmd(command, value);
    requestAnimationFrame(updateBubbleToolbar);
  };

  // Strip editor-only image/video controls (toolbar/handle/selection state) before persisting content
  const cleanEditableHtml = (html: string): string => {
    if (
      !html.includes("rte-image-toolbar") &&
      !html.includes("rte-image-resize-handle") &&
      !html.includes("rte-media-toolbar") &&
      !html.includes("rte-media-resize-handle") &&
      !html.includes("rte-resize-handle-h") &&
      !html.includes("rte-resize-handle-v") &&
      !html.includes("selected") &&
      !html.includes("resizing")
    ) {
      return html;
    }
    const temp = document.createElement("div");
    temp.innerHTML = html;
    temp
      .querySelectorAll(
        ".rte-image-toolbar, .rte-image-resize-handle, .rte-media-toolbar, .rte-media-resize-handle, .rte-resize-handle-h, .rte-resize-handle-v",
      )
      .forEach((el) => el.remove());
    temp.querySelectorAll(".rte-image-wrap, .video-wrapper, .product-embed").forEach((el) => {
      el.classList.remove("selected", "resizing");
    });
    return temp.innerHTML;
  };

  // `id` is whatever the currently-focused (or just-acted-on) editable's
  // DOM id suffix is — a legacy column's id, or a block's id. Every existing
  // caller (execCmd, resize handlers, image/video/product controls, font
  // size, line height, …) already just passes through "whatever editable id
  // it was given", so none of them needed to change for the block system —
  // this is the one place that needed to learn where that id actually lives.
  const handleContentChange = (id: string, html: string) => {
    const cleaned = cleanEditableHtml(html);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        columns: row.columns.map((col) => {
          if (col.id === id) return { ...col, content: cleaned };
          if (!col.blocks) return col;
          const blockIndex = col.blocks.findIndex((b) => b.id === id);
          if (blockIndex === -1) return col;
          const block = col.blocks[blockIndex];
          if (block.type !== "heading" && block.type !== "text" && block.type !== "image" && block.type !== "video" && block.type !== "product") {
            return col;
          }
          const blocks = [...col.blocks];
          blocks[blockIndex] =
            block.type === "heading" || block.type === "text"
              ? { ...block, content: cleaned }
              : { ...block, html: cleaned };
          return { ...col, blocks };
        }),
      })),
    );
  };

  // --- COMMAND EXECUTION ---

  const execCmd = (command: string, value: string | undefined = undefined) => {
    // 1. Focus the active editable div if valid
    if (activeColId) {
      const el = document.getElementById(`editable-${activeColId}`);
      if (el) {
        el.focus();
        // Restore selection only if it belongs to this element
        if (
          savedRange.current &&
          el.contains(savedRange.current.commonAncestorContainer)
        ) {
          restoreSelection();
        }
      }
    }

    // 2. Execute
    document.execCommand(command, false, value);

    // 3. Deliberately do NOT sync React state here. setRows() would make the
    // contentEditable's dangerouslySetInnerHTML value change, which forces
    // React to tear down and rebuild its DOM nodes — and that invalidates the
    // browser's live selection. That was the actual cause of text visibly
    // "deselecting" after one formatting action and every command after the
    // first one in a sequence silently doing nothing (execCommand on an
    // empty/collapsed selection has no text to act on). The DOM already has
    // the formatting applied natively; persisting it to React state happens
    // on blur, same as normal typing already does.

    // 4. Save new selection state (still valid — the DOM wasn't touched by React)
    saveSelection();
  };

  // Apply an exact pixel font size (like Word's size box), not just the 7
  // legacy HTML sizes execCommand("fontSize") is limited to: mark the
  // selection with a throwaway legacy size, then swap the resulting <font>
  // tag for a <span style="font-size:...">.
  const applyFontSize = (px: string) => {
    if (!activeColId) return;
    const el = document.getElementById(`editable-${activeColId}`);
    if (!el) return;

    el.focus();
    if (
      savedRange.current &&
      el.contains(savedRange.current.commonAncestorContainer)
    ) {
      restoreSelection();
    }

    document.execCommand("fontSize", false, "7");
    const spans: HTMLElement[] = [];
    el.querySelectorAll('font[size="7"]').forEach((f) => {
      const span = document.createElement("span");
      span.style.fontSize = px;
      while (f.firstChild) span.appendChild(f.firstChild);
      f.replaceWith(span);
      spans.push(span);
    });

    // Replacing <font> with <span> above removes the very nodes the live
    // selection was anchored to, which silently collapses it. Re-select the
    // newly-created span(s) so a follow-up command (color, another size, …)
    // still has something to act on.
    if (spans.length > 0) {
      const range = document.createRange();
      range.setStartBefore(spans[0]);
      range.setEndAfter(spans[spans.length - 1]);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }

    // Same reasoning as execCmd: don't sync to React state here, or the
    // resulting re-render wipes the live selection before the next command
    // (e.g. a font family change right after a size change) can use it.
    saveSelection();
  };

  // Line spacing applies to whole paragraphs/blocks, not individual
  // characters, so (unlike font size/color) there's no execCommand for it —
  // find every block-level element the selection touches and set its
  // line-height directly.
  const applyLineHeight = (value: string) => {
    if (!activeColId) return;
    const el = document.getElementById(`editable-${activeColId}`);
    if (!el) return;

    el.focus();
    if (
      savedRange.current &&
      el.contains(savedRange.current.commonAncestorContainer)
    ) {
      restoreSelection();
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);

    const BLOCK_TAGS = ["P", "DIV", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE"];
    const isBlockEl = (node: Node): node is HTMLElement =>
      node.nodeType === 1 && BLOCK_TAGS.includes((node as Element).tagName);

    const closestBlock = (node: Node): HTMLElement | null => {
      let cur: Node | null = node.nodeType === 3 ? node.parentNode : node;
      while (cur && cur !== el) {
        if (isBlockEl(cur)) return cur;
        cur = cur.parentNode;
      }
      return null;
    };

    const blocks = new Set<HTMLElement>();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (node) =>
        isBlockEl(node) && range.intersectsNode(node)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP,
    });
    let node = walker.nextNode();
    while (node) {
      blocks.add(node as HTMLElement);
      node = walker.nextNode();
    }

    // No <p>/<div>/etc. wrapper found (e.g. plain unwrapped text typed before
    // the first Enter press) — fall back to the nearest block ancestor. If
    // there isn't one either, wrap everything in a fresh <div> and style
    // that instead of the editable column itself: styling `el` directly
    // wouldn't be captured by innerHTML, so the line spacing would show live
    // but silently vanish the moment the content gets saved.
    if (blocks.size === 0) {
      const nearestBlock = closestBlock(range.commonAncestorContainer);
      if (nearestBlock) {
        blocks.add(nearestBlock);
      } else {
        const wrapper = document.createElement("div");
        while (el.firstChild) wrapper.appendChild(el.firstChild);
        el.appendChild(wrapper);
        blocks.add(wrapper);

        // The original range was anchored at container-relative offsets into
        // `el` (e.g. "child 0 through child 1"); now that those children have
        // moved into `wrapper`, `el` has zero children and that range
        // collapses to nothing. Re-select the wrapper's contents so a
        // follow-up command (bold, color, …) still has text to act on.
        const newRange = document.createRange();
        newRange.selectNodeContents(wrapper);
        sel.removeAllRanges();
        sel.addRange(newRange);
      }
    }

    blocks.forEach((b) => {
      b.style.lineHeight = value;
    });

    // Same reasoning as execCmd/applyFontSize: skip the eager React sync so
    // the selection survives for a follow-up command.
    saveSelection();
  };

  // Prevent button click from stealing focus entirely
  const onToolbarBtnClick = (
    e: React.MouseEvent,
    command: string,
    value?: string,
  ) => {
    e.preventDefault();
    execCmd(command, value);
  };

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z (or +Y) for the structural undo/redo
  // above, handled globally rather than only when focus is outside a
  // contentEditable column. That second condition sounds appealing (let the
  // browser's native per-keystroke undo handle in-field typing) but isn't
  // reliable here: every delete button uses onMouseDown + preventDefault
  // specifically so clicking it doesn't steal focus away from whatever
  // column was last active, so focus is very often still sitting in some
  // unrelated contentEditable right after deleting a row/column/block — the
  // exact moment this feature needs to fire. Always deferring to our own
  // history keeps "delete something, Ctrl+Z" reliable at the cost of
  // chunking an in-progress (not yet blurred, see handleEditableBlur) text
  // edit as one step instead of per character.
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.toLowerCase();
    const isUndoKey = (e.ctrlKey || e.metaKey) && !e.shiftKey && key === "z";
    const isRedoKey =
      (e.ctrlKey || e.metaKey) && ((e.shiftKey && key === "z") || key === "y");
    if (!isUndoKey && !isRedoKey) return;

    e.preventDefault();
    if (isUndoKey) undo();
    else redo();
  };

  // --- ROW / COL MANAGEMENT ---

  // `widths` lets a preset pick an uneven split (e.g. 30/70) instead of
  // always dividing the row equally. Omitted, columns split using the full
  // repeating-decimal share (100/cols, e.g. 33.333...% for 3 columns) rather
  // than a rounded whole number — rounding to 33/33/34 used to leave the
  // last column 1% wider than the other two, which is exactly what made a
  // same-aspect image in that column render visibly bigger than its
  // neighbors. ColumnWidthInput still *displays* a rounded number; only the
  // stored/rendered width keeps the precise fraction.
  const addRow = (cols: number, widths?: number[]) => {
    const newRow: Row = {
      id: Date.now().toString(),
      columns: Array(cols)
        .fill(0)
        .map((_, i) => ({
          id: `${Date.now()}-${i}`,
          width: widths ? widths[i] : 100 / cols,
          content: "",
          // New layouts start in block mode (the Elementor-style "+ Add
          // Element" experience). Already-saved rows loaded from an
          // existing article never have this field, so they keep rendering
          // in legacy single-text-area mode exactly as before.
          blocks: [],
        })),
    };

    setRows([...rows, newRow]);
    setShowLayoutModal(false);
  };

  // --- BLOCK CRUD ---

  const genBlockId = () => `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const createBlock = (type: BlockType): ContentBlock => {
    const id = genBlockId();
    switch (type) {
      case "heading":
        return { id, type, level: 2, content: "Heading" };
      case "text":
        return { id, type, content: "" };
      case "button":
        return { id, type, text: "Click Here", link: "https://", color: "#0f4c3a" };
      case "image":
      case "video":
      case "product":
      case "faq":
      case "blog_posts":
        return { id, type, html: "" };
    }
  };

  const addBlock = (rowId: string, colId: string, type: BlockType, afterBlockId: string | null) => {
    const newBlock = createBlock(type);
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return {
          ...r,
          columns: r.columns.map((c) => {
            if (c.id !== colId) return c;
            const blocks = c.blocks ? [...c.blocks] : [];
            const insertAt = afterBlockId
              ? blocks.findIndex((b) => b.id === afterBlockId) + 1
              : blocks.length;
            blocks.splice(insertAt, 0, newBlock);
            return { ...c, blocks };
          }),
        };
      }),
    );
    return newBlock;
  };

  const updateBlock = (rowId: string, colId: string, blockId: string, patch: Partial<ContentBlock>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return {
          ...r,
          columns: r.columns.map((c) => {
            if (c.id !== colId || !c.blocks) return c;
            return {
              ...c,
              blocks: c.blocks.map((b) => (b.id === blockId ? ({ ...b, ...patch } as ContentBlock) : b)),
            };
          }),
        };
      }),
    );
  };

  const removeBlock = (rowId: string, colId: string, blockId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return {
          ...r,
          columns: r.columns.map((c) =>
            c.id === colId && c.blocks
              ? { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) }
              : c,
          ),
        };
      }),
    );
  };

  const moveBlockVertical = (rowId: string, colId: string, blockId: string, direction: -1 | 1) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return {
          ...r,
          columns: r.columns.map((c) => {
            if (c.id !== colId || !c.blocks) return c;
            const idx = c.blocks.findIndex((b) => b.id === blockId);
            const swapWith = idx + direction;
            if (idx === -1 || swapWith < 0 || swapWith >= c.blocks.length) return c;
            const blocks = [...c.blocks];
            [blocks[idx], blocks[swapWith]] = [blocks[swapWith], blocks[idx]];
            return { ...c, blocks };
          }),
        };
      }),
    );
  };

  // Moves a block to a specific index in a (possibly different) column —
  // the engine behind drag-and-drop reordering, within or across columns.
  const moveBlockToPosition = (
    src: { rowId: string; colId: string; blockId: string },
    dest: { rowId: string; colId: string; index: number },
  ) => {
    setRows((prev) => {
      const srcCol = prev.find((r) => r.id === src.rowId)?.columns.find((c) => c.id === src.colId);
      const srcIndex = srcCol?.blocks?.findIndex((b) => b.id === src.blockId) ?? -1;
      if (!srcCol || srcIndex === -1) return prev;
      const block = srcCol.blocks![srcIndex];
      const sameColumn = src.rowId === dest.rowId && src.colId === dest.colId;

      return prev.map((r) => {
        if (sameColumn) {
          if (r.id !== src.rowId) return r;
          return {
            ...r,
            columns: r.columns.map((c) => {
              if (c.id !== src.colId || !c.blocks) return c;
              const blocks = [...c.blocks];
              blocks.splice(srcIndex, 1);
              // Removing the source shifts every later index down by one.
              const insertAt = srcIndex < dest.index ? dest.index - 1 : dest.index;
              blocks.splice(Math.max(0, Math.min(insertAt, blocks.length)), 0, block);
              return { ...c, blocks };
            }),
          };
        }
        if (r.id === src.rowId) {
          return {
            ...r,
            columns: r.columns.map((c) =>
              c.id === src.colId && c.blocks
                ? { ...c, blocks: c.blocks.filter((b) => b.id !== src.blockId) }
                : c,
            ),
          };
        }
        if (r.id === dest.rowId) {
          return {
            ...r,
            columns: r.columns.map((c) => {
              if (c.id !== dest.colId) return c;
              const blocks = c.blocks ? [...c.blocks] : [];
              blocks.splice(Math.max(0, Math.min(dest.index, blocks.length)), 0, block);
              return { ...c, blocks };
            }),
          };
        }
        return r;
      });
    });
  };

  const BLOCK_TYPE_OPTIONS: { type: BlockType; label: string; icon: React.ReactNode }[] = [
    { type: "heading", label: "Heading", icon: <Heading1 size={20} /> },
    { type: "text", label: "Text", icon: <TypeIcon size={20} /> },
    { type: "image", label: "Image", icon: <ImageIcon size={20} /> },
    { type: "video", label: "Video", icon: <Video size={20} /> },
    { type: "button", label: "Button", icon: <MousePointerClick size={20} /> },
    { type: "product", label: "Product", icon: <ShoppingBag size={20} /> },
    { type: "faq", label: "FAQ", icon: <HelpCircle size={20} /> },
    { type: "blog_posts", label: "Blog Posts", icon: <Newspaper size={20} /> },
  ];

  // What happens when a type is picked from the "+ Add Element" popover.
  // Heading/text just need an empty block to start typing in immediately;
  // image/video/button/product reuse the existing modals verbatim (via
  // blockInsertTarget — see handleMediaSubmit/insertButtonHTML/insertProduct)
  // rather than building new pickers for content this editor already knows
  // how to collect.
  const handlePickBlockType = (type: BlockType) => {
    if (!blockPickerFor) return;
    const { rowId, colId, afterBlockId } = blockPickerFor;
    const newBlock = addBlock(rowId, colId, type, afterBlockId);
    setBlockPickerFor(null);

    if (type === "heading" || type === "text") {
      setTimeout(() => {
        const el = document.getElementById(`editable-${newBlock.id}`);
        if (!el) return;
        el.focus();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        setActiveColId(newBlock.id);
      }, 30);
      return;
    }

    blockInsertTarget.current = { rowId, colId, blockId: newBlock.id };
    if (type === "image") openMediaModal("image");
    else if (type === "video") openMediaModal("video");
    else if (type === "button") {
      setBtnText("Click Here");
      setBtnLink("https://");
      setBtnColor("#0f4c3a");
      setBtnAlign("center");
      setBtnSize("md");
      setBtnFontSize(DEFAULT_BUTTON_FONT_SIZE);
      setBtnFontWeight("bold");
      setBtnFontStyle("normal");
      setShowButtonModal(true);
    } else if (type === "product") {
      setShowProductModal(true);
    } else if (type === "faq") {
      setShowFaqModal(true);
    } else if (type === "blog_posts") {
      setShowBlogPostsModal(true);
    }
  };

  const moveRowUp = (index: number) => {
    if (index === 0) return;
    const newRows = [...rows];
    const temp = newRows[index - 1];
    newRows[index - 1] = newRows[index];
    newRows[index] = temp;
    setRows(newRows);
  };

  const moveRowDown = (index: number) => {
    if (index === rows.length - 1) return;
    const newRows = [...rows];
    const temp = newRows[index + 1];
    newRows[index + 1] = newRows[index];
    newRows[index] = temp;
    setRows(newRows);
  };

  // Swaps a column with its left/right neighbor within the same row — the
  // horizontal equivalent of moveRowUp/moveRowDown for columns side by side.
  const moveColumn = (rowId: string, colId: string, direction: -1 | 1) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const index = r.columns.findIndex((c) => c.id === colId);
        const target = index + direction;
        if (index === -1 || target < 0 || target >= r.columns.length) return r;
        const cols = [...r.columns];
        [cols[index], cols[target]] = [cols[target], cols[index]];
        return { ...r, columns: cols };
      }),
    );
  };

  // Mirrors the home page's portrait product-carousel card (image on top,
  // ticket-bordered details below) so embedded products look identical to
  // how they appear everywhere else on the site. Shared by both the inline
  // insert (into a text block/legacy column) and the product BLOCK, which is
  // just this same markup hosted in its own block instead of spliced into a
  // contenteditable — identical DOM shape, identical resize/remove behavior.
  const buildProductEmbedHtml = (product: any): string => {
    const now = new Date();
    const saleStart = product.sale_start ? new Date(product.sale_start) : null;
    const saleEnd = product.sale_end ? new Date(product.sale_end) : null;
    const onSale =
      !!product.sale_price &&
      (!saleStart || now >= saleStart) &&
      (!saleEnd || now <= saleEnd);
    const currentPrice = onSale ? product.sale_price : product.price;
    const isOutOfStock = !!product.is_out_of_stock;
    const url = getProductUrl(product);
    const safeName = escapeHtmlAttr(product.name || "");
    const safeCategory = escapeHtmlAttr(product.category || "");
    const safeSku = escapeHtmlAttr(product.sku || "");
    const safeDescription = escapeHtmlAttr(stripHtml(product.description));
    const safeImage = escapeHtmlAttr(product.image || "");

    // The <img> gets its sizing via an inline `style` rather than classes:
    // the article renderer wraps embedded content in a "prose" block that
    // forces `[&_img]:w-full` on every image with higher CSS specificity
    // than the card's own utility classes, which used to stretch this
    // thumbnail edge-to-edge and break the card's layout. Inline styles
    // always win, so this is the one reliable way to keep the image sized
    // correctly regardless of the surrounding article's prose styles.
    //
    // Resizing: the card is built at a fixed design size (PRODUCT_CARD_BASE_W
    // x PRODUCT_CARD_BASE_H) inside ".product-embed-scale", which the corner
    // handle scales as a whole via CSS `transform: scale()` (see
    // startProductScaleResize). That's what makes width AND height change
    // together proportionally — a plain width resize would leave the image's
    // fixed height and the ticket border untouched, which is what "only the
    // width resizes" looked like before this.
    return `
      <div contenteditable="false" class="product-embed not-prose mx-auto my-6" data-product-id="${product.id}" style="width:${PRODUCT_CARD_BASE_W}px;height:${PRODUCT_CARD_BASE_H}px;position:relative;">
        <div class="product-embed-scale" style="width:${PRODUCT_CARD_BASE_W}px;height:${PRODUCT_CARD_BASE_H}px;position:absolute;top:0;left:0;transform-origin:top left;">
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="no-underline group bg-spirit-900 rounded-[2rem] shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col relative w-full h-full">
            <div class="absolute top-0 right-0 bg-accent-500 text-white font-bold text-sm px-6 py-2 rounded-tr-[2rem] rounded-bl-3xl z-30 shadow-lg">${currentPrice}</div>
            ${onSale && !isOutOfStock ? `<div class="absolute top-0 left-0 bg-red-500 text-white font-bold text-xs uppercase px-5 py-2 rounded-tl-[2rem] rounded-br-2xl z-30 shadow-lg">Sale</div>` : ""}

            <div class="h-60 w-full relative rounded-t-[2rem] overflow-hidden bg-white/5 border-b border-white/10 shrink-0">
              <img src="${safeImage}" alt="${safeName}" class="${isOutOfStock ? "grayscale opacity-70" : ""} group-hover:scale-110 transition duration-700" style="width:100%;height:100%;object-fit:cover;border-radius:0;margin:0;box-shadow:none;display:block;" />
              ${isOutOfStock ? `<div class="absolute inset-0 bg-black/40 flex items-center justify-center z-20"><span class="bg-red-600 text-white px-4 py-2 rounded-full font-bold uppercase text-xs tracking-wider shadow-lg">Out of Stock</span></div>` : ""}
            </div>

            <div class="p-4 flex-grow flex flex-col relative bg-spirit-900 rounded-b-[2rem]">
              <div class="border-[3px] border-accent-500 rounded-2xl p-4 flex-grow flex relative mb-2">
                <div class="w-[58%] pr-3 flex flex-col">
                  <h3 class="font-sans font-bold text-lg leading-tight uppercase tracking-wide text-white mb-2 line-clamp-2">${safeName}</h3>
                  <p class="text-[10px] text-slate-300 line-clamp-4 leading-relaxed mb-auto">${safeDescription}</p>
                  <div class="flex text-yellow-400 text-sm mt-3 tracking-widest">★★★★★</div>
                </div>

                <div class="w-[1px] bg-white/20 my-1"></div>

                <div class="w-[42%] pl-3 flex flex-col justify-start gap-4 mt-1">
                  <div>
                    <div class="font-bold text-[8px] text-white/50 uppercase tracking-wider mb-0.5">Category</div>
                    <div class="text-[10px] text-white line-clamp-2 leading-tight">${safeCategory}</div>
                  </div>
                  <div>
                    <div class="font-bold text-[8px] text-white/50 uppercase tracking-wider mb-0.5">SKU</div>
                    <div class="text-[10px] text-white line-clamp-1 leading-tight">${safeSku}</div>
                  </div>
                  <div>
                    <div class="font-bold text-[8px] text-white/50 uppercase tracking-wider mb-0.5">Status</div>
                    <div class="text-[10px] text-white leading-tight">${isOutOfStock ? "Sold Out" : "Available"}</div>
                  </div>
                </div>

                <div class="absolute -bottom-4 left-1/2 -translate-x-1/2 w-max z-30">
                  <span class="inline-block px-8 py-2 rounded-full font-bold text-xs shadow-xl uppercase tracking-wider bg-white text-accent-600 group-hover:text-white group-hover:bg-accent-600 border border-transparent transition-colors">
                    View Product
                  </span>
                </div>
              </div>
            </div>
          </a>
        </div>
      </div>
    `;
  };

  const insertProduct = (product: any) => {
    // Filling a product BLOCK, not inserting inline at a selection.
    if (blockInsertTarget.current) {
      const target = blockInsertTarget.current;
      updateBlock(target.rowId, target.colId, target.blockId, {
        html: buildProductEmbedHtml(product),
      } as Partial<ContentBlock>);
      blockInsertTarget.current = null;
      setShowProductModal(false);
      setProductCategoryFilter("All");
      return;
    }

    const html = buildProductEmbedHtml(product) + "<div><br/></div>";
    execCmd("insertHTML", html);
    if (activeColId) {
      const el = document.getElementById(`editable-${activeColId}`);
      if (el) handleContentChange(activeColId, el.innerHTML);
    }
    setShowProductModal(false);
    setProductCategoryFilter("All");
  };

  // Baked as static HTML at insert time, same as image/video/product above —
  // not a live reference to the admin's FAQ list, so editing or deleting a
  // FAQ later in the FAQs admin tab won't retroactively change posts that
  // already embedded it (same snapshot tradeoff the product block already
  // accepts). Uses <details>/<summary> rather than a React-driven accordion:
  // it's natively expand/collapsible with zero JavaScript, which matters
  // here specifically because this is static HTML dropped in via
  // dangerouslySetInnerHTML on both the editor's own preview and the public
  // blog page — there's no React component tree underneath it to attach a
  // click handler to.
  const buildFaqBlockHtml = (
    items: { question: string; answer: string }[],
    style: { textColor: string; bgColor: string; fontFamily: string; fontSize: string },
  ): string => {
    // Inline styles, not a <style> block, since this HTML is saved as a
    // standalone string and reused verbatim wherever it's rendered — a
    // shared stylesheet rule wouldn't travel with it. --faq-chevron-color is
    // the one exception (set here, consumed by the ::after rule in the CSS
    // below) since an inline `style` attribute can't reach a ::after
    // pseudo-element directly.
    const itemStyle = `background-color: ${style.bgColor}; --faq-chevron-color: ${style.textColor};`;
    const textStyle = `color: ${style.textColor};${style.fontFamily ? ` font-family: ${style.fontFamily};` : ""}${style.fontSize ? ` font-size: ${style.fontSize};` : ""}`;
    const faqItemsHtml = items
      .map(
        (item) => `
      <details class="faq-item" style="${itemStyle}">
        <summary style="${textStyle}">${escapeHtmlText(item.question)}</summary>
        <div class="faq-answer" style="${textStyle}">${escapeHtmlText(item.answer)}</div>
      </details>`,
      )
      .join("");
    return `<div class="faq-block">${faqItemsHtml}</div>`;
  };

  const insertFaqBlock = () => {
    const existing = adminFaqs
      .filter((f) => selectedFaqIds.includes(f.id))
      .map((f) => ({ question: f.question, answer: f.answer }));
    const inline = inlineFaqItems
      .filter((f) => f.question.trim() && f.answer.trim())
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }));
    const allItems = [...existing, ...inline];
    if (allItems.length === 0) return;

    const html = buildFaqBlockHtml(allItems, faqStyle);

    if (blockInsertTarget.current) {
      const target = blockInsertTarget.current;
      updateBlock(target.rowId, target.colId, target.blockId, { html } as Partial<ContentBlock>);
      blockInsertTarget.current = null;
    } else {
      execCmd("insertHTML", html + "<p><br/></p>");
      if (activeColId) {
        const el = document.getElementById(`editable-${activeColId}`);
        if (el) handleContentChange(activeColId, el.innerHTML);
      }
    }

    setShowFaqModal(false);
    setSelectedFaqIds([]);
    setInlineFaqItems([]);
    setFaqStyle({ textColor: "#0b4d45", bgColor: "#ffffff", fontFamily: "", fontSize: "" });
  };

  // Baked as static HTML at insert time, same snapshot tradeoff as the
  // product/FAQ blocks above: publishing, editing, or deleting a post later
  // won't retroactively change a row that already embedded it. Renders as a
  // responsive row of cards (1 col on mobile, up to 3 across on larger
  // screens) matching the look of the public blog's own article cards.
  const buildBlogPostsEmbedHtml = (
    posts: { id: string; slug?: string; title: string; excerpt: string; author: string; date: string; imageUrl: string; category: string }[],
  ): string => {
    const cardsHtml = posts
      .map((p) => {
        const safeImage = escapeHtmlAttr(p.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e");
        const safeTitle = escapeHtmlAttr(p.title || "");
        const safeCategory = escapeHtmlText(p.category || "Wisdom");
        const safeExcerpt = escapeHtmlText(stripHtml(p.excerpt || ""));
        const safeMeta = escapeHtmlText(`${p.author || ""} • ${p.date || ""}`);
        const safeHref = escapeHtmlAttr(getBlogPostUrl(p));
        return `
      <a href="${safeHref}" class="blog-posts-embed-card no-underline" style="display:block;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #fde8ee;box-shadow:0 1px 2px rgba(0,0,0,0.05);">
        <div style="height:160px;overflow:hidden;">
          <img src="${safeImage}" alt="${safeTitle}" style="width:100%;height:100%;object-fit:cover;margin:0;border-radius:0;box-shadow:none;" />
        </div>
        <div style="padding:18px;">
          <span style="display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#d43a72;background:#fdf1f5;padding:4px 10px;border-radius:999px;margin-bottom:10px;">${safeCategory}</span>
          <h3 style="font-weight:700;color:#3a0d1d;font-size:15px;line-height:1.35;margin:4px 0 8px;">${safeTitle}</h3>
          <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0 0 12px;">${safeExcerpt}</p>
          <div style="font-size:11px;color:#94a3b8;border-top:1px solid #fdf1f5;padding-top:10px;">${safeMeta}</div>
        </div>
      </a>`;
      })
      .join("");
    return `<div contenteditable="false" class="blog-posts-embed not-prose" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:18px;margin:16px 0;">${cardsHtml}</div>`;
  };

  const insertBlogPostsBlock = () => {
    const picked =
      blogPostsMode === "manual"
        ? selectedBlogPostIds
            .map((id) => publishedPosts.find((p) => p.id === id))
            .filter((p): p is (typeof publishedPosts)[number] => !!p)
        : publishedPosts.filter((p) => p.category === blogPostsCategory);

    if (picked.length === 0) return;
    const html = buildBlogPostsEmbedHtml(picked);

    if (blockInsertTarget.current) {
      const target = blockInsertTarget.current;
      updateBlock(target.rowId, target.colId, target.blockId, { html } as Partial<ContentBlock>);
      blockInsertTarget.current = null;
    } else {
      execCmd("insertHTML", html + "<p><br/></p>");
      if (activeColId) {
        const el = document.getElementById(`editable-${activeColId}`);
        if (el) handleContentChange(activeColId, el.innerHTML);
      }
    }

    setShowBlogPostsModal(false);
    setSelectedBlogPostIds([]);
    setBlogPostsCategory("");
    setBlogPostsMode("category");
  };

  const insertButtonHTML = () => {
    if (!btnText || !btnLink) return;
    const fallbackColor = btnColor || "#0f4c3a";

    // Filling a button BLOCK — a structured field update, not inline HTML.
    if (blockInsertTarget.current) {
      const target = blockInsertTarget.current;
      updateBlock(target.rowId, target.colId, target.blockId, {
        text: btnText,
        link: btnLink,
        color: fallbackColor,
        align: btnAlign,
        size: btnSize,
        fontSize: btnFontSize,
        fontWeight: btnFontWeight,
        fontStyle: btnFontStyle,
      } as Partial<ContentBlock>);
      blockInsertTarget.current = null;
      setShowButtonModal(false);
      return;
    }

    // We add a styled anchor tag
    const html = `<div style="text-align: ${BUTTON_ALIGN_TEXT[btnAlign]}; margin: 16px 0;"><a href="${btnLink}" target="_blank" style="display: inline-block; padding: ${BUTTON_SIZE_PADDING[btnSize]}; background-color: ${fallbackColor}; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: ${btnFontWeight}; font-style: ${btnFontStyle}; font-size: ${btnFontSize}; font-family: sans-serif;">${btnText}</a></div><p><br/></p>`;
    execCmd("insertHTML", html);
    if (activeColId) {
      const el = document.getElementById(`editable-${activeColId}`);
      if (el) handleContentChange(activeColId, el.innerHTML);
    }
    setShowButtonModal(false);
  };

  // Always allowed, even for the last remaining row — deleting it just leaves `rows`
  // empty, which already has its own "Click 'Add Layout' to start writing" state below.
  const deleteRow = (rowId: string) => {
    setRows(rows.filter((r) => r.id !== rowId));
  };

  // Removes one column from a multi-column layout and scales the remaining
  // columns' widths up proportionally so they still fill 100% — e.g.
  // deleting the middle column of a 25/50/25 split leaves 33/67, not two
  // columns stuck at their old width with a gap. The whole row stays; only a
  // row's own "Remove this layout" button removes the row itself, and this
  // is only reachable when there's more than one column to delete down from.
  const deleteColumn = (rowId: string, colId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId || r.columns.length <= 1) return r;
        const remaining = r.columns.filter((c) => c.id !== colId);
        if (remaining.length === r.columns.length) return r; // colId not found

        // Kept as the exact proportional share (not rounded to a whole
        // number) so every remaining column stays precisely sized relative
        // to the others — rounding each share independently and patching the
        // remainder onto the last column is exactly what made one column
        // end up a point or two wider than its neighbors (see addRow).
        const remainingTotal = remaining.reduce((sum, c) => sum + c.width, 0);
        const scaled = remaining.map((c) => ({ ...c, width: (c.width / remainingTotal) * 100 }));

        return { ...r, columns: scaled };
      }),
    );
  };

  const updateRowBackground = (rowId: string, color: string | undefined) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, backgroundColor: color } : r)));
  };

  const updateRowRadius = (rowId: string, radius: BoxCorners) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, borderRadius: radius } : r)));
  };

  const updateRowBorderWidth = (rowId: string, borderWidth: BoxSpacing) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, borderWidth } : r)));
  };

  const updateRowBorderColor = (rowId: string, borderColor: string) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, borderColor } : r)));
  };

  // Same idea as updateRowBackground/updateRowRadius, one level down — lets a single
  // column stand out (e.g. a highlighted side panel) independently of the row's own background.
  const updateColBackground = (rowId: string, colId: string, color: string | undefined) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return { ...r, columns: r.columns.map((c) => (c.id === colId ? { ...c, backgroundColor: color } : c)) };
      }),
    );
  };

  const updateColRadius = (rowId: string, colId: string, radius: BoxCorners) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return { ...r, columns: r.columns.map((c) => (c.id === colId ? { ...c, borderRadius: radius } : c)) };
      }),
    );
  };

  const updateColBorderWidth = (rowId: string, colId: string, borderWidth: BoxSpacing) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return { ...r, columns: r.columns.map((c) => (c.id === colId ? { ...c, borderWidth } : c)) };
      }),
    );
  };

  const updateColBorderColor = (rowId: string, colId: string, borderColor: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return { ...r, columns: r.columns.map((c) => (c.id === colId ? { ...c, borderColor } : c)) };
      }),
    );
  };

  const updateRowPadding = (rowId: string, padding: BoxSpacing) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, padding } : r)));
  };

  const updateRowMargin = (rowId: string, margin: BoxSpacing) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, margin } : r)));
  };

  const updateColPadding = (rowId: string, colId: string, padding: BoxSpacing) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return { ...r, columns: r.columns.map((c) => (c.id === colId ? { ...c, padding } : c)) };
      }),
    );
  };

  const updateColMargin = (rowId: string, colId: string, margin: BoxSpacing) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return { ...r, columns: r.columns.map((c) => (c.id === colId ? { ...c, margin } : c)) };
      }),
    );
  };

  const updateRowWidth = (
    rowId: string,
    widthMode: "contained" | "full",
    widthPercent?: number,
  ) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId ? { ...r, widthMode, widthPercent } : r,
      ),
    );
  };

  const updateColWidth = (rowId: string, colId: string, newWidth: number) => {
    // Clamp width logic handled in input, but safety check here
    if (newWidth < 5) newWidth = 5;
    if (newWidth > 95) newWidth = 95;

    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;

        const cols = [...r.columns];
        const targetIndex = cols.findIndex((c) => c.id === colId);
        if (targetIndex === -1) return r;

        const oldWidth = cols[targetIndex].width;
        const diff = newWidth - oldWidth;

        if (diff === 0) return r;

        // Find neighbor to adjust
        // If not last column, take from next. If last, take from prev.
        let neighborIndex = targetIndex + 1;
        if (neighborIndex >= cols.length) neighborIndex = targetIndex - 1;

        // Adjust neighbor
        if (neighborIndex >= 0 && neighborIndex < cols.length) {
          let neighborWidth = cols[neighborIndex].width - diff;

          // Safety check for neighbor
          if (neighborWidth < 5) {
            // If neighbor would be too small, cap the change
            // Recalculate newWidth based on min neighbor width
            neighborWidth = 5;
            newWidth = oldWidth + (cols[neighborIndex].width - 5);
          }

          cols[targetIndex] = { ...cols[targetIndex], width: newWidth };
          cols[neighborIndex] = {
            ...cols[neighborIndex],
            width: neighborWidth,
          };
        }

        return { ...r, columns: cols };
      }),
    );
  };

  // --- MEDIA HANDLING ---

  type VideoEmbedResult = { ok: true; html: string } | { ok: false; error: string };

  // The user picks which platform a link is from up front (rather than us
  // silently guessing), so each one gets validated strictly against its own
  // URL shape and a clear, specific error if it doesn't match — instead of a
  // link quietly falling back to a plain <video> tag that won't ever play.
  const buildVideoEmbed = (
    url: string,
    platform: VideoPlatform,
    orientation: VideoOrientation = "landscape",
  ): VideoEmbedResult => {
    const aspectClass = VIDEO_ASPECT_CLASS[orientation];
    const trimmed = url.trim();
    if (!trimmed) {
      return {
        ok: false,
        error: platform === "embed" ? "Paste the embed code." : "Enter a video URL.",
      };
    }

    switch (platform) {
      case "youtube": {
        const m = trimmed.match(
          /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/,
        );
        if (!m) {
          return {
            ok: false,
            error: "That doesn't look like a YouTube link. Try something like https://www.youtube.com/watch?v=...",
          };
        }
        return {
          ok: true,
          html: `<div class="${aspectClass}"><iframe src="https://www.youtube.com/embed/${m[1]}" frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`,
        };
      }
      case "vimeo": {
        const m = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
        if (!m) {
          return {
            ok: false,
            error: "That doesn't look like a Vimeo link. Try something like https://vimeo.com/123456789",
          };
        }
        return {
          ok: true,
          html: `<div class="${aspectClass}"><iframe src="https://player.vimeo.com/video/${m[1]}" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`,
        };
      }
      case "tiktok": {
        const m = trimmed.match(/tiktok\.com\/(?:@[\w.-]+\/video|v)\/(\d+)/);
        if (!m) {
          return {
            ok: false,
            error:
              "That doesn't look like a TikTok video link. Try something like https://www.tiktok.com/@user/video/1234567890123456789 (if you pasted a shortened share link, e.g. vm.tiktok.com, it should have been auto-resolved — try copying the link again).",
          };
        }
        return {
          ok: true,
          html: `<div class="${aspectClass}"><iframe src="https://www.tiktok.com/embed/v2/${m[1]}" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`,
        };
      }
      case "instagram": {
        if (!/instagram\.com\/(?:[^/?#]+\/)?(p|reel|reels|tv)\//.test(trimmed)) {
          return {
            ok: false,
            error: "That doesn't look like an Instagram post/reel link. Try something like https://www.instagram.com/reel/...",
          };
        }
        const clean = trimmed.split("?")[0].replace(/\/$/, "");
        return {
          ok: true,
          html: `<div class="${aspectClass}"><iframe src="${clean}/embed" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`,
        };
      }
      case "facebook": {
        if (!/(facebook\.com|fb\.watch)/.test(trimmed)) {
          return {
            ok: false,
            error: "That doesn't look like a Facebook video link. Try something like https://www.facebook.com/.../videos/...",
          };
        }
        // By this point resolveShortVideoUrl should already have turned a
        // fb.watch/share link into its canonical facebook.com/.../videos/...
        // permalink. If it's still a share link, that resolution attempt
        // failed (Facebook blocked our server's request, the link expired,
        // etc.) — handing the unresolved token straight to the video plugin
        // is exactly what produces Facebook's generic, confusing "this video
        // is unavailable / no permission" message shown *inside* the player,
        // for a video that opens fine in a normal browser tab. Catch that
        // here with an actionable explanation instead.
        if (/fb\.watch|facebook\.com\/share\//.test(trimmed)) {
          return {
            ok: false,
            error:
              "Couldn't resolve this Facebook share link to the actual video (Facebook may be blocking automated requests to it). For the most reliable result: open the video on facebook.com, copy the link directly from your browser's address bar instead of using Share → Copy Link, and paste that here.",
          };
        }
        // Facebook's embeddable video player (plugins/video.php) only ever
        // works for a regular Page video permalink. Reels are a different
        // product on Facebook's end and the plugin always reports them as
        // "unavailable"/"no permission" regardless of the video's privacy —
        // catch that up front with a clear explanation instead of a
        // confusing Facebook error inside the iframe.
        if (/\/reel\/|\/share\/r\//.test(trimmed)) {
          return {
            ok: false,
            error:
              "Facebook Reels can't be embedded with Facebook's video player (it only supports regular Page videos), even when the Reel itself is public. Open the Reel on Facebook, use \"Save video\" if available, or re-share it as a regular video post, then paste that link instead.",
          };
        }
        // Strip Facebook's tracking query params (__cft__, __tn__,
        // mibextid, etc. — added whenever a link is copied from the site
        // itself) before handing the URL to the plugin. Left in place, the
        // plugin frequently fails with "you don't have permission to see
        // this" / "video not available" even for a fully public video,
        // because the extra parameters stop it from resolving the video.
        // The `v` param is the one exception: /watch/?v=ID permalinks need it.
        let cleanUrl: string;
        try {
          const parsed = new URL(trimmed);
          const v = parsed.searchParams.get("v");
          parsed.search = v ? `?v=${v}` : "";
          parsed.hash = "";
          cleanUrl = parsed.toString();
        } catch {
          cleanUrl = trimmed.split("?")[0];
        }
        const encoded = encodeURIComponent(cleanUrl);
        return {
          ok: true,
          html: `<div class="${aspectClass}"><iframe src="https://www.facebook.com/plugins/video.php?href=${encoded}&show_text=false" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`,
        };
      }
      case "embed": {
        if (!isLikelyEmbedMarkup(trimmed)) {
          return {
            ok: false,
            error:
              'That doesn\'t look like embed code (expected an <iframe> or <blockquote> snippet). On the platform, use its "Embed" / "Copy embed code" option — not the page link — and paste exactly what it gives you.',
          };
        }
        return {
          ok: true,
          html: `<div class="custom-embed ${CUSTOM_EMBED_ORIENTATION_CLASS[orientation]}">${trimmed}</div>`,
        };
      }
      case "direct":
      default:
        return { ok: true, html: `<video controls src="${trimmed}"></video>` };
    }
  };

  // Both TikTok's and Facebook's "Share" sheets (especially on mobile) hand
  // out a shortened link (vm.tiktok.com/..., tiktok.com/t/..., fb.watch/...,
  // facebook.com/share/v/...) that doesn't carry a usable video ID/permalink
  // itself — it only resolves to one after following the redirect(s). The
  // browser can't follow that redirect chain itself (no CORS headers on
  // those hops), so it's resolved through our own backend instead. Only
  // called when the URL doesn't already look like a direct/canonical link,
  // so normal full-length links (and every other platform) never pay this
  // round trip.
  const needsUrlResolution = (url: string, platform: VideoPlatform): boolean => {
    if (platform === "tiktok") {
      return /tiktok\.com/.test(url) && !/tiktok\.com\/(?:@[\w.-]+\/video|v)\/\d+/.test(url);
    }
    if (platform === "facebook") {
      return /fb\.watch|facebook\.com\/share\//.test(url);
    }
    return false;
  };

  const resolveShortVideoUrl = async (url: string, platform: VideoPlatform): Promise<string> => {
    if (!needsUrlResolution(url, platform)) return url;
    try {
      const res = await fetch("/api/resolve-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) return url;
      const data = await res.json();
      return typeof data?.url === "string" ? data.url : url;
    } catch {
      return url;
    }
  };

  // Used when editing an already-embedded video's URL, so the platform
  // selector starts on whatever it already was instead of defaulting back to YouTube.
  const guessVideoPlatform = (url: string): VideoPlatform => {
    if (/youtube\.com|youtu\.be/.test(url)) return "youtube";
    if (/vimeo\.com/.test(url)) return "vimeo";
    if (/tiktok\.com/.test(url)) return "tiktok";
    if (/instagram\.com/.test(url)) return "instagram";
    if (/facebook\.com|fb\.watch/.test(url)) return "facebook";
    return "direct";
  };

  // For a video embedded before the orientation picker existed, there's no
  // data-video-orientation attribute to read — fall back to whatever aspect
  // class is already on its .video-aspect box so re-opening "Change URL"
  // doesn't silently reset an intentionally-portrait/square embed back to
  // landscape.
  const guessVideoOrientation = (wrapEl: HTMLElement): VideoOrientation => {
    const aspectDiv = wrapEl.querySelector(":scope > .video-aspect");
    if (aspectDiv?.classList.contains("video-aspect-portrait")) return "portrait";
    if (aspectDiv?.classList.contains("video-aspect-square")) return "square";
    return "landscape";
  };

  // The iframe's own `src` is the *embed* URL (e.g. tiktok.com/embed/v2/ID),
  // not the link the admin originally pasted — re-validating that against
  // its own platform's pattern would fail (or for Instagram/Facebook, get
  // mangled further). The original URL is stashed on the wrap itself so
  // "Change URL" can reopen with exactly what was typed.
  const escapeHtmlAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  // For plain text dropped into HTML content (not an attribute) — the FAQ
  // block is the first place this editor bakes raw strings typed into plain
  // <input>/<textarea> fields (not contentEditable) directly into markup, so
  // unlike everywhere else, a literal "<" or "&" in a question/answer needs
  // escaping or it'd be parsed as a tag.
  const escapeHtmlText = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Builds the full `.rte-image-wrap` markup for a brand-new image, baking
  // in the chosen aspect ratio (the fixed default, or whatever preset the
  // admin picked) and the selected view area (pan/zoom) as the same
  // percentage-based crop the cover image uses — so it renders identically
  // here, in the editor's own live preview, and on the public blog page,
  // without needing any JS to re-wrap it first.
  const buildImageWrapHtml = (src: string, imgId: string, aspect: number, crop: CoverCrop) => {
    const cropStyle = getCoverImageStyle(crop);
    const imgStyleStr = cropStyle
      ? Object.entries(cropStyle)
          .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`)
          .join("; ")
      : "width:100%; height:100%; object-fit:cover; display:block;";
    return (
      `<div class="rte-image-wrap" data-img-id="${imgId}" style="width:100%; aspect-ratio:${aspect};">` +
      `<img src="${escapeHtmlAttr(src)}" data-img-id="${imgId}" ` +
      `data-crop-x="${crop.x}" data-crop-y="${crop.y}" data-crop-width="${crop.width}" data-crop-height="${crop.height}" ` +
      `style="${imgStyleStr}" /></div>`
    );
  };

  // Opens the shared adjust popup (Cropper + zoom) for an image that was
  // just picked (URL or upload) but not inserted anywhere yet — "Select the
  // view area of your picture" — defaulting to the fixed standard box so
  // every new image lines up with the others until the admin deliberately
  // picks a different preset. `destination` is where applyNewImageInsert
  // will actually drop the finished <img> once they confirm.
  const beginNewImageAdjust = (
    src: string,
    destination: { kind: "block"; rowId: string; colId: string; blockId: string } | { kind: "inline"; colId: string },
  ) => {
    pendingImageInsertRef.current = destination;
    setIsNewImageInsert(true);
    setAdjustingImage({ colId: destination.colId, imgId: "pending", src });
    setAdjustAspect(DEFAULT_IMAGE_ASPECT);
    setAdjustCropPos({ x: 0, y: 0 });
    setAdjustZoom(1);
    setAdjustPendingCrop(null);
    setAdjustInitialSnapshot(undefined);
    setAdjustNaturalAspect(null);
    setShowMediaModal(false);
    setShowImageAdjust(true);
  };

  const openMediaModal = (type: "image" | "video") => {
    // Attempt to save selection before opening.
    // If no selection exists or it's outside, activeColId will help us fallback.
    saveSelection();
    suppressBlurSync.current = true;

    if (!activeColId && rows.length > 0 && rows[0].columns.length > 0) {
      // Default to first column if nothing active
      setActiveColId(rows[0].columns[0].id);
    }

    setMediaType(type);
    setMediaTab("upload");
    setMediaUrl("");
    setMediaFile(null);
    setVideoPlatform("youtube");
    setVideoOrientation("landscape");
    setVideoUrlError(null);
    setShowMediaModal(true);
  };

  // --- LINK / SOURCE VIEW / PRINT / FULL SCREEN ---

  const openLinkModal = () => {
    saveSelection();
    suppressBlurSync.current = true;
    if (!activeColId && rows.length > 0 && rows[0].columns.length > 0) {
      setActiveColId(rows[0].columns[0].id);
    }
    setLinkUrl("https://");
    setShowLinkModal(true);
  };

  const insertLink = () => {
    const url = linkUrl.trim();
    if (!url || !activeColId) return;

    const el = document.getElementById(`editable-${activeColId}`);
    if (!el) return;
    el.focus();
    if (
      savedRange.current &&
      el.contains(savedRange.current.commonAncestorContainer)
    ) {
      restoreSelection();
    }

    const sel = window.getSelection();
    const selectedText = sel && sel.toString().trim();
    const linkLabel = selectedText || url;
    // Explicit brand color rather than leaving it to the browser's plain
    // default link blue, so an inserted link reads as deliberately styled
    // rather than just unstyled leftover text. Inline style (not a Tailwind
    // class) so it still renders correctly wherever this saved HTML ends up
    // — the editor's own preview and the public blog page both just dump it
    // via dangerouslySetInnerHTML. (Chrome's execCommand silently drops an
    // explicit text-decoration from an inserted <a>'s style — harmless here,
    // since every browser already underlines a real <a href> by default.)
    document.execCommand(
      "insertHTML",
      false,
      `<a href="${escapeHtmlAttr(url)}" target="_blank" rel="noopener noreferrer" style="color: #0d9488; text-decoration: underline;">${linkLabel}</a>`,
    );

    handleContentChange(activeColId, el.innerHTML);
    setShowLinkModal(false);
    setLinkUrl("https://");
  };

  const openSourceView = () => {
    if (!activeColId) {
      console.warn("Click inside a content area first.");
      return;
    }
    const el = document.getElementById(`editable-${activeColId}`);
    setSourceValue(el ? cleanEditableHtml(el.innerHTML) : "");
    setShowSourceModal(true);
  };

  const applySource = () => {
    if (!activeColId) return;
    const el = document.getElementById(`editable-${activeColId}`);
    if (el) {
      el.innerHTML = sourceValue;
      handleContentChange(activeColId, el.innerHTML);
    }
    setShowSourceModal(false);
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const body = rows
      .map(
        (row) =>
          `<div style="display:flex;flex-wrap:wrap;gap:24px;margin-bottom:16px;">${row.columns
            .map(
              (col) =>
                `<div style="width:${col.width}%;box-sizing:border-box;">${col.content}</div>`,
            )
            .join("")}</div>`,
      )
      .join("");

    printWindow.document.write(
      `<html><head><title>Print</title><style>body{font-family:sans-serif;padding:24px;line-height:1.6;} img,video{max-width:100%;height:auto;}</style></head><body>${body}</body></html>`,
    );
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const handleMediaSubmit = async () => {
    // Filling an image/video BLOCK, not inserting inline at a selection.
    if (blockInsertTarget.current) {
      const target = blockInsertTarget.current;
      if (mediaTab === "url") {
        if (!mediaUrl) return;
        if (mediaType === "image") {
          // Images don't insert immediately — the adjust popup (opened by
          // beginNewImageAdjust) is where the final <img> actually gets
          // built and dropped into this block, once the admin confirms the
          // view area.
          beginNewImageAdjust(mediaUrl, { kind: "block", rowId: target.rowId, colId: target.colId, blockId: target.blockId });
          blockInsertTarget.current = null;
          return;
        } else {
          const resolvedUrl = await resolveShortVideoUrl(mediaUrl.trim(), videoPlatform);
          const videoEmbed = buildVideoEmbed(resolvedUrl, videoPlatform, videoOrientation);
          if (!videoEmbed.ok) {
            setVideoUrlError(videoEmbed.error);
            return;
          }
          const html = `<div class="video-wrapper" data-original-url="${escapeHtmlAttr(resolvedUrl)}" data-video-platform="${videoPlatform}" data-video-orientation="${videoOrientation}">${videoEmbed.html}</div>`;
          updateBlock(target.rowId, target.colId, target.blockId, { html } as Partial<ContentBlock>);
        }
      } else {
        if (!mediaFile) return;
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          if (mediaType === "image") {
            beginNewImageAdjust(result, { kind: "block", rowId: target.rowId, colId: target.colId, blockId: target.blockId });
          } else {
            const uploaded = buildVideoEmbed(result, "direct");
            const html = `<div class="video-wrapper">${uploaded.ok ? uploaded.html : ""}</div>`;
            updateBlock(target.rowId, target.colId, target.blockId, { html } as Partial<ContentBlock>);
          }
        };
        reader.readAsDataURL(mediaFile);
      }
      blockInsertTarget.current = null;
      setShowMediaModal(false);
      return;
    }

    if (!activeColId) {
      console.warn("Please click inside a content area first.");
      return;
    }

    // Validate a pasted video URL against the platform the admin selected
    // *before* touching focus/selection, so an invalid link just shows an
    // inline error and leaves the modal open rather than inserting something
    // broken.
    let videoEmbed: VideoEmbedResult | null = null;
    let resolvedVideoUrl = mediaUrl;
    if (mediaTab === "url" && mediaType === "video") {
      if (!mediaUrl) return;
      resolvedVideoUrl = await resolveShortVideoUrl(mediaUrl.trim(), videoPlatform);
      videoEmbed = buildVideoEmbed(resolvedVideoUrl, videoPlatform, videoOrientation);
      if (!videoEmbed.ok) {
        setVideoUrlError(videoEmbed.error);
        return;
      }
      setVideoUrlError(null);
    }

    // 1. Refocus the editor container
    const el = document.getElementById(`editable-${activeColId}`);
    if (el) {
      el.focus();
      // Restore range if valid
      if (
        savedRange.current &&
        el.contains(savedRange.current.commonAncestorContainer)
      ) {
        restoreSelection();
      } else {
        // Fallback: Move cursor to end if no valid range found inside this col
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false); // collapse to end
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }

    // 2. Insert Logic
    if (mediaTab === "url") {
      if (!mediaUrl) return;

      if (mediaType === "image") {
        // Defer to the adjust popup — same reasoning as the block-insert
        // branch above: it builds the final consistently-sized <img> once
        // the admin confirms the view area.
        beginNewImageAdjust(mediaUrl, { kind: "inline", colId: activeColId });
        return;
      } else if (videoEmbed && videoEmbed.ok) {
        const embedHtml = `<div class="video-wrapper" data-original-url="${escapeHtmlAttr(resolvedVideoUrl.trim())}" data-video-platform="${videoPlatform}" data-video-orientation="${videoOrientation}">${videoEmbed.html}</div><p><br></p>`;
        document.execCommand("insertHTML", false, embedHtml);
      }
    } else {
      // Upload Logic (Base64)
      if (!mediaFile) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;

        if (mediaType === "image") {
          beginNewImageAdjust(result, { kind: "inline", colId: activeColId });
          return;
        }

        // Refocus again inside async
        if (el) {
          el.focus();
          restoreSelection(); // Try restoring again just in case
        }

        // Uploaded files are always a direct playable file, not a social link
        const uploaded = buildVideoEmbed(result, "direct");
        const embedHtml = `<div class="video-wrapper">${uploaded.ok ? uploaded.html : ""}</div><p><br></p>`;
        document.execCommand("insertHTML", false, embedHtml);

        // Force update state
        if (el) handleContentChange(activeColId, el.innerHTML);
      };
      reader.readAsDataURL(mediaFile);
    }

    // Force update state for URL path (sync)
    if (mediaTab === "url" && el) {
      handleContentChange(activeColId, el.innerHTML);
    }

    setShowMediaModal(false);
  };

  // --- IMAGE CONTROLS (view / change url / remove / resize) ---

  const EYE_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  const LINK_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
  const TRASH_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

  // Wrap a bare <img> (freshly inserted, or legacy content) with a resizable
  // container + hover toolbar. Idempotent: returns the existing wrap if already present.
  // Attach (or re-attach) the hover toolbar + resize handle to an image wrap.
  // Idempotent: a no-op if they're already present. Needed as a standalone
  // step because saving strips editor-only chrome from persisted content, so
  // an already-wrapped image can lose its toolbar/handle after a save and
  // needs them re-attached on the next click (otherwise it can only ever be
  // resized once).
  // Adds the dedicated horizontal (right-edge) and vertical (bottom-edge)
  // resize handles, shared by both images and videos.
  const attachAxisResizeHandles = (wrap: HTMLElement) => {
    if (!wrap.querySelector(":scope > .rte-resize-handle-h")) {
      const hHandle = document.createElement("div");
      hHandle.className = "rte-resize-handle-h";
      hHandle.title = "Drag to resize width";
      wrap.appendChild(hHandle);
    }
    if (!wrap.querySelector(":scope > .rte-resize-handle-v")) {
      const vHandle = document.createElement("div");
      vHandle.className = "rte-resize-handle-v";
      vHandle.title = "Drag to resize height";
      wrap.appendChild(vHandle);
    }
  };

  const attachImageControls = (wrap: HTMLElement, imgId: string) => {
    if (!wrap.querySelector(":scope > .rte-image-toolbar")) {
      const toolbar = document.createElement("div");
      toolbar.className = "rte-image-toolbar";
      toolbar.innerHTML = `
        <button type="button" data-action="view" data-img-id="${imgId}" title="View & adjust (pan/zoom)">${EYE_SVG}</button>
        <button type="button" data-action="change-url" data-img-id="${imgId}" title="Change image URL">${LINK_SVG}</button>
        <button type="button" data-action="remove" data-img-id="${imgId}" title="Remove image">${TRASH_SVG}</button>
      `;
      wrap.appendChild(toolbar);

      const handle = document.createElement("div");
      handle.className = "rte-image-resize-handle";
      handle.setAttribute("data-resize-handle", imgId);
      handle.title = "Drag to resize diagonally";
      wrap.appendChild(handle);
    }

    // Ensured separately (and idempotently) so images wrapped before this
    // feature existed also pick up the new horizontal/vertical handles.
    attachAxisResizeHandles(wrap);
  };

  const ensureImageWrapped = (imgEl: HTMLImageElement): HTMLElement => {
    const existingParent = imgEl.parentElement;
    if (existingParent && existingParent.classList.contains("rte-image-wrap")) {
      const imgId =
        imgEl.getAttribute("data-img-id") ||
        existingParent.getAttribute("data-img-id") ||
        `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      imgEl.setAttribute("data-img-id", imgId);
      existingParent.setAttribute("data-img-id", imgId);
      attachImageControls(existingParent, imgId);
      return existingParent;
    }

    const imgId =
      imgEl.getAttribute("data-img-id") ||
      `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    imgEl.setAttribute("data-img-id", imgId);

    // Preserve current rendered width as a % of its container so wrapping doesn't jump the layout
    const currentWidth = imgEl.getBoundingClientRect().width;
    const parentWidth = existingParent?.getBoundingClientRect().width || currentWidth;
    const pct = parentWidth ? Math.min(100, (currentWidth / parentWidth) * 100) : 100;

    const wrap = document.createElement("div");
    wrap.className = "rte-image-wrap";
    wrap.setAttribute("contenteditable", "false");
    wrap.setAttribute("data-img-id", imgId);
    wrap.style.width = `${pct.toFixed(1)}%`;

    imgEl.replaceWith(wrap);
    wrap.appendChild(imgEl);
    imgEl.style.width = "100%";
    imgEl.style.height = "auto";
    imgEl.style.display = "block";
    imgEl.removeAttribute("width");
    imgEl.removeAttribute("height");

    attachImageControls(wrap, imgId);

    return wrap;
  };

  const deselectOtherImages = (colId: string, exceptWrap?: HTMLElement) => {
    const container = document.getElementById(`editable-${colId}`);
    container?.querySelectorAll(".rte-image-wrap.selected").forEach((el) => {
      if (el !== exceptWrap) el.classList.remove("selected");
    });
  };

  // Retrofit a video-wrapper (freshly inserted, or legacy content) with a
  // hover toolbar + resize handle. Idempotent. Videos rely on hover (not
  // click-to-select) because clicks inside a YouTube iframe never reach us.
  const ensureVideoWrapped = (wrapEl: HTMLElement): HTMLElement => {
    wrapEl.setAttribute("contenteditable", "false");

    // Retrofit a legacy bare <iframe> (no responsive aspect wrapper) saved before this feature existed
    const bareIframe = wrapEl.querySelector(":scope > iframe") as HTMLIFrameElement | null;
    if (bareIframe) {
      const aspectDiv = document.createElement("div");
      aspectDiv.className = "video-aspect";
      bareIframe.replaceWith(aspectDiv);
      aspectDiv.appendChild(bareIframe);
      bareIframe.removeAttribute("width");
      bareIframe.removeAttribute("height");
    }

    if (!wrapEl.querySelector(":scope > .rte-media-toolbar")) {
      const toolbar = document.createElement("div");
      toolbar.className = "rte-media-toolbar";
      toolbar.innerHTML = `
        <button type="button" data-action="change-url" title="Change video URL">${LINK_SVG}</button>
        <button type="button" data-action="remove" title="Remove video">${TRASH_SVG}</button>
      `;
      wrapEl.appendChild(toolbar);

      const handle = document.createElement("div");
      handle.className = "rte-media-resize-handle";
      handle.title = "Drag to resize diagonally";
      wrapEl.appendChild(handle);
    }

    // Ensured separately (and idempotently) so videos wrapped before this
    // feature existed also pick up the new horizontal/vertical handles.
    attachAxisResizeHandles(wrapEl);

    return wrapEl;
  };

  // Retrofit a product-embed (freshly inserted, or legacy content) with a
  // hover toolbar + corner resize handle. Idempotent. Like videos, this
  // relies on hover (not click-to-select) because clicking anywhere inside
  // the card just activates the enclosing <a>. Only the single corner handle
  // is offered — it scales the whole card (see startProductScaleResize), so
  // a separate width-only edge handle would just reintroduce "only the width
  // changes".
  const ensureProductEmbedWrapped = (wrapEl: HTMLElement): HTMLElement => {
    wrapEl.setAttribute("contenteditable", "false");

    if (!wrapEl.querySelector(":scope > .rte-media-toolbar")) {
      const toolbar = document.createElement("div");
      toolbar.className = "rte-media-toolbar";
      toolbar.innerHTML = `
        <button type="button" data-action="remove" title="Remove product">${TRASH_SVG}</button>
      `;
      wrapEl.appendChild(toolbar);
    }

    if (!wrapEl.querySelector(":scope > .rte-media-resize-handle")) {
      const cornerHandle = document.createElement("div");
      cornerHandle.className = "rte-media-resize-handle";
      cornerHandle.title = "Drag to resize";
      wrapEl.appendChild(cornerHandle);
    }

    return wrapEl;
  };

  const startResize = (
    colId: string,
    wrapEl: HTMLElement,
    startClientX: number,
  ) => {
    const startWidth = wrapEl.getBoundingClientRect().width;
    const parentEl = wrapEl.parentElement;
    const parentWidth = parentEl ? parentEl.getBoundingClientRect().width : startWidth;
    wrapEl.classList.add("resizing");

    // A full-viewport transparent shield so the drag keeps tracking the
    // mouse smoothly even when it passes over an iframe (e.g. a YouTube
    // embed) or other element that would otherwise swallow mousemove/mouseup
    // and make the resize feel like it's sticking.
    const shield = document.createElement("div");
    shield.style.position = "fixed";
    shield.style.inset = "0";
    shield.style.zIndex = "99999";
    shield.style.cursor = "nwse-resize";
    shield.style.userSelect = "none";
    document.body.appendChild(shield);

    let frame: number | null = null;
    let latestClientX = startClientX;
    let hasWarned = false;
    let warnTimeout: ReturnType<typeof setTimeout> | null = null;

    const applyWidth = () => {
      frame = null;
      const delta = latestClientX - startClientX;
      const rawWidth = startWidth + delta;
      const hitColumnLimit = rawWidth > parentWidth;

      let newWidth = rawWidth;
      if (newWidth < 60) newWidth = 60;
      if (newWidth > parentWidth) newWidth = parentWidth;
      wrapEl.style.width = `${newWidth}px`;

      if (hitColumnLimit && !hasWarned) {
        hasWarned = true;
        setResizeWarning(
          "You can't increase it further — it's already at the column's full width. To make it bigger, increase the column width first.",
        );
        warnTimeout = setTimeout(() => {
          setResizeWarning(null);
          hasWarned = false; // allow it to show again if they keep pushing past the edge
        }, 2500);
      } else if (!hitColumnLimit && hasWarned) {
        hasWarned = false;
        if (warnTimeout) clearTimeout(warnTimeout);
        setResizeWarning(null);
      }
    };

    const onMove = (ev: MouseEvent) => {
      latestClientX = ev.clientX;
      if (frame === null) frame = requestAnimationFrame(applyWidth);
    };

    const onUp = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      if (warnTimeout) clearTimeout(warnTimeout);
      setResizeWarning(null);

      const finalWidthPx = wrapEl.getBoundingClientRect().width;
      const pct = parentWidth
        ? Math.max(5, Math.min(100, (finalWidthPx / parentWidth) * 100))
        : 100;
      wrapEl.style.width = `${pct.toFixed(1)}%`;
      wrapEl.classList.remove("resizing");
      shield.remove();

      const container = document.getElementById(`editable-${colId}`);
      if (container) handleContentChange(colId, container.innerHTML);

      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Diagonal (corner) resize for a product-embed: scales the whole card —
  // image, ticket border, text, everything — uniformly via CSS transform, so
  // width and height always change together in proportion. A plain
  // width-only resize (what startResize does) can't do this: the image and
  // ticket border are built at fixed heights, so only the surrounding text
  // would reflow and the card would look like only its width changed.
  // Tracks both mouse axes (not just X) so dragging in either direction, or
  // diagonally, resizes it — matching "drag the corner" expectations.
  const startProductScaleResize = (
    colId: string,
    wrapEl: HTMLElement,
    scaleEl: HTMLElement,
    startClientX: number,
    startClientY: number,
  ) => {
    const startWidth = wrapEl.getBoundingClientRect().width;
    const startHeight = wrapEl.getBoundingClientRect().height;
    const parentEl = wrapEl.parentElement;
    const parentWidth = parentEl ? parentEl.getBoundingClientRect().width : startWidth;
    const maxScale = parentWidth / PRODUCT_CARD_BASE_W;
    const minScale = 90 / PRODUCT_CARD_BASE_W;
    wrapEl.classList.add("resizing");

    const shield = document.createElement("div");
    shield.style.position = "fixed";
    shield.style.inset = "0";
    shield.style.zIndex = "99999";
    shield.style.cursor = "nwse-resize";
    shield.style.userSelect = "none";
    document.body.appendChild(shield);

    let frame: number | null = null;
    let latestClientX = startClientX;
    let latestClientY = startClientY;
    let hasWarned = false;
    let warnTimeout: ReturnType<typeof setTimeout> | null = null;

    const applyScale = () => {
      frame = null;
      const targetWidth = startWidth + (latestClientX - startClientX);
      const targetHeight = startHeight + (latestClientY - startClientY);
      // Average the scale implied by each axis so moving the mouse
      // horizontally, vertically, or diagonally all resize it.
      const rawScale =
        (targetWidth / PRODUCT_CARD_BASE_W + targetHeight / PRODUCT_CARD_BASE_H) / 2;
      const hitColumnLimit = rawScale > maxScale;

      let scale = rawScale;
      if (scale < minScale) scale = minScale;
      if (scale > maxScale) scale = maxScale;

      wrapEl.style.width = `${PRODUCT_CARD_BASE_W * scale}px`;
      wrapEl.style.height = `${PRODUCT_CARD_BASE_H * scale}px`;
      scaleEl.style.transform = `scale(${scale})`;

      if (hitColumnLimit && !hasWarned) {
        hasWarned = true;
        setResizeWarning(
          "You can't increase it further — it's already at the column's full width. To make it bigger, increase the column width first.",
        );
        warnTimeout = setTimeout(() => {
          setResizeWarning(null);
          hasWarned = false;
        }, 2500);
      } else if (!hitColumnLimit && hasWarned) {
        hasWarned = false;
        if (warnTimeout) clearTimeout(warnTimeout);
        setResizeWarning(null);
      }
    };

    const onMove = (ev: MouseEvent) => {
      latestClientX = ev.clientX;
      latestClientY = ev.clientY;
      if (frame === null) frame = requestAnimationFrame(applyScale);
    };

    const onUp = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      if (warnTimeout) clearTimeout(warnTimeout);
      setResizeWarning(null);
      wrapEl.classList.remove("resizing");
      shield.remove();

      const container = document.getElementById(`editable-${colId}`);
      if (container) handleContentChange(colId, container.innerHTML);

      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Finds what actually needs an explicit height set for a given wrap:
  // an <img>, a direct <video> tag, or (for a YouTube-style embed) the
  // .video-aspect div that currently sizes its iframe via the padding-top
  // aspect-ratio trick.
  const getVerticalResizeTarget = (
    wrapEl: HTMLElement,
  ): { heightEl: HTMLElement; mediaEl: HTMLElement } | null => {
    const img = wrapEl.querySelector(":scope > img") as HTMLImageElement | null;
    if (img) return { heightEl: wrapEl, mediaEl: img };

    const aspectDiv = wrapEl.querySelector(":scope > .video-aspect") as HTMLElement | null;
    if (aspectDiv) {
      const iframe = aspectDiv.querySelector("iframe") as HTMLElement | null;
      return iframe ? { heightEl: aspectDiv, mediaEl: iframe } : null;
    }

    // A pasted embed code (Facebook's, a TikTok/Instagram blockquote once its
    // widget script has turned it into a real iframe, etc.) is sized via
    // `aspect-ratio` directly on that iframe rather than the padding-top
    // trick above, so the height override goes straight on the iframe too.
    const customEmbedIframe = wrapEl.querySelector(":scope > .custom-embed iframe") as HTMLElement | null;
    if (customEmbedIframe) return { heightEl: customEmbedIframe, mediaEl: customEmbedIframe };

    const video = wrapEl.querySelector(":scope > video") as HTMLVideoElement | null;
    if (video) return { heightEl: wrapEl, mediaEl: video };

    return null;
  };

  // Independent vertical resize (bottom-edge handle). Unlike the width
  // handles, height normally just follows the media's natural aspect ratio,
  // so dragging this switches that one element to an explicit height with
  // object-fit: cover (centered crop, no stretching/distortion) the first
  // time it's used — everything else about the image/video is untouched.
  const startVerticalResize = (
    colId: string,
    wrapEl: HTMLElement,
    startClientY: number,
  ) => {
    const target = getVerticalResizeTarget(wrapEl);
    if (!target) return;
    const { heightEl, mediaEl } = target;

    const startHeight = heightEl.getBoundingClientRect().height;
    wrapEl.classList.add("resizing");

    // Cancel whatever was driving height before (natural aspect for
    // img/video, the padding-top trick for an embedded iframe) and switch
    // to an explicit pixel height.
    heightEl.style.paddingTop = "0px";
    if (mediaEl.tagName === "IMG" || mediaEl.tagName === "VIDEO") {
      const el = mediaEl as HTMLElement;
      el.style.width = "100%";
      el.style.height = "100%";
      (el as HTMLImageElement).style.objectFit = "cover";
    }

    const shield = document.createElement("div");
    shield.style.position = "fixed";
    shield.style.inset = "0";
    shield.style.zIndex = "99999";
    shield.style.cursor = "ns-resize";
    shield.style.userSelect = "none";
    document.body.appendChild(shield);

    let frame: number | null = null;
    let latestClientY = startClientY;

    const applyHeight = () => {
      frame = null;
      const delta = latestClientY - startClientY;
      let newHeight = startHeight + delta;
      if (newHeight < 60) newHeight = 60;
      if (newHeight > 1200) newHeight = 1200;
      heightEl.style.height = `${newHeight}px`;
    };

    const onMove = (ev: MouseEvent) => {
      latestClientY = ev.clientY;
      if (frame === null) frame = requestAnimationFrame(applyHeight);
    };

    const onUp = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      wrapEl.classList.remove("resizing");
      shield.remove();

      const container = document.getElementById(`editable-${colId}`);
      if (container) handleContentChange(colId, container.innerHTML);

      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const handleEditableMouseDown = (
    e: React.MouseEvent<HTMLElement>,
    colId: string,
  ) => {
    const target = e.target as HTMLElement;

    // Ctrl/Cmd+click a link to actually open it, the same convention Google
    // Docs/Notion/etc. use. A plain click can't navigate — this is still a
    // contentEditable region, so a bare click on a link has to place the
    // cursor there instead (otherwise there'd be no way to select or edit
    // link text, or remove/change the link, ever again). Without this
    // modifier escape hatch, there'd be no way to check a just-inserted link
    // actually works without leaving the editor and viewing the published
    // page.
    const link = target.closest("a[href]") as HTMLAnchorElement | null;
    if (link && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      window.open(link.href, "_blank", "noopener,noreferrer");
      return;
    }

    // Horizontal-only resize handle (right edge) — reuses the same width
    // logic as the diagonal handle, since width-only is already what it does.
    const hHandle = target.closest(".rte-resize-handle-h") as HTMLElement | null;
    if (hHandle) {
      e.preventDefault();
      const wrapEl = hHandle.parentElement as HTMLElement | null;
      if (wrapEl) startResize(colId, wrapEl, e.clientX);
      return;
    }

    // Vertical-only resize handle (bottom edge)
    const vHandle = target.closest(".rte-resize-handle-v") as HTMLElement | null;
    if (vHandle) {
      e.preventDefault();
      const wrapEl = vHandle.parentElement as HTMLElement | null;
      if (wrapEl) startVerticalResize(colId, wrapEl, e.clientY);
      return;
    }

    // Video/product corner resize handle drag. Products scale uniformly
    // (width + height together); videos stay width-only (height follows the
    // media's own aspect ratio).
    const cornerHandle = target.closest(".rte-media-resize-handle") as HTMLElement | null;
    if (cornerHandle) {
      e.preventDefault();
      const wrapEl = cornerHandle.parentElement as HTMLElement | null;
      if (wrapEl?.classList.contains("product-embed")) {
        const scaleEl = wrapEl.querySelector(":scope > .product-embed-scale") as HTMLElement | null;
        if (scaleEl) startProductScaleResize(colId, wrapEl, scaleEl, e.clientX, e.clientY);
      } else if (wrapEl) {
        startResize(colId, wrapEl, e.clientX);
      }
      return;
    }

    // Image resize handle drag
    const handle = target.closest("[data-resize-handle]") as HTMLElement | null;
    if (handle) {
      e.preventDefault();
      const imgId = handle.getAttribute("data-resize-handle");
      const container = document.getElementById(`editable-${colId}`);
      const imgEl = container?.querySelector(
        `img[data-img-id="${imgId}"]`,
      ) as HTMLImageElement | null;
      const wrapEl = imgEl?.closest(".rte-image-wrap") as HTMLElement | null;
      if (wrapEl) startResize(colId, wrapEl, e.clientX);
      return;
    }

    // Toolbar action buttons (image: view / change-url / remove; video: change-url / remove; product: remove)
    const actionBtn = target.closest("[data-action]") as HTMLElement | null;
    if (actionBtn) {
      e.preventDefault();
      const action = actionBtn.getAttribute("data-action");
      const productWrap = actionBtn.closest(".product-embed") as HTMLElement | null;
      if (productWrap) {
        if (action === "remove") {
          productWrap.remove();
          const container = document.getElementById(`editable-${colId}`);
          if (container) handleContentChange(colId, container.innerHTML);
        }
        return;
      }

      const videoWrap = actionBtn.closest(".video-wrapper") as HTMLElement | null;

      if (videoWrap) {
        const mediaEl = videoWrap.querySelector("video, iframe") as
          | HTMLVideoElement
          | HTMLIFrameElement
          | null;
        if (action === "remove") {
          videoWrap.remove();
          const container = document.getElementById(`editable-${colId}`);
          if (container) handleContentChange(colId, container.innerHTML);
        } else if (action === "change-url") {
          editingVideoRef.current = { colId, wrapEl: videoWrap };
          // Prefer the originally-pasted URL (stashed at insert time); the
          // iframe's own `src` is the derived *embed* URL, which won't
          // re-validate correctly for TikTok/Instagram/Facebook.
          const originalUrl =
            videoWrap.getAttribute("data-original-url") ||
            mediaEl?.getAttribute("src") ||
            "";
          const storedPlatform = videoWrap.getAttribute("data-video-platform") as VideoPlatform | null;
          const storedOrientation = videoWrap.getAttribute("data-video-orientation") as VideoOrientation | null;
          setEditVideoUrlValue(originalUrl);
          setEditVideoPlatform(storedPlatform || guessVideoPlatform(originalUrl));
          setEditVideoOrientation(storedOrientation || guessVideoOrientation(videoWrap));
          setEditVideoUrlError(null);
          setShowVideoUrlEdit(true);
        }
        return;
      }

      const imgId = actionBtn.getAttribute("data-img-id") || "";
      const container = document.getElementById(`editable-${colId}`);
      const imgEl = container?.querySelector(
        `img[data-img-id="${imgId}"]`,
      ) as HTMLImageElement | null;
      if (!imgEl) return;

      if (action === "view") {
        openImageAdjust(colId, imgId, imgEl);
      } else if (action === "remove") {
        imgEl.closest(".rte-image-wrap")?.remove();
        if (container) handleContentChange(colId, container.innerHTML);
      } else if (action === "change-url") {
        setEditingImage({ colId, imgId });
        setEditImgUrlValue(imgEl.getAttribute("src") || "");
        setShowImageUrlEdit(true);
      }
      return;
    }

    // Clicking a bare/legacy image: wrap it with controls and select it
    if (target.tagName === "IMG" && !target.closest(".product-embed")) {
      e.preventDefault();
      const imgEl = target as HTMLImageElement;
      const wrap = ensureImageWrapped(imgEl);
      deselectOtherImages(colId, wrap);
      wrap.classList.add("selected");
      return;
    }

    // Clicking elsewhere: deselect any selected image
    deselectOtherImages(colId);
  };

  // Lazily retrofit hover controls onto any video-wrapper/product-embed the
  // cursor enters. (Neither can use click-to-wrap like images: clicks inside
  // a YouTube iframe never bubble up, and clicks on a product card activate
  // its enclosing <a> instead.)
  const handleEditableMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const videoWrap = target.closest(".video-wrapper") as HTMLElement | null;
    if (videoWrap) {
      ensureVideoWrapped(videoWrap);
      return;
    }
    const productWrap = target.closest(".product-embed") as HTMLElement | null;
    if (productWrap) ensureProductEmbedWrapped(productWrap);
  };

  const applyVideoUrlChange = async () => {
    const editing = editingVideoRef.current;
    const url = editVideoUrlValue.trim();
    if (!editing || !url) return;
    const { colId, wrapEl } = editing;

    const resolvedUrl = await resolveShortVideoUrl(url, editVideoPlatform);
    const result = buildVideoEmbed(resolvedUrl, editVideoPlatform, editVideoOrientation);
    if (!result.ok) {
      setEditVideoUrlError(result.error);
      return;
    }
    setEditVideoUrlError(null);

    // Replace just the media content (the iframe's aspect box, or a direct
    // <video> tag) — keep the toolbar and all three resize handles as-is.
    Array.from(wrapEl.children).forEach((child) => {
      if (child.classList.contains("video-aspect") || child.tagName === "VIDEO" || child.classList.contains("custom-embed")) {
        child.remove();
      }
    });
    wrapEl.insertAdjacentHTML("afterbegin", result.html);
    wrapEl.setAttribute("data-original-url", resolvedUrl);
    wrapEl.setAttribute("data-video-platform", editVideoPlatform);
    wrapEl.setAttribute("data-video-orientation", editVideoOrientation);

    const container = document.getElementById(`editable-${colId}`);
    if (container) handleContentChange(colId, container.innerHTML);

    setShowVideoUrlEdit(false);
    editingVideoRef.current = null;
    setEditVideoUrlValue("");
  };

  const applyImageUrlChange = () => {
    if (!editingImage || !editImgUrlValue.trim()) return;
    const container = document.getElementById(`editable-${editingImage.colId}`);
    const imgEl = container?.querySelector(
      `img[data-img-id="${editingImage.imgId}"]`,
    ) as HTMLImageElement | null;
    if (imgEl) {
      imgEl.setAttribute("src", editImgUrlValue.trim());
      if (container) handleContentChange(editingImage.colId, container.innerHTML);
    }
    setShowImageUrlEdit(false);
    setEditingImage(null);
    setEditImgUrlValue("");
  };

  const openImageAdjust = (colId: string, imgId: string, imgEl: HTMLImageElement) => {
    const existingCrop: Area | undefined = imgEl.getAttribute("data-crop-width")
      ? {
          x: parseFloat(imgEl.getAttribute("data-crop-x") || "0"),
          y: parseFloat(imgEl.getAttribute("data-crop-y") || "0"),
          width: parseFloat(imgEl.getAttribute("data-crop-width") || "100"),
          height: parseFloat(imgEl.getAttribute("data-crop-height") || "100"),
        }
      : undefined;
    const wrapEl = imgEl.closest(".rte-image-wrap") as HTMLElement | null;
    const existingAspect = wrapEl?.style.aspectRatio
      ? parseFloat(wrapEl.style.aspectRatio)
      : null;

    pendingImageInsertRef.current = null;
    setIsNewImageInsert(false);
    setAdjustingImage({ colId, imgId, src: imgEl.getAttribute("src") || "" });
    setAdjustAspect(existingAspect && !isNaN(existingAspect) ? existingAspect : 16 / 9);
    setAdjustCropPos({ x: 0, y: 0 });
    setAdjustZoom(1);
    setAdjustNaturalAspect(null);
    setAdjustInitialSnapshot(existingCrop);
    setAdjustPendingCrop(existingCrop ?? null);
    setShowImageAdjust(true);
  };

  const applyImageAdjust = () => {
    if (!adjustingImage) return;
    const { colId, imgId } = adjustingImage;
    const container = document.getElementById(`editable-${colId}`);
    const imgEl = container?.querySelector(
      `img[data-img-id="${imgId}"]`,
    ) as HTMLImageElement | null;
    const wrapEl = imgEl?.closest(".rte-image-wrap") as HTMLElement | null;

    if (imgEl && wrapEl) {
      const finalCrop: CoverCrop = adjustPendingCrop ?? { x: 0, y: 0, width: 100, height: 100 };
      imgEl.setAttribute("data-crop-x", String(finalCrop.x));
      imgEl.setAttribute("data-crop-y", String(finalCrop.y));
      imgEl.setAttribute("data-crop-width", String(finalCrop.width));
      imgEl.setAttribute("data-crop-height", String(finalCrop.height));

      const style = getCoverImageStyle(finalCrop);
      if (style) Object.assign(imgEl.style, style as any);
      wrapEl.style.aspectRatio = String(adjustAspect);

      if (container) handleContentChange(colId, container.innerHTML);
    }
    setShowImageAdjust(false);
    setAdjustingImage(null);
  };

  const resetImageAdjust = () => {
    if (!adjustingImage) return;
    const { colId, imgId } = adjustingImage;
    const container = document.getElementById(`editable-${colId}`);
    const imgEl = container?.querySelector(
      `img[data-img-id="${imgId}"]`,
    ) as HTMLImageElement | null;
    const wrapEl = imgEl?.closest(".rte-image-wrap") as HTMLElement | null;

    if (imgEl && wrapEl) {
      imgEl.removeAttribute("data-crop-x");
      imgEl.removeAttribute("data-crop-y");
      imgEl.removeAttribute("data-crop-width");
      imgEl.removeAttribute("data-crop-height");
      imgEl.style.position = "";
      imgEl.style.top = "";
      imgEl.style.left = "";
      imgEl.style.maxWidth = "";
      imgEl.style.transform = "";
      imgEl.style.width = "100%";
      imgEl.style.height = "auto";
      wrapEl.style.aspectRatio = "";

      if (container) handleContentChange(colId, container.innerHTML);
    }
    setShowImageAdjust(false);
    setAdjustingImage(null);
  };

  // Finishes a brand-new image: builds the final `.rte-image-wrap` markup
  // (fixed aspect box + whatever pan/zoom was chosen, defaulting to a
  // centered full-image view if the admin didn't touch anything) and drops
  // it wherever beginNewImageAdjust recorded as the destination — a block, or
  // the cursor position inside a text column.
  const applyNewImageInsert = () => {
    const destination = pendingImageInsertRef.current;
    if (!destination || !adjustingImage) return;

    const crop: CoverCrop = adjustPendingCrop ?? { x: 0, y: 0, width: 100, height: 100 };
    const imgId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const wrapHtml = buildImageWrapHtml(adjustingImage.src, imgId, adjustAspect, crop);

    if (destination.kind === "block") {
      updateBlock(destination.rowId, destination.colId, destination.blockId, { html: wrapHtml } as Partial<ContentBlock>);
    } else {
      const el = document.getElementById(`editable-${destination.colId}`);
      if (el) {
        el.focus();
        if (savedRange.current && el.contains(savedRange.current.commonAncestorContainer)) {
          restoreSelection();
        } else {
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        }
        document.execCommand("insertHTML", false, `${wrapHtml}<p><br></p>`);
        handleContentChange(destination.colId, el.innerHTML);
      }
    }

    pendingImageInsertRef.current = null;
    setIsNewImageInsert(false);
    setShowImageAdjust(false);
    setAdjustingImage(null);
  };

  // Closing the popup for a brand-new image (the X button, or clicking the
  // backdrop) still has to add the image — there's no earlier state to just
  // revert to like there is when editing one already on the page — so it
  // inserts with whatever pan/zoom was set (centered/full by default) rather
  // than silently dropping the image the admin just picked.
  const cancelNewImageInsert = () => {
    if (isNewImageInsert) {
      applyNewImageInsert();
      return;
    }
    setShowImageAdjust(false);
    setAdjustingImage(null);
  };

  // --- BLOCK RENDERING ---

  const HEADING_SIZE_CLASS: Record<1 | 2 | 3 | 4, string> = {
    1: "text-3xl",
    2: "text-2xl",
    3: "text-xl",
    4: "text-lg",
  };

  const renderBlockContent = (row: Row, col: Column, block: ContentBlock) => {
    if (block.type === "heading") {
      const headingProps = {
        id: `editable-${block.id}`,
        contentEditable: true,
        suppressContentEditableWarning: true,
        onFocus: () => handleFocus(block.id),
        onBlur: (e: React.FocusEvent<HTMLElement>) => handleEditableBlur(block.id, e),
        onKeyUp: saveSelection,
        onMouseUp: saveSelection,
        onMouseDown: (e: React.MouseEvent<HTMLElement>) => handleEditableMouseDown(e, block.id),
        onMouseOver: handleEditableMouseOver,
        dangerouslySetInnerHTML: { __html: block.content },
        className: `focus:outline-none font-serif font-bold text-spirit-900 ${HEADING_SIZE_CLASS[block.level]} rounded-md px-2 py-1 -mx-2 ${activeColId === block.id ? "bg-white/60" : ""}`,
      };
      switch (block.level) {
        case 1:
          return <h1 {...headingProps} />;
        case 3:
          return <h3 {...headingProps} />;
        case 4:
          return <h4 {...headingProps} />;
        default:
          return <h2 {...headingProps} />;
      }
    }

    if (block.type === "text") {
      return (
        <div
          id={`editable-${block.id}`}
          contentEditable
          suppressContentEditableWarning
          onFocus={() => handleFocus(block.id)}
          onBlur={(e) => handleEditableBlur(block.id, e)}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onMouseDown={(e) => handleEditableMouseDown(e, block.id)}
          onMouseOver={handleEditableMouseOver}
          dangerouslySetInnerHTML={{ __html: block.content }}
          className={`focus:outline-none prose max-w-none text-sm rounded-md px-2 py-1 -mx-2 ${activeColId === block.id ? "bg-white/60" : ""}`}
          style={{ minHeight: "48px" }}
        />
      );
    }

    if (block.type === "button") {
      const align = block.align || "center";
      return (
        <div className="py-1" style={{ textAlign: BUTTON_ALIGN_TEXT[align] }}>
          <a
            href={block.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.preventDefault()}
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
            {block.text || "Click Here"}
          </a>
        </div>
      );
    }

    // image / video / product — raw embed HTML, reusing the existing
    // image-wrap / video-wrap / product-embed resize+remove+change-url
    // machinery verbatim (it already just works off "whatever id the host
    // div was given").
    if (!block.html) {
      const placeholder = {
        image: { icon: <ImageIcon size={22} />, label: "Click to add an image" },
        video: { icon: <Video size={22} />, label: "Click to add a video" },
        product: { icon: <ShoppingBag size={22} />, label: "Click to select a product" },
        faq: { icon: <HelpCircle size={22} />, label: "Click to add FAQs" },
        blog_posts: { icon: <Newspaper size={22} />, label: "Click to add blog posts" },
      }[block.type];
      return (
        <button
          type="button"
          onClick={() => {
            blockInsertTarget.current = { rowId: row.id, colId: col.id, blockId: block.id };
            if (block.type === "image") openMediaModal("image");
            else if (block.type === "video") openMediaModal("video");
            else if (block.type === "product") setShowProductModal(true);
            else if (block.type === "blog_posts") setShowBlogPostsModal(true);
            else setShowFaqModal(true);
          }}
          className="w-full py-10 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-spirit-400 hover:text-spirit-600 hover:bg-spirit-50/40 transition-colors"
        >
          {placeholder.icon}
          <span className="text-sm font-bold">{placeholder.label}</span>
        </button>
      );
    }

    return (
      <div
        id={`editable-${block.id}`}
        contentEditable={false}
        onMouseDown={(e) => handleEditableMouseDown(e, block.id)}
        onMouseOver={handleEditableMouseOver}
        dangerouslySetInnerHTML={{ __html: block.html }}
      />
    );
  };

  const renderBlockColumn = (row: Row, col: Column) => {
    const blocks = col.blocks || [];
    const isDropHere = (index: number) =>
      dropIndicator?.rowId === row.id && dropIndicator.colId === col.id && dropIndicator.index === index;
    const onDropHere = (index: number) => (e: React.DragEvent) => {
      e.preventDefault();
      const src = draggingBlockRef.current;
      if (src) moveBlockToPosition(src, { rowId: row.id, colId: col.id, index });
      draggingBlockRef.current = null;
      setDropIndicator(null);
    };

    return (
      <div className="flex flex-col gap-3">
        {blocks.length === 0 && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDropIndicator({ rowId: row.id, colId: col.id, index: 0 });
            }}
            onDragLeave={() => setDropIndicator(null)}
            onDrop={onDropHere(0)}
            className={`border-2 border-dashed rounded-xl py-10 flex flex-col items-center justify-center gap-2 text-sm transition-colors ${
              isDropHere(0) ? "border-spirit-500 bg-spirit-50" : "border-gray-300 text-gray-400"
            }`}
          >
            <Layout size={20} />
            <button
              type="button"
              onClick={() => setBlockPickerFor({ rowId: row.id, colId: col.id, afterBlockId: null })}
              className="text-sm font-bold text-spirit-600 hover:text-spirit-700"
            >
              + Add Element
            </button>
          </div>
        )}

        {blocks.map((block, bIndex) => (
          <React.Fragment key={block.id}>
            {isDropHere(bIndex) && <div className="h-1.5 bg-spirit-500 rounded-full mx-1" />}
            <div
              // NOT draggable itself — only the grip handle below is (see
              // its own `draggable`). A `draggable` ancestor hijacks any
              // mousedown+move gesture starting *anywhere* inside it,
              // including image/video/product's own resize handles, which
              // is exactly what broke resizing after blocks were added:
              // every drag attempt on a handle was being read as "drag the
              // whole block" instead of reaching the resize code.
              // `onDragOver`/`onDrop` stay here since a drop target doesn't
              // need to be a drag source itself.
              onDragOver={(e) => {
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const before = e.clientY < rect.top + rect.height / 2;
                setDropIndicator({ rowId: row.id, colId: col.id, index: bIndex + (before ? 0 : 1) });
              }}
              onDrop={(e) => {
                e.preventDefault();
                const src = draggingBlockRef.current;
                if (src && dropIndicator) {
                  moveBlockToPosition(src, { rowId: row.id, colId: col.id, index: dropIndicator.index });
                }
                draggingBlockRef.current = null;
                setDropIndicator(null);
              }}
              className="relative group/block rounded-lg"
            >
              <div className="absolute -top-4 left-1 flex items-center gap-1 bg-spirit-900 border border-spirit-700 rounded-xl shadow-lg px-1.5 py-1 opacity-0 group-hover/block:opacity-100 transition-opacity z-10">
                <div
                  draggable
                  onDragStart={(e) => {
                    draggingBlockRef.current = { rowId: row.id, colId: col.id, blockId: block.id };
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => {
                    draggingBlockRef.current = null;
                    setDropIndicator(null);
                  }}
                  className="p-1.5 rounded-lg cursor-grab text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                  title="Drag to reorder"
                >
                  <GripVertical size={15} />
                </div>
                <div className="w-px h-4 bg-white/20 mx-0.5"></div>
                {block.type === "heading" && (
                  <select
                    value={block.level}
                    onChange={(e) =>
                      updateBlock(row.id, col.id, block.id, { level: Number(e.target.value) } as Partial<ContentBlock>)
                    }
                    onMouseDown={(e) => e.stopPropagation()}
                    className="text-xs font-bold bg-transparent text-white/90 outline-none cursor-pointer mr-0.5"
                    title="Heading level"
                  >
                    <option value={1} className="text-black">H1</option>
                    <option value={2} className="text-black">H2</option>
                    <option value={3} className="text-black">H3</option>
                    <option value={4} className="text-black">H4</option>
                  </select>
                )}
                {(block.type === "heading" || block.type === "text") && (
                  <>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => toggleManualToolbar(block.id)}
                      className={`p-1.5 rounded-lg transition-colors ${manualToolbarAnchor === block.id ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
                      title="Formatting tools"
                    >
                      <TypeIcon size={15} />
                    </button>
                    <div className="w-px h-4 bg-white/20 mx-0.5"></div>
                  </>
                )}
                {block.type === "button" && (
                  <>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setBtnText(block.text);
                        setBtnLink(block.link);
                        setBtnColor(block.color);
                        setBtnAlign(block.align || "center");
                        setBtnSize(block.size || "md");
                        setBtnFontSize(block.fontSize || DEFAULT_BUTTON_FONT_SIZE);
                        setBtnFontWeight(block.fontWeight || "bold");
                        setBtnFontStyle(block.fontStyle || "normal");
                        blockInsertTarget.current = { rowId: row.id, colId: col.id, blockId: block.id };
                        setShowButtonModal(true);
                      }}
                      className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white font-bold text-xs transition-colors"
                      title="Edit button"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <div className="w-px h-4 bg-white/20 mx-0.5"></div>
                  </>
                )}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => moveBlockVertical(row.id, col.id, block.id, -1)}
                  disabled={bIndex === 0}
                  className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-colors"
                  title="Move up"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => moveBlockVertical(row.id, col.id, block.id, 1)}
                  disabled={bIndex === blocks.length - 1}
                  className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-colors"
                  title="Move down"
                >
                  <ArrowDown size={15} />
                </button>
                <div className="w-px h-4 bg-white/20 mx-0.5"></div>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setBlockPickerFor({ rowId: row.id, colId: col.id, afterBlockId: block.id })}
                  className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors"
                  title="Add element below"
                >
                  <Plus size={15} />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => removeBlock(row.id, col.id, block.id)}
                  className="p-1.5 rounded-lg text-white/70 hover:bg-red-500/80 hover:text-white transition-colors"
                  title="Delete"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              {renderBlockContent(row, col, block)}
            </div>
          </React.Fragment>
        ))}

        {blocks.length > 0 && isDropHere(blocks.length) && (
          <div className="h-1.5 bg-spirit-500 rounded-full mx-1" />
        )}

        <button
          type="button"
          onClick={() => setBlockPickerFor({ rowId: row.id, colId: col.id, afterBlockId: null })}
          onDragOver={(e) => {
            e.preventDefault();
            setDropIndicator({ rowId: row.id, colId: col.id, index: blocks.length });
          }}
          onDragLeave={() => setDropIndicator(null)}
          onDrop={onDropHere(blocks.length)}
          className="flex items-center justify-center gap-2 py-2.5 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-spirit-400 hover:text-spirit-600 hover:bg-spirit-50/40 transition-colors"
        >
          <Plus size={14} /> Add Element
        </button>
      </div>
    );
  };

  return (
    <div
      onKeyDown={handleEditorKeyDown}
      className={
        isFullScreen
          ? "fixed inset-0 z-[9999] bg-white flex flex-col"
          : "border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm relative"
      }
    >
      <style>{`
        /* Bare tag-selector rules stay scoped to .prose — applying these
           unscoped would reach every <img>/<iframe> on the whole admin page
           (sidebar logo, modal thumbnails, …), not just editor content. */
        .prose img { width: 100%; height: auto; border-radius: 0; margin: 4px 0; display: block; }

        /* Everything else below targets this editor's own distinctive,
           purpose-built class names (rte-*, video-wrapper, product-embed),
           so it's safe — and necessary — to apply without requiring a
           .prose ancestor. A block-mode image/video/product isn't inside a
           .prose-classed element at all (it's its own standalone block, not
           inline content in a text blob), so the .prose-scoped versions of
           these rules used to silently never match for them — the resize
           handle existed in the DOM but had none of the CSS that actually
           sizes, positions, or reveals it, which is why dragging it did
           nothing after blocks were introduced. */
        .video-wrapper { position: relative; width: 100%; margin: 4px 0; border-radius: 0; overflow: hidden; }
        .video-wrapper iframe, .video-wrapper video { width: 100%; max-width: 100%; display: block; height: auto; }
        .video-aspect { position: relative; width: 100%; padding-top: 56.25%; }
        .video-aspect iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: block; border: 0; }
        .video-aspect.video-aspect-square { padding-top: 100%; }
        .video-aspect.video-aspect-portrait { padding-top: 177.78%; max-width: 325px; margin-left: auto; margin-right: auto; }
        /* Raw embed codes (Facebook's "Embed Video", X/Twitter, Instagram/TikTok's
           blockquote+script embeds, etc.) come with their own width/height
           attributes on the iframe, but squeezing an iframe to width:100% and
           letting height:auto follow those attributes does NOT work in any
           browser the way it does for an <img> — the iframe just collapses to
           a ~150px fallback height, cropping a tall/portrait video down to a
           sliver of its top. The aspect-ratio property sidesteps that
           entirely, and still reaches an iframe TikTok/Instagram's widget
           script only adds later, since it's a plain descendant selector. */
        .custom-embed { width: 100%; }
        .custom-embed iframe { width: 100%; max-width: 100%; display: block; border: 0; }
        .custom-embed blockquote { max-width: 100%; margin-left: auto; margin-right: auto; }
        .custom-embed-landscape iframe { aspect-ratio: 16 / 9; height: auto; }
        .custom-embed-portrait iframe { aspect-ratio: 9 / 16; height: auto; max-width: 325px; margin-left: auto; margin-right: auto; }
        .custom-embed-square iframe { aspect-ratio: 1 / 1; height: auto; }
        .video-wrapper:has(.custom-embed) { overflow: visible; }
        /* FAQ block — plain <details>/<summary>, expand-collapse entirely via
           the browser's native disclosure behavior (no JS needed, since this
           is static baked HTML rendered via dangerouslySetInnerHTML both here
           and on the public blog page). The marker triangle is replaced with
           a CSS-drawn chevron that rotates purely off the real [open]
           attribute the browser toggles on click. */
        .faq-block { display: flex; flex-direction: column; gap: 10px; margin: 4px 0; }
        .faq-item { border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background: #fff; }
        .faq-item summary { cursor: pointer; list-style: none; padding: 16px 20px; font-weight: 700; font-family: serif; color: #0b4d45; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .faq-item summary::-webkit-details-marker { display: none; }
        .faq-item summary::after { content: ''; width: 9px; height: 9px; border-right: 2px solid var(--faq-chevron-color, #94a3b8); border-bottom: 2px solid var(--faq-chevron-color, #94a3b8); transform: rotate(45deg); transition: transform .2s ease; flex-shrink: 0; }
        .faq-item[open] summary::after { transform: rotate(-135deg); }
        .faq-item .faq-answer { padding: 0 20px 20px; margin-top: -4px; border-top: 1px solid #f1f5f9; padding-top: 14px; color: #475569; font-size: 0.925rem; line-height: 1.6; white-space: pre-line; }
        .rte-media-toolbar { position: absolute; top: 8px; right: 8px; display: flex; gap: 4px; opacity: 0; pointer-events: none; transition: opacity .15s ease; z-index: 5; }
        .video-wrapper:hover .rte-media-toolbar { opacity: 1; pointer-events: auto; }
        .rte-media-toolbar button { width: 28px; height: 28px; border-radius: 6px; background: rgba(15, 23, 42, 0.75); color: #fff; display: flex; align-items: center; justify-content: center; border: none; cursor: pointer; }
        .rte-media-toolbar button:hover { background: rgba(185, 28, 28, 0.9); }
        .rte-media-toolbar button[data-action="change-url"]:hover { background: rgba(15, 76, 58, 0.95); }
        .rte-media-resize-handle { position: absolute; width: 14px; height: 14px; right: 2px; bottom: 2px; background: #0f4c3a; border: 2px solid #ffffff; border-radius: 9999px; cursor: nwse-resize; opacity: 0; transition: opacity .15s ease; z-index: 6; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
        .video-wrapper:hover .rte-media-resize-handle { opacity: 1; }
        .video-wrapper.resizing { outline: 2px dashed #0f4c3a; outline-offset: 3px; }
        .rte-image-wrap { position: relative; display: block; margin: 4px 0; overflow: hidden; }
        .rte-image-wrap img { width: 100%; height: auto; display: block; margin: 0; }
        .rte-image-toolbar { position: absolute; top: 8px; right: 8px; display: flex; gap: 4px; opacity: 0; pointer-events: none; transition: opacity .15s ease; z-index: 5; }
        .rte-image-wrap:hover .rte-image-toolbar,
        .rte-image-wrap.selected .rte-image-toolbar { opacity: 1; pointer-events: auto; }
        .rte-image-toolbar button { width: 28px; height: 28px; border-radius: 6px; background: rgba(15, 23, 42, 0.75); color: #fff; display: flex; align-items: center; justify-content: center; border: none; cursor: pointer; }
        .rte-image-toolbar button:hover { background: rgba(185, 28, 28, 0.9); }
        .rte-image-toolbar button[data-action="view"]:hover,
        .rte-image-toolbar button[data-action="change-url"]:hover { background: rgba(15, 76, 58, 0.95); }
        .rte-image-resize-handle { position: absolute; width: 14px; height: 14px; right: 2px; bottom: 2px; background: #0f4c3a; border: 2px solid #ffffff; border-radius: 9999px; cursor: nwse-resize; opacity: 0; transition: opacity .15s ease; z-index: 5; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
        .rte-image-wrap:hover .rte-image-resize-handle,
        .rte-image-wrap.selected .rte-image-resize-handle { opacity: 1; }
        .rte-image-wrap.selected { outline: 2px solid #0f4c3a; outline-offset: 3px; border-radius: 4px; }
        .rte-image-wrap.resizing { outline: 2px dashed #0f4c3a; outline-offset: 3px; }
        .rte-resize-handle-h { position: absolute; top: 50%; right: 2px; transform: translateY(-50%); width: 8px; height: 26px; background: #0f4c3a; border: 2px solid #ffffff; border-radius: 4px; cursor: ew-resize; opacity: 0; transition: opacity .15s ease; z-index: 6; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
        .rte-resize-handle-v { position: absolute; left: 50%; bottom: 2px; transform: translateX(-50%); width: 26px; height: 8px; background: #0f4c3a; border: 2px solid #ffffff; border-radius: 4px; cursor: ns-resize; opacity: 0; transition: opacity .15s ease; z-index: 6; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
        .rte-image-wrap:hover .rte-resize-handle-h,
        .rte-image-wrap.selected .rte-resize-handle-h,
        .rte-image-wrap:hover .rte-resize-handle-v,
        .rte-image-wrap.selected .rte-resize-handle-v,
        .video-wrapper:hover .rte-resize-handle-h,
        .video-wrapper:hover .rte-resize-handle-v { opacity: 1; }
        .product-embed { position: relative; }
        .product-embed:hover .rte-media-toolbar { opacity: 1; pointer-events: auto; }
        .product-embed:hover .rte-media-resize-handle { opacity: 1; }
        .product-embed.resizing { outline: 2px dashed #0f4c3a; outline-offset: 3px; }
      `}</style>

      {/* --- TOOLBAR --- */}
      <div ref={mainToolbarRef} className="bg-white border-b border-gray-200 px-3 py-2 flex flex-wrap gap-0.5 items-center sticky top-0 z-20">
        {/* Undo / Redo — the structural history above, not execCommand's
            native text-only undo, so this also covers deleting a row/column/
            block, inserting media, color changes, etc. historyTick forces
            this toolbar to re-render on every push/undo/redo so the
            disabled state below reflects the stacks' current length. */}
        <div className="flex items-stretch" data-history-tick={historyTick}>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={undo}
            disabled={historyPastRef.current.length === 0}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={redo}
            disabled={historyFutureRef.current.length === 0}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 size={16} />
          </button>
        </div>

        <div className="h-6 w-px bg-gray-200 mx-1.5"></div>

        {/* Text Formatting: Bold always visible; Italic/Underline/Strikethrough on hover (or tap the chevron on touch) */}
        <ToolbarHoverGroup
          primary={{ icon: <Bold size={16} />, title: "Bold", onActivate: () => execCmd("bold") }}
          secondary={[
            { icon: <Italic size={16} />, title: "Italic", onActivate: () => execCmd("italic") },
            { icon: <Underline size={16} />, title: "Underline", onActivate: () => execCmd("underline") },
            { icon: <Strikethrough size={16} />, title: "Strikethrough", onActivate: () => execCmd("strikeThrough") },
          ]}
        />

        {/* Scripts: Superscript (x²) always visible; Subscript on hover */}
        <ToolbarHoverGroup
          primary={{ icon: <Superscript size={16} />, title: "Superscript", onActivate: () => execCmd("superscript") }}
          secondary={[
            { icon: <Subscript size={16} />, title: "Subscript", onActivate: () => execCmd("subscript") },
          ]}
        />

        <div className="h-6 w-px bg-gray-200 mx-1.5"></div>

        {/* Paragraph Format */}
        <ToolbarDropdown
          title="Paragraph Format"
          label={
            <>
              <TypeIcon size={14} className="text-gray-500" /> Format
            </>
          }
          onSelect={(value) => execCmd("formatBlock", value)}
          options={[
            { label: "Paragraph", value: "<p>" },
            { label: "Heading 1", value: "<h1>" },
            { label: "Heading 2", value: "<h2>" },
            { label: "Heading 3", value: "<h3>" },
            { label: "Heading 4", value: "<h4>" },
            { label: "Quote", value: "<blockquote>" },
          ]}
        />

        <div className="h-6 w-px bg-gray-200 mx-1.5"></div>

        {/* Alignment: Align Left always visible; Center/Right/Justify on hover */}
        <ToolbarHoverGroup
          primary={{ icon: <AlignLeft size={16} />, title: "Align Left", onActivate: () => execCmd("justifyLeft") }}
          secondary={[
            { icon: <AlignCenter size={16} />, title: "Align Center", onActivate: () => execCmd("justifyCenter") },
            { icon: <AlignRight size={16} />, title: "Align Right", onActivate: () => execCmd("justifyRight") },
            { icon: <AlignJustify size={16} />, title: "Justify", onActivate: () => execCmd("justifyFull") },
          ]}
        />

        {/* Lists: Bulleted List always visible; Numbered List/Indent/Outdent on hover */}
        <ToolbarHoverGroup
          primary={{ icon: <List size={16} />, title: "Bulleted List", onActivate: () => execCmd("insertUnorderedList") }}
          secondary={[
            { icon: <ListOrdered size={16} />, title: "Numbered List", onActivate: () => execCmd("insertOrderedList") },
            { icon: <Outdent size={16} />, title: "Decrease Indent", onActivate: () => execCmd("outdent") },
            { icon: <Indent size={16} />, title: "Increase Indent", onActivate: () => execCmd("indent") },
          ]}
        />

        <div className="h-6 w-px bg-gray-200 mx-1.5"></div>

        {/* Colors & Fonts */}
        <div className="flex items-center gap-0.5">
          <ToolbarDropdown
            title="Font Family"
            widthClass="w-48"
            label={<>Font</>}
            onSelect={(value) => execCmd("fontName", value)}
            options={FONT_FAMILY_OPTIONS}
          />

          <ToolbarDropdown
            title="Font Size"
            widthClass="w-20"
            label={
              <>
                <TypeIcon size={14} className="text-gray-500" /> Size
              </>
            }
            onSelect={(value) => applyFontSize(value)}
            options={[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 72].map(
              (size) => ({ label: String(size), value: `${size}px` }),
            )}
          />

          <ToolbarDropdown
            title="Line Spacing"
            widthClass="w-24"
            label={<AlignVerticalSpaceAround size={16} className="text-gray-500" />}
            onSelect={(value) => applyLineHeight(value)}
            options={[
              { label: "Single", value: "1" },
              { label: "1.15", value: "1.15" },
              { label: "1.5", value: "1.5" },
              { label: "Double", value: "2" },
              { label: "2.5", value: "2.5" },
              { label: "3", value: "3" },
            ]}
          />

          <ToolbarColorPicker
            icon={<Palette size={16} />}
            title="Text Color"
            onSelect={(color) => execCmd("foreColor", color)}
          />

          <ToolbarColorPicker
            icon={<Highlighter size={16} />}
            title="Highlight Color"
            onSelect={(color) => execCmd("hiliteColor", color)}
          />

          <button
            type="button"
            onMouseDown={(e) => onToolbarBtnClick(e, "removeFormat")}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            title="Clear Formatting"
          >
            <Eraser size={16} />
          </button>
        </div>

        <div className="h-6 w-px bg-gray-200 mx-1.5"></div>

        {/* Media Buttons */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            openLinkModal();
          }}
          className="p-2 rounded-lg hover:bg-gray-100 flex items-center gap-1 text-sm font-medium text-gray-600 transition-colors"
          title="Insert Link"
        >
          <Link2 size={16} />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            openMediaModal("image");
          }}
          className="p-2 rounded-lg hover:bg-gray-100 flex items-center gap-1 text-sm font-medium text-gray-600 transition-colors"
        >
          <ImageIcon size={16} /> Image
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            openMediaModal("video");
          }}
          className="p-2 rounded-lg hover:bg-gray-100 flex items-center gap-1 text-sm font-medium text-gray-600 transition-colors"
        >
          <Video size={16} /> Video
        </button>

        <div className="h-6 w-px bg-gray-200 mx-1.5"></div>

        {/* Source / Print / Full Screen */}
        <div className="flex items-stretch">
          <button
            type="button"
            onClick={openSourceView}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            title="View HTML Source"
          >
            <Code2 size={16} />
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            title="Print"
          >
            <Printer size={16} />
          </button>
          <button
            type="button"
            onClick={() => setIsFullScreen((v) => !v)}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            title={isFullScreen ? "Exit Full Screen" : "Full Screen"}
          >
            {isFullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>

        <div className="flex-grow"></div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              suppressBlurSync.current = true;
              setBtnText("Click Here");
              setBtnLink("https://");
              setBtnColor("#0f4c3a");
              setBtnAlign("center");
              setBtnSize("md");
              setBtnFontSize(DEFAULT_BUTTON_FONT_SIZE);
              setBtnFontWeight("bold");
              setBtnFontStyle("normal");
              setShowButtonModal(true);
            }}
            className="px-3 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors"
          >
            <MousePointerClick size={18} /> Add Button
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              suppressBlurSync.current = true;
              setShowProductModal(true);
            }}
            className="px-3 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors"
          >
            <ShoppingBag size={18} /> Add Product
          </button>
          <button
            type="button"
            onClick={() => setShowLayoutModal(true)}
            className="px-3 py-2 bg-spirit-600 hover:bg-spirit-700 text-white rounded-lg flex items-center gap-2 text-sm font-bold transition-colors shadow-sm"
          >
            <Layout size={18} /> Add Layout
          </button>
        </div>
      </div>

      {/* --- CANVAS: one continuous content box, no per-row section chrome --- */}
      <div
        className={`bg-white py-4 ${isFullScreen ? "flex-1 overflow-y-auto" : ""}`}
        style={isFullScreen ? undefined : { minHeight: `${minHeight}px` }}
      >
        {rows.map((row, rIndex) => {
          const hasBg = !!row.backgroundColor;
          const isFullWidth = row.widthMode === "full";
          const narrowPercent =
            !isFullWidth && row.widthPercent && row.widthPercent !== 100
              ? row.widthPercent
              : null;
          // A section with no background color of its own used to be
          // invisible until you hovered it — a freshly added (empty) one
          // looked like nothing had happened. It now gets a clearly visible
          // dashed border + tint while empty; once it has content, it drops
          // to a faint outline so a long article doesn't look like a stack
          // of gray boxes (only ONE highlight level — the row's — lights up
          // on focus, instead of stacking a second ring on the column inside
          // it, which used to look like a box nested inside a box).
          const isEmptyRow = row.columns.every((c) =>
            c.blocks !== undefined
              ? c.blocks.length === 0
              : !c.content || c.content.replace(/<[^>]*>/g, "").trim() === "",
          );
          const isActiveRow = row.columns.some(
            (c) => c.id === activeColId || c.blocks?.some((b) => b.id === activeColId),
          );

          return (
          <div
            key={row.id}
            className={`relative group/row transition-all px-8 rounded-xl border ${isFullWidth ? "-mx-8 rounded-none border-x-0" : ""} ${
              hasBg
                ? "my-3 py-6 border-black/10"
                : isEmptyRow
                  ? "my-3 py-4 border-dashed border-gray-300 bg-gray-50/70 hover:border-spirit-300 hover:bg-spirit-50"
                  : "my-3 py-4 border-gray-100 hover:border-gray-200"
            } ${isActiveRow ? "!border-spirit-400 !border-solid ring-2 ring-spirit-200" : ""}`}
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
            {/* Row controls: tucked behind a single gear icon (top-right corner of the
                layout) instead of a toolbar that floats whenever the row is hovered
                anywhere — that collided with an image/video's own top-right toolbar and
                with the column's own gear. */}
            <LayoutSettingsGear
              id={`row-${row.id}`}
              position="right"
              onMoveBack={() => moveRowUp(rIndex)}
              onMoveForward={() => moveRowDown(rIndex)}
              moveBackDisabled={rIndex === 0}
              moveForwardDisabled={rIndex === rows.length - 1}
              moveBackTitle="Move layout up"
              moveForwardTitle="Move layout down"
              onPreview={() => {
                // Read straight from the DOM rather than the row prop: since
                // formatting commands no longer force an immediate React
                // re-sync (to avoid wiping the live text selection), the
                // React state for an actively-edited column can briefly lag
                // behind what's actually on screen.
                const liveRow: Row = {
                  ...row,
                  columns: row.columns.map((col) => {
                    const liveEl = document.getElementById(`editable-${col.id}`);
                    return liveEl
                      ? { ...col, content: cleanEditableHtml(liveEl.innerHTML) }
                      : col;
                  }),
                };
                setPreviewingRow(liveRow);
              }}
              backgroundColor={row.backgroundColor}
              onBackgroundColorChange={(color) => updateRowBackground(row.id, color)}
              borderRadius={row.borderRadius}
              onBorderRadiusChange={(radius) => updateRowRadius(row.id, radius)}
              borderWidth={row.borderWidth}
              onBorderWidthChange={(borderWidth) => updateRowBorderWidth(row.id, borderWidth)}
              borderColor={row.borderColor}
              onBorderColorChange={(borderColor) => updateRowBorderColor(row.id, borderColor)}
              padding={row.padding}
              onPaddingChange={(padding) => updateRowPadding(row.id, padding)}
              margin={row.margin}
              onMarginChange={(margin) => updateRowMargin(row.id, margin)}
              widthControl={
                <span className="flex items-center gap-1 text-white/70" title="Section width">
                  <StretchHorizontal size={15} />
                  <select
                    value={isFullWidth ? "full" : String(row.widthPercent ?? 100)}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "full") updateRowWidth(row.id, "full");
                      else updateRowWidth(row.id, "contained", Number(v));
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="text-xs font-bold bg-transparent text-white/90 outline-none cursor-pointer max-w-[64px]"
                  >
                    <option value="100" className="text-black">Normal</option>
                    <option value="90" className="text-black">90%</option>
                    <option value="80" className="text-black">80%</option>
                    <option value="70" className="text-black">70%</option>
                    <option value="60" className="text-black">60%</option>
                    <option value="50" className="text-black">50%</option>
                    <option value="full" className="text-black">Full Width</option>
                  </select>
                </span>
              }
              onDelete={() => deleteRow(row.id)}
              deleteTitle="Remove this layout"
            />

            {/* flex-col/md:flex-row (not flex-wrap) — matches the public
                BlogContentRenderer's row layout. flex-wrap broke the moment
                columns got a real flex-basis percentage: two columns whose
                widths add up to 100% leave zero room for the gap between
                them, so the row no longer fit on one line and "wrapped" the
                second column onto its own row, which looked like the
                columns had gone vertical. */}
            <div className="flex flex-col md:flex-row gap-6">
              {row.columns.map((col, cIndex) => (
                <div
                  key={col.id}
                  // flex-basis drives the actual on-screen split (matching
                  // the public BlogContentRenderer), so a 30/70 layout really
                  // shows 30/70 here too — `flex: 1 1 0` previously zeroed
                  // the basis out and let flex-grow split every column
                  // equally regardless of its configured width, which is why
                  // an empty column's "+ Add Element" placeholder (and any
                  // other column content) always looked the same width no
                  // matter what layout was picked.
                  style={{
                    flex: `1 1 ${col.width}%`,
                    backgroundColor: col.backgroundColor,
                    borderRadius: cornersToCss(col.borderRadius),
                    borderWidth: col.borderWidth ? spacingToCss(col.borderWidth) : undefined,
                    borderColor: col.borderWidth ? col.borderColor || "#000000" : undefined,
                    borderStyle: col.borderWidth ? "solid" : undefined,
                    padding: col.padding ? spacingToCss(col.padding) : col.backgroundColor ? "16px" : undefined,
                    margin: spacingToCss(col.margin),
                  }}
                  // Just a hairline divider between columns in the editor —
                  // no extra padding here. The row's own `gap-6` already
                  // provides the visual spacing (matching the public
                  // BlogContentRenderer exactly); adding `pr-6` on top of
                  // that shrank every column *except the last* by an extra
                  // 24px, so a same-aspect image in the last column rendered
                  // visibly bigger than its neighbors in the editor only.
                  className={`flex flex-col min-w-[150px] relative group/col ${row.columns.length > 1 && cIndex < row.columns.length - 1 ? "md:border-r md:border-gray-100" : ""}`}
                >
                  {/* This column's own gear icon — the same shared component as the
                      layout's gear, scoped to just this column. Move uses left/right
                      instead of up/down since columns sit side by side, not stacked. */}
                  <LayoutSettingsGear
                    id={`col-${col.id}`}
                    position="left"
                    size="sm"
                    onMoveBack={row.columns.length > 1 ? () => moveColumn(row.id, col.id, -1) : undefined}
                    onMoveForward={row.columns.length > 1 ? () => moveColumn(row.id, col.id, 1) : undefined}
                    moveBackDisabled={cIndex === 0}
                    moveForwardDisabled={cIndex === row.columns.length - 1}
                    moveBackTitle="Move column left"
                    moveForwardTitle="Move column right"
                    moveBackIcon={<ArrowLeft size={15} />}
                    moveForwardIcon={<ArrowRight size={15} />}
                    onPreview={() => {
                      const liveEl = document.getElementById(`editable-${col.id}`);
                      const liveCol: Column =
                        liveEl && col.blocks === undefined
                          ? { ...col, content: cleanEditableHtml(liveEl.innerHTML) }
                          : col;
                      setPreviewingRow({ id: `preview-${col.id}`, columns: [{ ...liveCol, width: 100 }] });
                    }}
                    backgroundColor={col.backgroundColor}
                    onBackgroundColorChange={(color) => updateColBackground(row.id, col.id, color)}
                    borderRadius={col.borderRadius}
                    onBorderRadiusChange={(radius) => updateColRadius(row.id, col.id, radius)}
                    borderWidth={col.borderWidth}
                    onBorderWidthChange={(borderWidth) => updateColBorderWidth(row.id, col.id, borderWidth)}
                    borderColor={col.borderColor}
                    onBorderColorChange={(borderColor) => updateColBorderColor(row.id, col.id, borderColor)}
                    padding={col.padding}
                    onPaddingChange={(padding) => updateColPadding(row.id, col.id, padding)}
                    margin={col.margin}
                    onMarginChange={(margin) => updateColMargin(row.id, col.id, margin)}
                    widthControl={
                      row.columns.length > 1 ? (
                        <ColumnWidthInput width={col.width} onUpdate={(val) => updateColWidth(row.id, col.id, val)} />
                      ) : undefined
                    }
                    extraActions={
                      col.blocks === undefined ? (
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => toggleManualToolbar(col.id)}
                          className={`p-1.5 rounded-lg transition-colors ${manualToolbarAnchor === col.id ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
                          title="Formatting tools"
                        >
                          <TypeIcon size={15} />
                        </button>
                      ) : undefined
                    }
                    onDelete={row.columns.length > 1 ? () => deleteColumn(row.id, col.id) : undefined}
                    deleteTitle="Remove this column (the rest of the layout stays, remaining columns resize to fill the row)"
                  />

                  {/* Content: block mode (Elementor-style stack of
                      independent elements) for any column created going
                      forward, or the legacy single rich-text area for a
                      column loaded from an article saved before this
                      existed — `col.blocks` is simply absent for those, so
                      they keep rendering exactly as they always have. */}
                  {col.blocks !== undefined ? (
                    renderBlockColumn(row, col)
                  ) : (
                    <div className="relative">
                      <div
                        id={`editable-${col.id}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => handleFocus(col.id)}
                        onBlur={(e) => handleEditableBlur(col.id, e)}
                        onKeyUp={saveSelection}
                        onMouseUp={saveSelection}
                        onMouseDown={(e) => handleEditableMouseDown(e, col.id)}
                        onMouseOver={handleEditableMouseOver}
                        dangerouslySetInnerHTML={{ __html: col.content }}
                        className={`focus:outline-none prose max-w-none text-sm transition-colors rounded-md -mx-2 px-2 py-1 ${
                          // Only tinted (no border/ring of its own) — the row this
                          // column belongs to already shows the "active section"
                          // highlight, so giving the column a second, separate
                          // ring on top of it just looked like a box nested
                          // inside a box.
                          activeColId === col.id ? "bg-white/60" : ""
                        }`}
                        style={{ minHeight: "60px" }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          );
        })}

        {rows.length === 0 && (
          <div className="text-center text-gray-400 py-16">
            Click 'Add Layout' above to start writing.
          </div>
        )}

        {/* Same "Add Layout" action as the toolbar button up top, repeated
            here so adding another section doesn't mean scrolling all the way
            back up every time — the natural place to add the next section is
            right after the last one. */}
        {rows.length > 0 && (
          <div className="pt-2 pb-4">
            <button
              type="button"
              onClick={() => setShowLayoutModal(true)}
              className="w-full px-3 py-3 border-2 border-dashed border-gray-200 hover:border-spirit-400 hover:bg-spirit-50 text-gray-500 hover:text-spirit-700 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-colors"
            >
              <Layout size={18} /> Add Layout
            </button>
          </div>
        )}
      </div>

      <div className="bg-gray-50 px-4 py-2 text-xs text-gray-500 border-t border-gray-200 flex justify-between">
        <span>
          Tip: Highlight text to format. Click 'Image' or 'Video' to insert
          media. Click an image, or hover a video, to view/change its URL,
          remove it, or drag the corner handle to resize it live.
        </span>
        <span>{rows.length} layout block{rows.length === 1 ? "" : "s"}</span>
      </div>

      {/* --- POPUP: LAYOUT SELECTION --- */}
      {/* --- POPUP: BLOCK TYPE PICKER (Elementor-style "+ Add Element") --- */}
      {blockPickerFor && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]"
          onClick={() => setBlockPickerFor(null)}
        >
          <div
            className="relative bg-white rounded-xl shadow-2xl border border-gray-200 p-2 w-fit max-w-[95vw] animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setBlockPickerFor(null)}
              title="Close"
              className="group absolute -top-3 -right-3 w-6 h-6 rounded-full bg-white border border-gray-300 shadow-md flex items-center justify-center text-gray-400 hover:border-spirit-800 hover:bg-spirit-800 hover:text-white transition-colors"
            >
              <X size={14} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
            </button>
            <div className="flex flex-row gap-1 overflow-x-auto">
              {BLOCK_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => handlePickBlockType(opt.type)}
                  className="group flex flex-col items-center gap-1 p-2 w-16 shrink-0 rounded-xl border border-gray-200 hover:border-spirit-800 hover:bg-spirit-800 transition-colors text-gray-600 hover:text-white"
                >
                  <span className="shrink-0 transition-transform duration-200 group-hover:scale-150">{opt.icon}</span>
                  <span className="text-xs font-bold">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showLayoutModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-96 animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center">
                <Layout size={18} className="mr-2 text-spirit-600" /> Select
                Columns
              </h3>
              <button
                type="button"
                onClick={() => setShowLayoutModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => addRow(1)}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="w-full h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                <span className="text-xs font-bold text-gray-600">
                  1 Column
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(2)}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-1/2 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-1/2 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  2 Columns
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(3)}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-1/3 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-1/3 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-1/3 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  3 Columns
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(4)}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-1/4 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-1/4 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-1/4 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-1/4 h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  4 Columns
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(2, [30, 70])}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-[30%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-[70%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  30% / 70%
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(2, [70, 30])}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-[70%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-[30%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  70% / 30%
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(2, [40, 60])}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-[40%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-[60%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  40% / 60%
                </span>
              </button>
              <button
                type="button"
                onClick={() => addRow(2, [60, 40])}
                className="border border-gray-200 rounded-lg p-4 hover:bg-spirit-50 hover:border-spirit-300 transition flex flex-col items-center gap-2 group"
              >
                <div className="flex gap-1 w-full">
                  <div className="w-[60%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                  <div className="w-[40%] h-8 bg-gray-200 rounded group-hover:bg-spirit-200 border border-gray-300"></div>
                </div>
                <span className="text-xs font-bold text-gray-600">
                  60% / 40%
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP: MEDIA INSERTION --- */}
      {showMediaModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div
            className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-96 animate-fade-in"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-gray-800 flex items-center capitalize">
                {mediaType === "image" ? (
                  <ImageIcon size={18} className="mr-2 text-spirit-600" />
                ) : (
                  <Video size={18} className="mr-2 text-spirit-600" />
                )}
                Insert {mediaType}
              </h3>
              <button
                type="button"
                onClick={() => {
                  blockInsertTarget.current = null;
                  setShowMediaModal(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex mb-6 bg-gray-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMediaTab("upload")}
                className={`flex-1 py-2 text-sm font-bold rounded-md flex items-center justify-center gap-2 transition ${mediaTab === "upload" ? "bg-white text-spirit-700 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
              >
                <Monitor size={14} /> Upload
              </button>
              <button
                type="button"
                onClick={() => setMediaTab("url")}
                className={`flex-1 py-2 text-sm font-bold rounded-md flex items-center justify-center gap-2 transition ${mediaTab === "url" ? "bg-white text-spirit-700 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
              >
                <LinkIcon size={14} /> Link
              </button>
            </div>

            {/* Content */}
            <div className="mb-6">
              {mediaTab === "upload" ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition relative">
                  <input
                    type="file"
                    accept={mediaType === "image" ? "image/*" : "video/*"}
                    onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  {mediaFile ? (
                    <div className="text-center">
                      <Check className="w-8 h-8 text-green-500 mx-auto mb-2" />
                      <p className="text-sm font-bold text-gray-700 truncate max-w-[200px]">
                        {mediaFile.name}
                      </p>
                      <p className="text-xs text-green-600 mt-1">
                        Ready to insert
                      </p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <CloudUpload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm font-bold text-gray-700">
                        Click to Browse
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Select from computer
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  {mediaType === "video" && (
                    <div className="mb-4">
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                        Platform
                      </label>
                      <div className="flex gap-2">
                        {VIDEO_PLATFORMS.map((p) => {
                          const Icon = p.icon;
                          const active = videoPlatform === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              title={p.label}
                              onClick={() => {
                                setVideoPlatform(p.id);
                                if (p.defaultOrientation) setVideoOrientation(p.defaultOrientation);
                                setVideoUrlError(null);
                              }}
                              className={`flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 transition ${
                                active
                                  ? p.accent
                                  : "bg-white border-gray-200 text-gray-600 hover:border-spirit-400"
                              }`}
                            >
                              <Icon size={18} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {mediaType === "video" &&
                    VIDEO_PLATFORMS.find((p) => p.id === videoPlatform)?.defaultOrientation && (
                      <div className="mb-4">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                          Display Size
                        </label>
                        <div className="flex gap-2">
                          {ORIENTATION_OPTIONS.map((o) => {
                            const Icon = o.icon;
                            const active = videoOrientation === o.id;
                            return (
                              <button
                                key={o.id}
                                type="button"
                                title={o.label}
                                onClick={() => setVideoOrientation(o.id)}
                                className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold transition ${
                                  active
                                    ? "bg-spirit-600 border-spirit-600 text-white"
                                    : "bg-white border-gray-200 text-gray-600 hover:border-spirit-400"
                                }`}
                              >
                                <Icon size={16} />
                                {o.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                    {mediaType === "video"
                      ? videoPlatform === "embed"
                        ? "Embed Code"
                        : `${VIDEO_PLATFORMS.find((p) => p.id === videoPlatform)?.label} URL`
                      : "Image URL"}
                  </label>
                  {mediaType === "video" && videoPlatform === "embed" ? (
                    <textarea
                      value={mediaUrl}
                      onChange={(e) => {
                        setMediaUrl(e.target.value);
                        setVideoUrlError(null);
                      }}
                      rows={5}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-xs font-mono ${
                        videoUrlError ? "border-red-400" : "border-gray-300"
                      }`}
                      placeholder={VIDEO_PLATFORMS.find((p) => p.id === "embed")?.placeholder}
                    />
                  ) : (
                    <input
                      type="text"
                      value={mediaUrl}
                      onChange={(e) => {
                        setMediaUrl(e.target.value);
                        setVideoUrlError(null);
                      }}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm ${
                        videoUrlError ? "border-red-400" : "border-gray-300"
                      }`}
                      placeholder={
                        mediaType === "video"
                          ? VIDEO_PLATFORMS.find((p) => p.id === videoPlatform)?.placeholder
                          : "https://..."
                      }
                    />
                  )}
                  {mediaType === "video" && videoUrlError && (
                    <p className="text-[11px] text-red-500 mt-1.5 flex items-center gap-1">
                      <AlertCircle size={12} className="shrink-0" /> {videoUrlError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleMediaSubmit}
              disabled={mediaTab === "upload" ? !mediaFile : !mediaUrl}
              className="w-full bg-spirit-600 text-white font-bold py-2.5 rounded-lg hover:bg-spirit-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Insert {mediaType}
            </button>
          </div>
        </div>
      )}

      {/* --- POPUP: PRODUCT INSERTION --- */}
      {showProductModal && (() => {
        const categories = Array.from(
          new Set(products.map((p) => p.category).filter(Boolean)),
        ).sort();
        const filteredProducts =
          productCategoryFilter === "All"
            ? products
            : products.filter((p) => p.category === productCategoryFilter);

        return (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-[500px] animate-fade-in max-h-[80vh] flex flex-col">
              <div className="flex justify-between items-center mb-4 shrink-0">
                <h3 className="font-bold text-gray-800 flex items-center">
                  <ShoppingBag size={18} className="mr-2 text-spirit-600" />
                  Select Product
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    blockInsertTarget.current = null;
                    setShowProductModal(false);
                    setProductCategoryFilter("All");
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>

              {categories.length > 0 && (
                <div className="mb-4 shrink-0">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    Filter by Category
                  </label>
                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                  >
                    <option value="All">All Categories ({products.length})</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat} ({products.filter((p) => p.category === cat).length})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="overflow-y-auto space-y-3 flex-1">
                {products.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500">
                      No products available. Add some in the Products tab first.
                    </p>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500">
                      No products in this category.
                    </p>
                  </div>
                ) : (
                  filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => insertProduct(product)}
                      className="flex items-center gap-4 p-3 border border-gray-200 rounded-xl hover:border-spirit-400 hover:bg-spirit-50 cursor-pointer transition-colors"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                      />
                      <div className="flex-1">
                        <div className="font-bold text-sm text-gray-800">
                          {product.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatPrice(product.price, product.currency)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* --- POPUP: FAQ INSERTION --- */}
      {showFaqModal && (() => {
        const canInsert =
          selectedFaqIds.length > 0 ||
          inlineFaqItems.some((f) => f.question.trim() && f.answer.trim());
        const closeModal = () => {
          blockInsertTarget.current = null;
          setShowFaqModal(false);
          setSelectedFaqIds([]);
          setInlineFaqItems([]);
          setFaqStyle({ textColor: "#0b4d45", bgColor: "#ffffff", fontFamily: "", fontSize: "" });
        };
        return (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-[520px] animate-fade-in max-h-[80vh] flex flex-col">
              <div className="flex justify-between items-center mb-4 shrink-0">
                <h3 className="font-bold text-gray-800 flex items-center">
                  <HelpCircle size={18} className="mr-2 text-spirit-600" />
                  Add FAQs
                </h3>
                <button type="button" onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 space-y-5 pr-1">
                {/* Pick from existing, admin-managed FAQs */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    Pick from Existing FAQs
                  </label>
                  {adminFaqs.length === 0 ? (
                    <p className="text-xs text-gray-400 italic py-2">
                      No FAQs have been added in the admin's FAQs tab yet — write one for this post below instead.
                    </p>
                  ) : (
                    <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-xl p-2 space-y-0.5">
                      {adminFaqs.map((f) => (
                        <label
                          key={f.id}
                          className="flex items-start gap-2 px-2 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedFaqIds.includes(f.id)}
                            onChange={() =>
                              setSelectedFaqIds((prev) =>
                                prev.includes(f.id) ? prev.filter((id) => id !== f.id) : [...prev, f.id],
                              )
                            }
                            className="w-3.5 h-3.5 mt-0.5 rounded text-spirit-600 focus:ring-spirit-500 shrink-0"
                          />
                          <span className="text-xs font-semibold text-gray-700">{f.question}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Write new, ad-hoc question(s) — specific to this post only, not saved to the FAQs admin list */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase">
                      Or Write New Question(s) for This Post
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setInlineFaqItems((prev) => [
                          ...prev,
                          { id: `inline-${Date.now()}`, question: "", answer: "" },
                        ])
                      }
                      className="text-[11px] font-bold text-spirit-700 hover:text-spirit-900 flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Question
                    </button>
                  </div>

                  {inlineFaqItems.length > 0 && (
                    <div className="space-y-3">
                      {inlineFaqItems.map((item, idx) => (
                        <div key={item.id} className="border border-gray-200 rounded-xl p-3 relative">
                          <button
                            type="button"
                            onClick={() =>
                              setInlineFaqItems((prev) => prev.filter((f) => f.id !== item.id))
                            }
                            className="absolute top-2 right-2 text-gray-300 hover:text-red-500"
                            title="Remove"
                          >
                            <X size={14} />
                          </button>
                          <input
                            type="text"
                            value={item.question}
                            onChange={(e) =>
                              setInlineFaqItems((prev) =>
                                prev.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f)),
                              )
                            }
                            placeholder="Question"
                            className="w-full px-2.5 py-1.5 text-sm font-semibold border border-gray-200 rounded-lg mb-2 focus:ring-2 focus:ring-spirit-500 outline-none"
                          />
                          <textarea
                            rows={2}
                            value={item.answer}
                            onChange={(e) =>
                              setInlineFaqItems((prev) =>
                                prev.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f)),
                              )
                            }
                            placeholder="Answer"
                            className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-spirit-500 outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Styling — baked into the saved HTML as inline styles
                    (see buildFaqBlockHtml), so it travels with this block
                    wherever it's rendered rather than depending on a
                    stylesheet rule being present. */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    Styling
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Text Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={faqStyle.textColor}
                          onChange={(e) => setFaqStyle((s) => ({ ...s, textColor: e.target.value }))}
                          className="w-9 h-9 border-0 p-0 rounded cursor-pointer shrink-0"
                        />
                        <span className="text-xs text-gray-600 font-mono">{faqStyle.textColor}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Background Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={faqStyle.bgColor}
                          onChange={(e) => setFaqStyle((s) => ({ ...s, bgColor: e.target.value }))}
                          className="w-9 h-9 border-0 p-0 rounded cursor-pointer shrink-0"
                        />
                        <span className="text-xs text-gray-600 font-mono">{faqStyle.bgColor}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Font Family
                      </label>
                      <select
                        value={faqStyle.fontFamily}
                        onChange={(e) => setFaqStyle((s) => ({ ...s, fontFamily: e.target.value }))}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="">Default</option>
                        {FONT_FAMILY_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Font Size
                      </label>
                      <select
                        value={faqStyle.fontSize}
                        onChange={(e) => setFaqStyle((s) => ({ ...s, fontSize: e.target.value }))}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="">Default</option>
                        {[12, 13, 14, 16, 18, 20, 24, 28].map((size) => (
                          <option key={size} value={`${size}px`}>
                            {size}px
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 mt-2 border-t border-gray-100 shrink-0">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={insertFaqBlock}
                  disabled={!canInsert}
                  className="bg-spirit-900 hover:bg-spirit-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs px-5 py-2 rounded-lg shadow-sm transition"
                >
                  Insert FAQ{(selectedFaqIds.length + inlineFaqItems.length) > 1 ? "s" : ""}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* --- POPUP: BLOG POSTS BLOCK --- */}
      {showBlogPostsModal && (() => {
        const canInsert =
          blogPostsMode === "manual" ? selectedBlogPostIds.length > 0 : !!blogPostsCategory;
        const closeModal = () => {
          blockInsertTarget.current = null;
          setShowBlogPostsModal(false);
          setSelectedBlogPostIds([]);
          setBlogPostsCategory("");
          setBlogPostsMode("category");
        };
        return (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-[480px] animate-fade-in max-h-[80vh] flex flex-col">
              <div className="flex justify-between items-center mb-4 shrink-0">
                <h3 className="font-bold text-gray-800 flex items-center">
                  <Newspaper size={18} className="mr-2 text-spirit-600" />
                  Add Blog Posts
                </h3>
                <button type="button" onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 space-y-4 pr-1">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBlogPostsMode("category")}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      blogPostsMode === "category"
                        ? "bg-spirit-900 text-white"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                  >
                    By Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlogPostsMode("manual")}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      blogPostsMode === "manual"
                        ? "bg-spirit-900 text-white"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                  >
                    Hand-Pick Posts
                  </button>
                </div>

                {blogPostsMode === "category" ? (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Category
                    </label>
                    {blogCategories.length === 0 ? (
                      <p className="text-xs text-gray-400 italic py-2">
                        No blog categories exist yet — add one from Admin &gt; Blog &gt; Categories first.
                      </p>
                    ) : (
                      <select
                        value={blogPostsCategory}
                        onChange={(e) => setBlogPostsCategory(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="">Select a category...</option>
                        {blogCategories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    )}
                    <p className="text-[11px] text-gray-400 mt-1.5">
                      Inserts every published post in this category, newest first, as a row of cards.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                      Pick Posts ({selectedBlogPostIds.length} selected)
                    </label>
                    {publishedPosts.length === 0 ? (
                      <p className="text-xs text-gray-400 italic py-2">No published posts yet.</p>
                    ) : (
                      <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-xl p-2 space-y-0.5">
                        {publishedPosts.map((p) => (
                          <label
                            key={p.id}
                            className="flex items-start gap-2 px-2 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedBlogPostIds.includes(p.id)}
                              onChange={() =>
                                setSelectedBlogPostIds((prev) =>
                                  prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id],
                                )
                              }
                              className="w-3.5 h-3.5 mt-0.5 rounded text-spirit-600 focus:ring-spirit-500 shrink-0"
                            />
                            <span className="text-xs font-semibold text-gray-700">{p.title}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 mt-2 border-t border-gray-100 shrink-0">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={insertBlogPostsBlock}
                  disabled={!canInsert}
                  className="bg-spirit-900 hover:bg-spirit-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs px-5 py-2 rounded-lg shadow-sm transition"
                >
                  Insert Blog Posts
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* --- POPUP: BUTTON INSERTION --- */}
      {showButtonModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-[440px] max-h-[85vh] overflow-y-auto animate-fade-in flex flex-col">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <h3 className="font-bold text-gray-800 flex items-center">
                <MousePointerClick size={18} className="mr-2 text-spirit-600" />
                Add Button
              </h3>
              <button
                type="button"
                onClick={() => {
                  blockInsertTarget.current = null;
                  setShowButtonModal(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Button Text</label>
                <input
                  type="text"
                  value={btnText}
                  onChange={(e) => setBtnText(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                  placeholder="e.g. Click Here"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Link URL</label>
                <input
                  type="text"
                  value={btnLink}
                  onChange={(e) => setBtnLink(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Button Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={btnColor}
                    onChange={(e) => setBtnColor(e.target.value)}
                    className="w-10 h-10 border-0 p-0 rounded cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 font-mono">{btnColor}</span>
                </div>
              </div>

              {/* Alignment */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Alignment</label>
                <div className="flex items-center gap-1.5">
                  {([
                    { key: "left", icon: <AlignLeft size={16} /> },
                    { key: "center", icon: <AlignCenter size={16} /> },
                    { key: "right", icon: <AlignRight size={16} /> },
                  ] as { key: NonNullable<ButtonBlock["align"]>; icon: React.ReactNode }[]).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setBtnAlign(opt.key)}
                      className={`flex-1 flex items-center justify-center py-2 rounded-lg border transition-colors ${
                        btnAlign === opt.key
                          ? "bg-spirit-600 border-spirit-600 text-white"
                          : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      {opt.icon}
                    </button>
                  ))}
                </div>
              </div>

              {/* Button size + Font size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Button Size</label>
                  <select
                    value={btnSize}
                    onChange={(e) => setBtnSize(e.target.value as NonNullable<ButtonBlock["size"]>)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm bg-white"
                  >
                    <option value="sm">Small</option>
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Font Size</label>
                  <select
                    value={btnFontSize}
                    onChange={(e) => setBtnFontSize(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm bg-white"
                  >
                    {BUTTON_FONT_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={`${size}px`}>
                        {size}px
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Font style */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Font Style</label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBtnFontWeight(btnFontWeight === "bold" ? "normal" : "bold")}
                    className={`flex-1 py-2 rounded-lg border font-bold text-sm transition-colors ${
                      btnFontWeight === "bold"
                        ? "bg-spirit-600 border-spirit-600 text-white"
                        : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    Bold
                  </button>
                  <button
                    type="button"
                    onClick={() => setBtnFontStyle(btnFontStyle === "italic" ? "normal" : "italic")}
                    className={`flex-1 py-2 rounded-lg border italic text-sm transition-colors ${
                      btnFontStyle === "italic"
                        ? "bg-spirit-600 border-spirit-600 text-white"
                        : "bg-white border-gray-300 text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    Italic
                  </button>
                </div>
              </div>

              {/* Live preview */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Preview</label>
                <div
                  className="bg-gray-50 border border-dashed border-gray-300 rounded-lg p-4"
                  style={{ textAlign: BUTTON_ALIGN_TEXT[btnAlign] }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      padding: BUTTON_SIZE_PADDING[btnSize],
                      backgroundColor: btnColor || "#0f4c3a",
                      color: "#ffffff",
                      borderRadius: 8,
                      fontWeight: btnFontWeight,
                      fontStyle: btnFontStyle,
                      fontSize: btnFontSize,
                    }}
                  >
                    {btnText || "Click Here"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={insertButtonHTML}
                disabled={!btnText || !btnLink}
                className="w-full mt-2 bg-spirit-600 text-white font-bold py-2.5 rounded-lg hover:bg-spirit-700 transition disabled:opacity-50"
              >
                Insert Button
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP: INSERT LINK --- */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-96 animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center">
                <Link2 size={18} className="mr-2 text-spirit-600" />
                Insert Link
              </h3>
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
              URL
            </label>
            <input
              type="text"
              autoFocus
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  insertLink();
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm mb-4"
              placeholder="https://..."
            />
            <p className="text-xs text-gray-500 mb-4">
              If you selected text first, it becomes the link's label.
              Otherwise the URL itself is inserted as the link text.
            </p>

            <button
              type="button"
              onClick={insertLink}
              disabled={!linkUrl.trim()}
              className="w-full bg-spirit-600 text-white font-bold py-2.5 rounded-lg hover:bg-spirit-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Insert Link
            </button>
          </div>
        </div>
      )}

      {/* --- POPUP: VIEW HTML SOURCE --- */}
      {showSourceModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-[560px] max-w-[95vw] animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center">
                <Code2 size={18} className="mr-2 text-spirit-600" />
                HTML Source
              </h3>
              <button
                type="button"
                onClick={() => setShowSourceModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <textarea
              value={sourceValue}
              onChange={(e) => setSourceValue(e.target.value)}
              rows={14}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-xs font-mono mb-4 resize-y"
              spellCheck={false}
            />

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSourceModal(false)}
                className="px-5 py-2.5 rounded-lg border border-gray-300 text-sm font-bold text-gray-500 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applySource}
                className="bg-spirit-600 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-spirit-700 transition text-sm"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP: CHANGE IMAGE URL --- */}
      {showImageUrlEdit && editingImage && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-96 animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center">
                <LinkIcon size={18} className="mr-2 text-spirit-600" />
                Change Image URL
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowImageUrlEdit(false);
                  setEditingImage(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
              Image URL
            </label>
            <input
              type="text"
              value={editImgUrlValue}
              onChange={(e) => setEditImgUrlValue(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm mb-4"
              placeholder="https://..."
            />

            {editImgUrlValue && (
              <img
                src={editImgUrlValue}
                alt="Preview"
                className="w-full h-32 object-contain rounded-lg border border-gray-200 bg-gray-50 mb-4"
              />
            )}

            <button
              type="button"
              onClick={applyImageUrlChange}
              disabled={!editImgUrlValue.trim()}
              className="w-full bg-spirit-600 text-white font-bold py-2.5 rounded-lg hover:bg-spirit-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Update Image
            </button>
          </div>
        </div>
      )}

      {/* --- POPUP: CHANGE VIDEO URL --- */}
      {showVideoUrlEdit && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 w-96 animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center">
                <LinkIcon size={18} className="mr-2 text-spirit-600" />
                Change Video URL
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowVideoUrlEdit(false);
                  editingVideoRef.current = null;
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                Platform
              </label>
              <div className="flex gap-2">
                {VIDEO_PLATFORMS.map((p) => {
                  const Icon = p.icon;
                  const active = editVideoPlatform === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      title={p.label}
                      onClick={() => {
                        setEditVideoPlatform(p.id);
                        if (p.defaultOrientation) setEditVideoOrientation(p.defaultOrientation);
                        setEditVideoUrlError(null);
                      }}
                      className={`flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 transition ${
                        active
                          ? p.accent
                          : "bg-white border-gray-200 text-gray-600 hover:border-spirit-400"
                      }`}
                    >
                      <Icon size={18} />
                    </button>
                  );
                })}
              </div>
            </div>

            {VIDEO_PLATFORMS.find((p) => p.id === editVideoPlatform)?.defaultOrientation && (
              <div className="mb-4">
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Display Size
                </label>
                <div className="flex gap-2">
                  {ORIENTATION_OPTIONS.map((o) => {
                    const Icon = o.icon;
                    const active = editVideoOrientation === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        title={o.label}
                        onClick={() => setEditVideoOrientation(o.id)}
                        className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-lg border text-[10px] font-semibold transition ${
                          active
                            ? "bg-spirit-600 border-spirit-600 text-white"
                            : "bg-white border-gray-200 text-gray-600 hover:border-spirit-400"
                        }`}
                      >
                        <Icon size={16} />
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
              {editVideoPlatform === "embed"
                ? "Embed Code"
                : `${VIDEO_PLATFORMS.find((p) => p.id === editVideoPlatform)?.label} URL`}
            </label>
            {editVideoPlatform === "embed" ? (
              <textarea
                value={editVideoUrlValue}
                onChange={(e) => {
                  setEditVideoUrlValue(e.target.value);
                  setEditVideoUrlError(null);
                }}
                rows={5}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-xs font-mono mb-1 ${
                  editVideoUrlError ? "border-red-400" : "border-gray-300"
                }`}
                placeholder={VIDEO_PLATFORMS.find((p) => p.id === "embed")?.placeholder}
              />
            ) : (
              <input
                type="text"
                value={editVideoUrlValue}
                onChange={(e) => {
                  setEditVideoUrlValue(e.target.value);
                  setEditVideoUrlError(null);
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-spirit-500 outline-none text-sm mb-1 ${
                  editVideoUrlError ? "border-red-400" : "border-gray-300"
                }`}
                placeholder={VIDEO_PLATFORMS.find((p) => p.id === editVideoPlatform)?.placeholder}
              />
            )}
            {editVideoUrlError ? (
              <p className="text-[11px] text-red-500 mb-4 flex items-center gap-1">
                <AlertCircle size={12} className="shrink-0" /> {editVideoUrlError}
              </p>
            ) : (
              <p className="text-[11px] text-gray-400 mb-4">
                {editVideoPlatform === "embed"
                  ? 'Paste the exact code from the platform\'s "Embed" / "Copy embed code" option.'
                  : `Paste the link exactly as it appears when you share the video from ${VIDEO_PLATFORMS.find((p) => p.id === editVideoPlatform)?.label}.`}
              </p>
            )}

            <button
              type="button"
              onClick={applyVideoUrlChange}
              disabled={!editVideoUrlValue.trim()}
              className="w-full bg-spirit-600 text-white font-bold py-2.5 rounded-lg hover:bg-spirit-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Update Video
            </button>
          </div>
        </div>
      )}

      {/* --- POPUP: VIEW & ADJUST IMAGE (pan / zoom, like the cover image) --- */}
      {showImageAdjust && adjustingImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={cancelNewImageInsert}
        >
          <div
            className="bg-white rounded-xl shadow-2xl p-5 max-w-[95vw] max-h-[95vh] overflow-auto flex flex-col gap-4 w-[560px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-sm flex items-center">
                <ZoomIn size={16} className="mr-2 text-spirit-600" />
                {isNewImageInsert ? "Select the view area of your picture" : "Adjust image"}
              </h3>
              <button
                type="button"
                onClick={cancelNewImageInsert}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            {isNewImageInsert && (
              <p className="text-xs text-gray-500 -mt-2">
                Every image defaults to the same standard box so images line
                up across columns — drag and zoom to pick what shows, or just
                click Add Image to use the centered default. You can still
                resize it bigger afterward.
              </p>
            )}

            <div className="flex gap-2 flex-wrap">
              {[
                { label: "Original", value: adjustNaturalAspect ?? 16 / 9 },
                { label: "Standard", value: DEFAULT_IMAGE_ASPECT },
                { label: "Square", value: 1 },
                { label: "Landscape", value: 16 / 9 },
                { label: "Portrait", value: 4 / 5 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setAdjustAspect(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    Math.abs(adjustAspect - opt.value) < 0.01
                      ? "bg-spirit-600 border-spirit-600 text-white"
                      : "bg-white border-gray-300 text-gray-600 hover:border-spirit-400"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative bg-gray-900 rounded-lg overflow-hidden" style={{ width: "100%", height: 340 }}>
              <Cropper
                image={adjustingImage.src}
                crop={adjustCropPos}
                zoom={adjustZoom}
                aspect={adjustAspect}
                onCropChange={setAdjustCropPos}
                onZoomChange={setAdjustZoom}
                onCropComplete={(area) => setAdjustPendingCrop(area)}
                onMediaLoaded={(size) => setAdjustNaturalAspect(size.naturalWidth / size.naturalHeight)}
                initialCroppedAreaPercentages={adjustInitialSnapshot}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                Zoom
              </label>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={adjustZoom}
                onChange={(e) => setAdjustZoom(Number(e.target.value))}
                className="w-full accent-spirit-600"
              />
            </div>

            <p className="text-[11px] text-gray-400">
              Drag the image to position it and use the slider to zoom in,
              just like on the cover image.
            </p>

            <div className="flex items-center justify-between gap-3 pt-1 border-t border-gray-100">
              <button
                type="button"
                onClick={
                  isNewImageInsert
                    ? () => {
                        setAdjustZoom(1);
                        setAdjustCropPos({ x: 0, y: 0 });
                        setAdjustPendingCrop(null);
                      }
                    : resetImageAdjust
                }
                className="text-xs text-gray-500 hover:text-red-500 font-bold transition"
              >
                {isNewImageInsert ? "Reset view" : "Reset to default"}
              </button>
              <button
                type="button"
                onClick={isNewImageInsert ? applyNewImageInsert : applyImageAdjust}
                className="bg-spirit-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-spirit-700 transition text-sm"
              >
                {isNewImageInsert ? "Add Image" : "Apply"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- POPUP: SECTION PREVIEW (review alignment/styling for just this layout) --- */}
      {previewingRow && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewingRow(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
              <h3 className="font-bold text-gray-800 flex items-center">
                <Eye size={18} className="mr-2 text-spirit-600" />
                Section Preview
              </h3>
              <button
                type="button"
                onClick={() => setPreviewingRow(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={22} />
              </button>
            </div>
            <div className="p-8 overflow-y-auto">
              <BlogContentRenderer
                content={JSON.stringify({ version: 1, rows: [previewingRow] })}
              />
            </div>
          </div>
        </div>
      )}

      {/* --- TOAST: resize hit the column's width limit --- */}
      {resizeWarning && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100000] bg-gray-900 text-white text-xs font-bold px-4 py-3 rounded-lg shadow-xl flex items-center gap-2.5 max-w-sm animate-fade-in pointer-events-none">
          <AlertTriangle size={16} className="text-amber-400 shrink-0" />
          {resizeWarning}
        </div>
      )}

      {/* --- FLOATING TOOLBAR: follows the current text selection in any
           section, and can also be pinned open (the per-section "Format"
           icon) without a selection at all — either way, every tool is
           reachable without scrolling back up to the fixed toolbar --- */}
      {bubbleToolbar && (
        <div
          // No separate "relative" class needed for the close button below —
          // `fixed` already establishes its own positioning context for an
          // `absolute` child. Adding "relative" here previously *overrode*
          // "fixed" back to `position: relative` (same CSS specificity, and
          // Tailwind's generated stylesheet happens to place .relative after
          // .fixed) — silently turning the toolbar from viewport-anchored
          // into normal-flow-positioned, so "top: Npx" was being measured
          // from wherever it happened to fall in the page's scrolled
          // document flow instead of from the viewport. That's what made it
          // render far down the page, only visible after scrolling.
          // No overflow-x-auto here even though a single row this wide could
          // in principle need it on a narrow window — overflow-x other than
          // "visible" forces overflow-y to clip too, which would cut off the
          // Format/Font/Size dropdown panels that pop open *below* their
          // triggers. Admin is desktop-oriented, so a wide single row is an
          // acceptable tradeoff for keeping those dropdowns intact.
          className="fixed z-[100000] flex flex-nowrap items-center gap-1 bg-white rounded-2xl shadow-xl border border-gray-200 pl-1.5 pr-7 py-1.5 animate-fade-in"
          style={{ top: bubbleToolbar.top, left: bubbleToolbar.left, transform: "translateX(-50%)" }}
          // Mousedown anywhere on the bubble (not just its buttons) must not
          // steal focus from the editable column, or the selection it's
          // acting on disappears before a button's own handler runs.
          onMouseDown={(e) => e.preventDefault()}
        >
          {/* Drag handle — lets you move the toolbar off whatever it's
              covering instead of fighting with it to see the content
              underneath. */}
          <div
            onMouseDown={startToolbarDrag}
            title="Drag to move"
            className="flex items-center self-stretch px-0.5 -ml-1 mr-0.5 shrink-0 cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 transition-colors"
          >
            <GripVertical size={14} />
          </div>

          {/* Always-visible close button (top-right) — the toolbar no longer
              hides itself on scroll (see the reposition-on-scroll effect
              above), so this is the one reliable way to dismiss it now. */}
          <button
            type="button"
            title="Close"
            onMouseDown={(e) => {
              // Deliberately NOT preventDefault here (unlike every other
              // button in this toolbar) and stopping it from reaching the
              // container's own preventDefault-everything handler above —
              // closing is the one action that doesn't need to preserve a
              // selection, and letting the browser's normal focus-shift
              // happen turns out to matter: skipping it left contenteditable
              // text-selection in a state where the *next* drag-to-select
              // silently did nothing until some unrelated plain click reset
              // it, which looked like "the toolbar only ever shows up once".
              e.stopPropagation();
              closeFloatingToolbar();
            }}
            className="absolute top-1.5 right-1.5 p-1 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X size={14} />
          </button>

          <div className="shrink-0">
            <ToolbarDropdown
              title="Paragraph Format"
              widthClass="w-36"
              label={
                <>
                  <TypeIcon size={13} className="text-gray-500" /> Format
                </>
              }
              onSelect={(value) => {
                execCmd("formatBlock", value);
                requestAnimationFrame(updateBubbleToolbar);
              }}
              options={[
                { label: "Paragraph", value: "<p>" },
                { label: "Heading 1", value: "<h1>" },
                { label: "Heading 2", value: "<h2>" },
                { label: "Heading 3", value: "<h3>" },
                { label: "Heading 4", value: "<h4>" },
                { label: "Quote", value: "<blockquote>" },
              ]}
            />
          </div>

          <div className="shrink-0 border-r border-gray-100 pr-1">
            <ToolbarDropdown
              title="Font Family"
              widthClass="w-48"
              label={
                <span className="max-w-[90px] truncate inline-block align-middle" title={activeTextStyle.fontFamily || undefined}>
                  {activeTextStyle.fontFamily || "Font"}
                </span>
              }
              onSelect={(value) => {
                execCmd("fontName", value);
                requestAnimationFrame(updateBubbleToolbar);
              }}
              options={FONT_FAMILY_OPTIONS}
            />
          </div>

          <div className="flex items-center gap-0.5 border-r border-gray-100 pr-1 shrink-0">
            <button
              type="button"
              title="Bold"
              onMouseDown={(e) => onBubbleBtnClick(e, "bold")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.bold ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <Bold size={15} />
            </button>
            <button
              type="button"
              title="Italic"
              onMouseDown={(e) => onBubbleBtnClick(e, "italic")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.italic ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <Italic size={15} />
            </button>
            <button
              type="button"
              title="Underline"
              onMouseDown={(e) => onBubbleBtnClick(e, "underline")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.underline ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <Underline size={15} />
            </button>
            <button
              type="button"
              title="Strikethrough"
              onMouseDown={(e) => onBubbleBtnClick(e, "strikeThrough")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.strikeThrough ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <Strikethrough size={15} />
            </button>
          </div>

          <div className="flex items-center gap-0.5 border-r border-gray-100 pr-1 shrink-0">
            <button
              type="button"
              title="Align Left"
              onMouseDown={(e) => onBubbleBtnClick(e, "justifyLeft")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.justifyLeft ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <AlignLeft size={15} />
            </button>
            <button
              type="button"
              title="Align Center"
              onMouseDown={(e) => onBubbleBtnClick(e, "justifyCenter")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.justifyCenter ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <AlignCenter size={15} />
            </button>
            <button
              type="button"
              title="Align Right"
              onMouseDown={(e) => onBubbleBtnClick(e, "justifyRight")}
              className={`p-1.5 rounded-lg transition-colors ${activeFormats.justifyRight ? "bg-spirit-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}
            >
              <AlignRight size={15} />
            </button>
          </div>

          <div className="flex items-center gap-0.5 border-r border-gray-100 pr-1 shrink-0">
            <button
              type="button"
              title="Bulleted List"
              onMouseDown={(e) => onBubbleBtnClick(e, "insertUnorderedList")}
              className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <List size={15} />
            </button>
            <button
              type="button"
              title="Numbered List"
              onMouseDown={(e) => onBubbleBtnClick(e, "insertOrderedList")}
              className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <ListOrdered size={15} />
            </button>
          </div>

          <div className="shrink-0">
            <ToolbarDropdown
              title="Font Size"
              widthClass="w-20"
              label={<>{activeTextStyle.fontSize || "Size"}</>}
              onSelect={(value) => {
                applyFontSize(value);
                requestAnimationFrame(updateBubbleToolbar);
              }}
              options={[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 72].map(
                (size) => ({ label: String(size), value: `${size}px` }),
              )}
            />
          </div>

          <div className="shrink-0">
            <ToolbarColorPicker
              icon={<Palette size={15} />}
              title="Text Color"
              onSelect={(color) => {
                execCmd("foreColor", color);
                requestAnimationFrame(updateBubbleToolbar);
              }}
            />
          </div>

          <div className="shrink-0">
            <ToolbarColorPicker
              icon={<Highlighter size={15} />}
              title="Highlight Color"
              onSelect={(color) => {
                execCmd("hiliteColor", color);
                requestAnimationFrame(updateBubbleToolbar);
              }}
            />
          </div>

          <button
            type="button"
            title="Insert Link"
            onMouseDown={(e) => {
              e.preventDefault();
              openLinkModal();
            }}
            className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
          >
            <Link2 size={15} />
          </button>

          <button
            type="button"
            title="Clear Formatting"
            onMouseDown={(e) => onBubbleBtnClick(e, "removeFormat")}
            className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
          >
            <Eraser size={15} />
          </button>

        </div>
      )}
    </div>
  );
};

export default RichTextEditor;
