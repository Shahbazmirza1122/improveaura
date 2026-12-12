import type { CSSProperties } from "react";

export interface CoverCrop {
  x: number; // % of natural image width, from the left
  y: number; // % of natural image height, from the top
  width: number; // % of natural image width visible in the crop frame
  height: number; // % of natural image height visible in the crop frame
}

// Non-destructive focal-point/zoom crop rendered with pure CSS percentages,
// so it stays correct at any container size without re-baking the image.
// Math: react-easy-crop's output percentages are relative to the image's own
// box, and CSS `transform: translate()` percentages are too, so the raw
// x/y can be used directly; the width scale factor (100 / crop.width) blows
// the image back up so the cropped region exactly fills the container.
export function getCoverImageStyle(crop?: Partial<CoverCrop> | null): CSSProperties | undefined {
  if (!crop || crop.x === undefined || crop.y === undefined || !crop.width) return undefined;
  return {
    position: "absolute",
    top: 0,
    left: 0,
    width: `${10000 / crop.width}%`,
    height: "auto",
    maxWidth: "none",
    transform: `translate(-${crop.x}%, -${crop.y}%)`,
  };
}
