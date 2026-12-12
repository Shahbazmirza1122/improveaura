import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { supabase } from "../lib/supabase";
import { BannerItem, defaultBannerConfig, getStoredBanners } from "../data/bannersData";
import { hexToRgba } from "../lib/navMenuData";
import { TypewriterText } from "./TypewriterText";

// Admin > Home Banners (components/BannersTab.tsx) already lets an admin set
// overlayPosition/overlayColor/overlayOpacity per banner — this mirrors the
// exact same gradient math pages/Home.tsx's own hero slider uses, so a
// banner looks the same way here as it would there.
const buildOverlayLayer = (config: any): React.CSSProperties => {
  const color = config.overlayColor || "#040f28";
  const opacity = parseFloat(config.overlayOpacity ?? "0.55");
  const solid = hexToRgba(color, Number.isFinite(opacity) ? opacity : 0.55);
  const transparent = hexToRgba(color, 0);
  const position = config.overlayPosition || "left";

  switch (position) {
    case "full":
      return { background: solid };
    case "bottom":
      return { background: `linear-gradient(to top, ${solid} 0%, ${transparent} 100%)` };
    case "center":
      return { background: `radial-gradient(ellipse at center, ${solid} 0%, ${transparent} 70%)` };
    case "left":
    default:
      return { background: `linear-gradient(to right, ${solid} 0%, ${transparent} 70%)` };
  }
};

// "Slide Left"/"Slide Right" park an inactive slide off to whichever side it
// should enter from, so the very first time it becomes active it visibly
// slides into place rather than just popping in — the opacity crossfade
// already in place handles the rest.
const getSlideTranslateClass = (config: any, isActive: boolean): string => {
  const transition = config.imageTransition || "none";
  if (transition === "slide-left") return isActive ? "translate-x-0" : "translate-x-full";
  if (transition === "slide-right") return isActive ? "translate-x-0" : "-translate-x-full";
  return "translate-x-0";
};

interface FlattenedSlide {
  id: string;
  bannerId: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkText: string;
  linkTarget: string;
  config: any;
  photoIndex: number;
  totalPhotos: number;
}

