// Shared by the admin's RichTextEditor (editing) and BlogContentRenderer (public display)
// so a "button" content block renders identically in both places.
export type ButtonAlign = "left" | "center" | "right";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonFontWeight = "normal" | "bold";
export type ButtonFontStyle = "normal" | "italic";

// Font size is stored as a literal px string (e.g. "15px"), same convention as the
// main text editor's own font-size dropdown, rather than an abstract sm/md/lg scale.
export const BUTTON_FONT_SIZE_OPTIONS = [12, 13, 14, 15, 16, 18, 20, 21, 24, 28, 32];
export const DEFAULT_BUTTON_FONT_SIZE = "15px";

export const BUTTON_SIZE_PADDING: Record<ButtonSize, string> = {
  sm: "8px 16px",
  md: "12px 24px",
  lg: "16px 36px",
};

export const BUTTON_ALIGN_TEXT: Record<ButtonAlign, "left" | "center" | "right"> = {
  left: "left",
  center: "center",
  right: "right",
};
