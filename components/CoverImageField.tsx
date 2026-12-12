import React, { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Eye, Link as LinkIcon, Trash2, X, ImageOff } from "lucide-react";
import { getCoverImageStyle, type CoverCrop } from "../lib/coverImageCrop";

interface CoverImageFieldProps {
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  helperText?: string;
  /** Custom display size (px) of the cover image on the article page. Undefined = default full-width banner. */
  coverWidth?: number;
  coverHeight?: number;
  /** Focal-point/zoom crop within the natural image (percentages). Undefined = centered default. */
  crop?: CoverCrop | null;
  /** Called when the admin applies a new size, or null to reset to the default banner. */
  onSizeChange?: (size: { width: number; height: number } | null) => void;
  /** Called when the admin applies a new crop, or null to reset to the centered default. */
  onCropChange?: (crop: CoverCrop | null) => void;
}

const DEFAULT_WIDTH = 800;
const DEFAULT_HEIGHT = 450;
const MIN_WIDTH = 150;
const MAX_WIDTH = 1600;
const MIN_HEIGHT = 100;
const MAX_HEIGHT = 900;
const MODAL_MAX_BOX_W = 560;
const MODAL_MAX_BOX_H = 380;

const clamp = (n: number, min: number, max: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;

// Cover image field with view / change / remove controls, mirroring the
// inline image controls available in the article body editor. Clicking the
// thumbnail opens an editor where the admin can drag to pan, use a slider to
// zoom, and set the display size — just like a professional cover-photo
// cropper. The crop is stored as percentages (non-destructive: the original
// URL is kept) and rendered live with CSS everywhere it's shown.
const CoverImageField: React.FC<CoverImageFieldProps> = ({
  value,
  onChange,
  placeholder = "https://example.com/image.jpg",
  helperText = "Leave empty for a placeholder",
  coverWidth,
  coverHeight,
  crop,
  onSizeChange,
  onCropChange,
}) => {
  const [boxHeight, setBoxHeight] = useState<number | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [imgError, setImgError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Editor state
  const [editW, setEditW] = useState(coverWidth ?? DEFAULT_WIDTH);
  const [editH, setEditH] = useState(coverHeight ?? DEFAULT_HEIGHT);
  const [cropPos, setCropPos] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pendingCrop, setPendingCrop] = useState<Area | null>(null);
  const [initialCropSnapshot, setInitialCropSnapshot] = useState<Area | undefined>(undefined);

  // Default the preview box height to match the URL input's height, so it
  // sits neatly alongside it instead of towering over the field.
  useEffect(() => {
    if (boxHeight === null && inputRef.current) {
      const h = inputRef.current.offsetHeight;
      if (h > 0) setBoxHeight(h);
    }
  }, [boxHeight, value]);

  const effectiveHeight = boxHeight ?? 40;
  const effectiveWidth = effectiveHeight * 2.2;
  const cropStyle = getCoverImageStyle(crop);

  const handleUrlChange = (url: string) => {
    setImgError(false);
    onChange(url);
  };

  const focusForChange = () => {
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  const removeImage = () => {
    onChange("");
    setImgError(false);
  };

  const openEditor = () => {
    setEditW(coverWidth ?? DEFAULT_WIDTH);
    setEditH(coverHeight ?? DEFAULT_HEIGHT);
    setCropPos({ x: 0, y: 0 });
    setZoom(1);
    const snapshot =
      crop && crop.width && crop.height
        ? { x: crop.x, y: crop.y, width: crop.width, height: crop.height }
        : undefined;
    setInitialCropSnapshot(snapshot);
    setPendingCrop(snapshot ?? null);
    setShowEditor(true);
  };

  const applyEdit = () => {
    onSizeChange?.({ width: Math.round(editW), height: Math.round(editH) });
    const finalCrop = pendingCrop ?? { x: 0, y: 0, width: 100, height: 100 };
    onCropChange?.({
      x: finalCrop.x,
      y: finalCrop.y,
      width: finalCrop.width,
      height: finalCrop.height,
    });
    setShowEditor(false);
  };

  const resetEdit = () => {
    onSizeChange?.(null);
    onCropChange?.(null);
    setShowEditor(false);
  };

  const aspect = editW > 0 && editH > 0 ? editW / editH : 16 / 9;
  let boxW = MODAL_MAX_BOX_W;
  let boxH = boxW / aspect;
  if (boxH > MODAL_MAX_BOX_H) {
    boxH = MODAL_MAX_BOX_H;
    boxW = boxH * aspect;
  }

  return (
    <div>
      <div className="flex gap-3 items-center">
        <div className="flex-1 relative">
          <input
            ref={inputRef}
            type="url"
            value={value}
            onChange={(e) => handleUrlChange(e.target.value)}
            className="w-full px-4 py-2 pr-9 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none"
            placeholder={placeholder}
          />
          {value && (
            <button
              type="button"
              onClick={removeImage}
              title="Remove image"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {value && (
          <div
            className="relative group rounded-lg border border-gray-200 bg-gray-100 overflow-hidden shrink-0"
            style={{ width: effectiveWidth, height: effectiveHeight }}
          >
            {imgError ? (
              <div className="w-full h-full flex items-center justify-center text-gray-400">
                <ImageOff size={14} />
              </div>
            ) : (
              <img
                src={value}
                alt="Cover preview"
                className={`cursor-pointer ${cropStyle ? "" : "w-full h-full object-cover"}`}
                style={cropStyle}
                onClick={openEditor}
                onError={() => setImgError(true)}
                onLoad={() => setImgError(false)}
              />
            )}

            {/* Hover-only overlay: view / change / remove */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100">
              <button
                type="button"
                onClick={openEditor}
                disabled={imgError}
                title="View & adjust"
                className="w-6 h-6 rounded bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center disabled:opacity-40"
              >
                <Eye size={12} />
              </button>
              <button
                type="button"
                onClick={focusForChange}
                title="Change image URL"
                className="w-6 h-6 rounded bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center"
              >
                <LinkIcon size={12} />
              </button>
              <button
                type="button"
                onClick={removeImage}
                title="Remove image"
                className="w-6 h-6 rounded bg-white/90 hover:bg-red-500 hover:text-white text-gray-800 flex items-center justify-center"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-500 mt-1">{helperText}</p>

      {showEditor && value && !imgError && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowEditor(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl p-5 max-w-[95vw] max-h-[95vh] overflow-auto flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-sm">
                Adjust cover image
              </h3>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex gap-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                  Width (px)
                </label>
                <input
                  type="number"
                  value={Math.round(editW)}
                  onChange={(e) => setEditW(clamp(Number(e.target.value), MIN_WIDTH, MAX_WIDTH))}
                  className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                  Height (px)
                </label>
                <input
                  type="number"
                  value={Math.round(editH)}
                  onChange={(e) => setEditH(clamp(Number(e.target.value), MIN_HEIGHT, MAX_HEIGHT))}
                  className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm"
                />
              </div>
            </div>

            <div
              className="relative bg-gray-900 rounded-lg overflow-hidden mx-auto"
              style={{ width: boxW, height: boxH }}
            >
              <Cropper
                image={value}
                crop={cropPos}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCropPos}
                onZoomChange={setZoom}
                onCropComplete={(_area, areaPixels) => setPendingCrop(_area)}
                initialCroppedAreaPercentages={initialCropSnapshot}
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
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-spirit-600"
              />
            </div>

            <p className="text-[11px] text-gray-400">
              Drag the image to position it, use the slider to zoom, and set
              the display size above — this is exactly how it will appear on
              the article page.
            </p>

            <div className="flex items-center justify-between gap-3 pt-1 border-t border-gray-100">
              <button
                type="button"
                onClick={resetEdit}
                className="text-xs text-gray-500 hover:text-red-500 font-bold transition"
              >
                Reset to default
              </button>
              <button
                type="button"
                onClick={applyEdit}
                className="bg-spirit-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-spirit-700 transition text-sm"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoverImageField;
