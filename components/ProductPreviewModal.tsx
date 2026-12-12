import React, { useState } from "react";
import { X, Star, ShoppingCart, Heart, Share2, PlayCircle, Film } from "lucide-react";
import BlogContentRenderer from "./BlogContentRenderer";
import { stripHtml } from "../lib/html";
import { formatPrice, getDiscountPercent, parsePriceNumber, isSaleActive } from "../lib/pricing";
import { isVideoUrl, getVideoEmbedUrl, getVideoThumbnail } from "../lib/videoUrl";
import type { Product } from "../data/products";

interface ProductPreviewModalProps {
  product: Omit<Product, "id">;
  onClose: () => void;
}

// A "how it will look live" preview of the product page, mirroring
// ProductPage's image + details layout, fed straight from the in-progress
// admin form state — so the admin can sanity-check a product (including any
// unsaved edits) before hitting Create/Update.
const ProductPreviewModal: React.FC<ProductPreviewModalProps> = ({ product, onClose }) => {
  const galleryImages = Array.from(new Set([product.image, ...(product.gallery || [])].filter(Boolean)));
  const [selectedImage, setSelectedImage] = useState(product.image || galleryImages[0] || "");
  const isSelectedVideo = isVideoUrl(selectedImage);

  const onSale = isSaleActive(product) && !(product.variants && product.variants.length > 0);
  const currentPrice = onSale ? product.salePrice : product.price;
  const discountPercent = onSale ? getDiscountPercent(product.price, product.salePrice) : null;

  const shortText =
    stripHtml(product.description) ||
    "Experience spiritual tranquility with this sacred item, curated to enhance your connection and bring peace to your daily life.";
  const SHORT_LIMIT = 180;
  const shortDescription =
    shortText.length > SHORT_LIMIT ? `${shortText.slice(0, SHORT_LIMIT).trimEnd()}…` : shortText;

  return (
    <div className="fixed inset-0 z-[200] bg-white flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0 bg-white shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-gray-800 text-sm uppercase tracking-wider">Product Preview</span>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded-full uppercase tracking-wide">
            Not yet published
          </span>
        </div>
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white rounded-2xl shadow-sm border border-spirit-100 p-6 sm:p-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
              {/* Image Gallery Side */}
              <div className="space-y-6">
                <div className="aspect-square bg-spirit-50 rounded-[2rem] overflow-hidden shadow-lg border border-spirit-100">
                  {selectedImage ? (
                    isSelectedVideo ? (
                      (() => {
                        const embedUrl = getVideoEmbedUrl(selectedImage);
                        return embedUrl ? (
                          <iframe
                            src={embedUrl}
                            title={`${product.name || "Product"} video`}
                            className="w-full h-full"
                            frameBorder="0"
                            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : (
                          <video key={selectedImage} src={selectedImage} controls className="w-full h-full object-contain bg-black" />
                        );
                      })()
                    ) : (
                      <img src={selectedImage} alt={product.name || "Product"} className="w-full h-full object-cover" />
                    )
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-spirit-300 text-sm">
                      No cover image set
                    </div>
                  )}
                </div>
                {galleryImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {galleryImages.map((img, index) => {
                      const isVideo = isVideoUrl(img);
                      const videoThumb = isVideo ? getVideoThumbnail(img) : null;
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setSelectedImage(img)}
                          className={`relative shrink-0 w-9 h-9 sm:w-11 sm:h-11 rounded-lg overflow-hidden border-2 transition-all ${
                            selectedImage === img
                              ? "border-spirit-900 shadow-md"
                              : "border-spirit-100 opacity-70 hover:opacity-100 hover:border-spirit-300"
                          }`}
                        >
                          {isVideo ? (
                            <>
                              {videoThumb ? (
                                <img src={videoThumb} alt={`${product.name} video ${index + 1}`} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-slate-800">
                                  <Film className="w-3.5 h-3.5 text-slate-300" />
                                </div>
                              )}
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                                <PlayCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow" />
                              </div>
                            </>
                          ) : (
                            <img src={img} alt={`${product.name} ${index + 1}`} className="w-full h-full object-cover" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Product Details Side */}
              <div className="flex flex-col">
                {product.category && (
                  <span className="inline-flex self-start items-center gap-2 bg-amber-50 text-amber-900 border border-amber-200 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
                    {product.category}
                  </span>
                )}

                <h1 className="text-2xl md:text-3xl font-serif font-bold text-spirit-900 mb-3 leading-tight">
                  {product.name || "Untitled Product"}
                </h1>

                <div className="flex items-center mb-4">
                  {typeof product.rating === "number" ? (
                    <div className="flex items-center text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${i < Math.round(product.rating!) ? "fill-current" : "fill-none text-slate-200"}`}
                        />
                      ))}
                      <span className="text-slate-700 text-xs ml-1.5 font-bold">{product.rating.toFixed(1)}</span>
                    </div>
                  ) : (
                    <span className="text-slate-400 text-xs">No reviews yet</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 mb-4">
                  {onSale ? (
                    <div className="flex items-baseline gap-2">
                      <div className="text-xl font-bold text-accent-600">
                        {formatPrice(parsePriceNumber(currentPrice) ?? 0, product.currency)}
                      </div>
                      <div className="text-sm text-slate-400 line-through">
                        {formatPrice(parsePriceNumber(product.price) ?? 0, product.currency)}
                      </div>
                      {discountPercent !== null && (
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                          -{discountPercent}% OFF
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-xl font-bold text-accent-600">
                      {formatPrice(parsePriceNumber(product.price) ?? 0, product.currency)}
                    </div>
                  )}

                  <div className="flex items-center border-2 border-slate-200 rounded-full overflow-hidden opacity-60 pointer-events-none">
                    <span className="w-9 h-9 flex items-center justify-center text-slate-400">-</span>
                    <span className="w-9 text-center font-bold text-sm text-spirit-900">1</span>
                    <span className="w-9 h-9 flex items-center justify-center text-slate-400">+</span>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="font-bold py-2 px-4 rounded-full shadow-md flex items-center justify-center gap-1.5 text-sm bg-spirit-900 text-white opacity-90 cursor-default"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Cart
                  </button>

                  <span className="w-10 h-10 rounded-full border-2 border-spirit-200 bg-white text-spirit-400 flex items-center justify-center opacity-60">
                    <Heart className="w-4 h-4" />
                  </span>
                  <span className="w-10 h-10 rounded-full border-2 border-spirit-200 bg-white text-spirit-400 flex items-center justify-center opacity-60">
                    <Share2 className="w-4 h-4" />
                  </span>
                </div>

                <p className="text-slate-600 mb-6 font-light leading-relaxed text-base">{shortDescription}</p>

                {!!product.sku && (
                  <p className="text-xs text-slate-400 mb-2">
                    SKU: <span className="font-mono">{product.sku}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Full-width description, same priority as the live product page:
                the page-builder content wins, falling back to the short description. */}
            {(product.content || product.description) && (
              <div className="mt-10 pt-8 border-t border-slate-200">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-spirit-900 mb-5">Product Description</h2>
                <div className="prose max-w-none text-slate-600 font-light leading-relaxed">
                  {product.content ? (
                    <BlogContentRenderer content={product.content} />
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: product.description || "" }} />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPreviewModal;