export const HomeBannerSection: React.FC = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchBanners = async () => {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("category", "_banner_")
        .order("created_at", { ascending: true });

      if (!error && data && data.length > 0) {
        const mapped: BannerItem[] = data.map((p: any) => {
          let config = { ...defaultBannerConfig };
          try {
            if (p.content) config = { ...config, ...JSON.parse(p.content) };
          } catch (e) {}

          const imgs: string[] = config.images && Array.isArray(config.images) && config.images.length > 0
            ? config.images
            : (p.image_url ? [p.image_url] : ["/hero-banner.jpg"]);

          return {
            id: p.id,
            title: p.title || "Spiritual Sanctuary & Guidance",
            subtitle: p.excerpt || "Experience divine peace and sacred remedies tailored for your spiritual well-being.",
            imageUrl: p.image_url || imgs[0] || "/hero-banner.jpg",
            images: imgs,
            linkText: p.author || "Explore Path",
            linkTarget: p.date || "#services",
            config,
          };
        });
        setBanners(mapped);
      } else {
        const local = getStoredBanners();
        setBanners(local);
      }
    } catch (err) {
      console.warn("Could not fetch remote banners, fallback to local:", err);
      setBanners(getStoredBanners());
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();

    // Listen to real-time update events fired by Admin panel
    const handleUpdate = () => {
      fetchBanners();
    };

    window.addEventListener("banners-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener("banners-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  // Flatten banners with multiple pictures into individual carousel slides
  const slides: FlattenedSlide[] = useMemo(() => {
    if (banners.length === 0) return [];
    const list: FlattenedSlide[] = [];

    banners.forEach((banner) => {
      const imgs = (banner.images && banner.images.length > 0)
        ? banner.images
        : (banner.imageUrl ? [banner.imageUrl] : ["/hero-banner.jpg"]);

      imgs.forEach((img, idx) => {
        list.push({
          id: `${banner.id}-pic-${idx}`,
          bannerId: banner.id,
          title: banner.title,
          subtitle: banner.subtitle,
          imageUrl: img,
          linkText: banner.linkText || "Explore",
          linkTarget: banner.linkTarget || "#services",
          config: banner.config,
          photoIndex: idx + 1,
          totalPhotos: imgs.length,
        });
      });
    });

    return list;
  }, [banners]);

  // Autoplay slider every 3 seconds
  useEffect(() => {
    if (slides.length <= 1) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [slides.length]);

  // Keep index within bounds
  useEffect(() => {
    if (currentSlide >= slides.length && slides.length > 0) {
      setCurrentSlide(0);
    }
  }, [slides.length, currentSlide]);

  if (slides.length === 0 && !isLoading) {
    return null;
  }

  const activeSlide = slides[currentSlide] || slides[0];
  const totalSlides = slides.length;

  return (
    <section
      aria-label="Featured Announcements & Banners"
      className="w-full pb-12 sm:pb-16 md:pb-20"
    >
      <div
        className="relative w-full h-[280px] sm:h-[350px] md:h-[400px] lg:h-[430px] overflow-hidden shadow-2xl bg-spirit-950 group select-none"
      >
        {/* Background Slides */}
        {slides.map((slide, index) => {
          const isActive = index === currentSlide;
          const bgImg = slide.imageUrl || "/hero-banner.jpg";
          const config = { ...defaultBannerConfig, ...(slide.config || {}) };

          const imageTransition = config.imageTransition || "none";
          const zoomClass = imageTransition === "none" ? (isActive ? "scale-110" : "scale-100") : "scale-100";
          const slideTranslateClass = getSlideTranslateClass(config, isActive);
          const overlayStyle = buildOverlayLayer(config);
          const blurStyle =
            config.blur && config.blur !== "0px" && config.blur !== "none"
              ? { filter: `blur(${config.blur})` }
              : undefined;

          const headingAnimation = config.headingAnimation || "fade-in-up";
          let headingAnimClass = "opacity-0";
          let isHeadingTypewriter = false;
          if (isActive) {
            if (headingAnimation === "none") headingAnimClass = "opacity-100";
            else if (headingAnimation === "typewriter") {
              isHeadingTypewriter = true;
              headingAnimClass = "opacity-100";
            } else headingAnimClass = `animate-${headingAnimation}`;
          }

          const textAnimation = config.textAnimation || "fade-in-up";
          let textAnimClass = "opacity-0";
          let isTextTypewriter = false;
          if (isActive) {
            if (textAnimation === "none") textAnimClass = "opacity-100";
            else if (textAnimation === "typewriter") {
              isTextTypewriter = true;
              textAnimClass = "opacity-100";
            } else textAnimClass = `animate-${textAnimation}`;
          }

          return (
            <div
              key={slide.id || index}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
              }`}
            >
              {/* Background Image */}
              <img
                src={bgImg}
                alt={slide.title}
                style={blurStyle}
                className={`w-full h-full object-cover object-center transform transition-transform duration-[2500ms] ease-out ${zoomClass} ${slideTranslateClass}`}
              />

              {/* Admin-configured overlay (Admin > Home Banners > Overlay, Blur & Opacity) */}
              <div className="absolute inset-0" style={overlayStyle} />
              {/* Fixed bottom-darkening safety net so text stays legible regardless of overlay settings */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

              {/* Banner Text & Action Content */}
              <div className="absolute inset-0 z-20 flex flex-col justify-center px-6 sm:px-12 lg:px-16 max-w-2xl">
                {/* Banner Heading */}
                <div className={`font-serif font-bold text-white leading-tight drop-shadow-xl mb-2 sm:mb-3 ${config.headingSize} ${headingAnimClass}`}>
                  {isHeadingTypewriter ? (
                    <TypewriterText text={slide.title} className="w-full" />
                  ) : (
                    <h2>{slide.title}</h2>
                  )}
                </div>

                {/* Banner Subtitle */}
                {slide.subtitle && (
                  <div className={`text-xs sm:text-sm md:text-base text-slate-200 font-light leading-relaxed drop-shadow max-w-xl mb-5 sm:mb-6 ${textAnimClass}`}>
                    {isTextTypewriter ? (
                      <TypewriterText text={slide.subtitle} className="w-full" speed={25} />
                    ) : (
                      <p className="line-clamp-3">{slide.subtitle}</p>
                    )}
                  </div>
                )}

                {/* CTA Action Button */}
                <div className="flex items-center gap-3 pt-1">
                  {slide.linkTarget?.startsWith("/") ? (
                    <Link
                      to={slide.linkTarget}
                      className="inline-flex items-center gap-2 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-2.5 sm:py-3 px-6 sm:px-8 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.45)] hover:shadow-[0_15px_30px_rgba(158,22,74,0.6)] transition-all transform hover:scale-105 active:scale-95 text-xs sm:text-sm group/btn"
                    >
                      <span>{slide.linkText || "Explore"}</span>
                      <ArrowRight size={15} className="group-hover/btn:translate-x-1 transition-transform" />
                    </Link>
                  ) : (
                    <a
                      href={slide.linkTarget || "#services"}
                      className="inline-flex items-center gap-2 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-2.5 sm:py-3 px-6 sm:px-8 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.45)] hover:shadow-[0_15px_30px_rgba(158,22,74,0.6)] transition-all transform hover:scale-105 active:scale-95 text-xs sm:text-sm group/btn"
                    >
                      <span>{slide.linkText || "Explore"}</span>
                      <ArrowRight size={15} className="group-hover/btn:translate-x-1 transition-transform" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Pagination Indicators / Dots (when multiple slides exist) */}
        {totalSlides > 1 && (
          <div className="absolute bottom-4 sm:bottom-6 right-6 sm:right-10 z-30 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentSlide(i)}
                title={`Go to slide ${i + 1}`}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  i === currentSlide
                    ? "w-6 h-2 bg-[#9e164a] shadow-[0_0_8px_rgba(158,22,74,0.8)]"
                    : "w-2 h-2 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default HomeBannerSection;
