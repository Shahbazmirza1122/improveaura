// Shared by the admin's RichTextEditor (editing) and BlogContentRenderer (public display),
// same reasoning as lib/buttonBlock.ts — one definition instead of two that can drift apart.

// Padding/margin/corner-radius all accept either an absolute px value or a value relative
// to the element's own box (%). Border-WIDTH is deliberately left out of this — CSS's
// border-width property only accepts <length> (plus the thin/medium/thick keywords), never
// a percentage, so offering "%" there would silently produce an invalid style the browser
// just drops.
export type SpacingUnit = "px" | "%";

// Independent per-side values, all sharing one unit (not one unit per side — a mixed-unit
// box, e.g. "12px 5%", is confusing with no real use case). Any side left unset reads as 0
// once the object exists at all (same convention as plain CSS shorthand), so padding/margin
// can be set uniformly ("link" all four sides) or edited one side at a time.
export interface BoxSpacing {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  unit?: SpacingUnit; // defaults to "px" when absent (keeps old saved posts rendering the same)
}

/** Turns a BoxSpacing into the plain CSS shorthand ("Tpx Rpx Bpx Lpx" or "T% R% B% L%"), or
 *  undefined when nothing's been set at all (so the caller's own default classes/styles stay
 *  in control). */
export const spacingToCss = (s?: BoxSpacing): string | undefined => {
  if (!s) return undefined;
  const u = s.unit ?? "px";
  return `${s.top ?? 0}${u} ${s.right ?? 0}${u} ${s.bottom ?? 0}${u} ${s.left ?? 0}${u}`;
};

// Same idea as BoxSpacing, but for the four corners a border-radius takes — kept as its own
// type since the CSS shorthand order (top-left, top-right, bottom-right, bottom-left) differs
// from the side order (top, right, bottom, left) that padding/margin/border-width use.
// border-radius DOES accept percentages (e.g. 50% for a circle/pill), unlike border-width.
export interface BoxCorners {
  topLeft?: number;
  topRight?: number;
  bottomRight?: number;
  bottomLeft?: number;
  unit?: SpacingUnit; // defaults to "px" when absent
}

/** Turns a BoxCorners into the plain CSS shorthand ("TLpx TRpx BRpx BLpx" or the % equivalent).
 *  Always returns a value (defaulting every unset corner to 12px/12%) since border-radius,
 *  unlike padding/margin, is meant to always be in effect once a background or border exists. */
export const cornersToCss = (c?: BoxCorners): string => {
  const u = c?.unit ?? "px";
  return `${c?.topLeft ?? 12}${u} ${c?.topRight ?? 12}${u} ${c?.bottomRight ?? 12}${u} ${c?.bottomLeft ?? 12}${u}`;
};
