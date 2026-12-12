import React from "react";
import { X, Calendar, User } from "lucide-react";
import BlogContentRenderer from "./BlogContentRenderer";
import { getCoverImageStyle } from "../lib/coverImageCrop";

interface ArticlePreviewModalProps {
  title: string;
  author: string;
  date: string;
  category: string;
  imageUrl: string;
  coverWidth?: number;
  coverHeight?: number;
  coverCropX?: number;
  coverCropY?: number;
  coverCropWidth?: number;
  coverCropHeight?: number;
  content: string;
  onClose: () => void;
}

// Full-screen "how it will look live" preview, mirroring BlogPostPage's hero
// + content layout so the admin can check alignment before publishing.
const ArticlePreviewModal: React.FC<ArticlePreviewModalProps> = ({
  title,
  author,
  date,
  category,
  imageUrl,
  coverWidth,
  coverHeight,
  coverCropX,
  coverCropY,
  coverCropWidth,
  coverCropHeight,
  content,
  onClose,
}) => {
  const cropStyle = getCoverImageStyle(
    coverCropWidth
      ? {
          x: coverCropX || 0,
          y: coverCropY || 0,
          width: coverCropWidth,
          height: coverCropHeight || coverCropWidth,
        }
      : null,
  );
  const hasCustomSize = !!(coverWidth && coverHeight);

  return (
    <div className="fixed inset-0 z-[200] bg-white flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0 bg-white shadow-sm">
        <span className="font-bold text-gray-800 text-sm uppercase tracking-wider">
          Article Preview
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition"
          title="Close preview"
        >
          <X size={26} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto bg-gray-50">
        <div className="max-w-4xl mx-auto px-6 py-10">
          <article className="bg-white rounded-2xl shadow-sm border border-spirit-100 overflow-hidden">
            {imageUrl && (
              <div
                className={`overflow-hidden relative ${hasCustomSize ? "mx-auto" : "w-full h-64 md:h-[480px]"}`}
                style={
                  hasCustomSize
                    ? { width: coverWidth, height: coverHeight, maxWidth: "100%" }
                    : undefined
                }
              >
                <img
                  src={imageUrl}
                  alt={title}
                  className={cropStyle ? "" : "w-full h-full object-cover"}
                  style={cropStyle}
                />
              </div>
            )}

            <div className="p-8 md:p-12">
              {category && (
                <span className="inline-block bg-spirit-50 text-spirit-800 text-xs font-bold px-3 py-1.5 rounded-full mb-4">
                  {category}
                </span>
              )}
              <h1 className="text-3xl md:text-5xl font-serif font-bold text-spirit-900 mb-6 leading-tight">
                {title || "Untitled Article"}
              </h1>
              <div className="flex flex-wrap items-center text-sm text-spirit-500 gap-4 mb-10">
                {author && (
                  <span className="flex items-center bg-spirit-50 px-3 py-1 rounded-full">
                    <User size={14} className="mr-2" /> {author}
                  </span>
                )}
                {date && (
                  <span className="flex items-center">
                    <Calendar size={14} className="mr-2" />
                    {new Date(date).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                )}
              </div>

              <BlogContentRenderer content={content} />
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};

export default ArticlePreviewModal;
