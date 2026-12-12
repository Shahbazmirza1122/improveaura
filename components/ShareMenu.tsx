import React, { useEffect, useRef, useState } from "react";
import {
  Share2,
  Copy,
  Check,
  Facebook,
  Twitter,
  Mail,
  Send,
  Linkedin,
  X,
} from "lucide-react";

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413" />
  </svg>
);

interface ShareMenuProps {
  url: string;
  title: string;
  text?: string;
  className?: string;
}

export const ShareMenu: React.FC<ShareMenuProps> = ({ url, title, text, className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const shareText = text || title;
  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleToggle = async () => {
    if (canNativeShare && window.innerWidth < 768) {
      try {
        await navigator.share({ title, text: shareText, url });
        return;
      } catch (err) {
        // User cancelled or share failed — fall back to the panel
      }
    }
    setIsOpen((prev) => !prev);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch (err) {
      // Fallback for browsers without clipboard API access
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareText);

  const shareLinks = [
    {
      label: "WhatsApp",
      icon: WhatsAppIcon,
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      hoverClass: "hover:bg-[#25D366] hover:text-white",
    },
    {
      label: "Facebook",
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      hoverClass: "hover:bg-blue-600 hover:text-white",
    },
    {
      label: "X / Twitter",
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      hoverClass: "hover:bg-slate-900 hover:text-white",
    },
    {
      label: "Telegram",
      icon: Send,
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      hoverClass: "hover:bg-sky-500 hover:text-white",
    },
    {
      label: "LinkedIn",
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      hoverClass: "hover:bg-blue-700 hover:text-white",
    },
    {
      label: "Email",
      icon: Mail,
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodedText}%0A%0A${encodedUrl}`,
      hoverClass: "hover:bg-amber-500 hover:text-white",
    },
  ];

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-spirit-200 bg-white text-spirit-400 shadow-sm hover:border-spirit-400 hover:text-spirit-900 hover:bg-spirit-50 hover:shadow-md hover:scale-105 active:scale-95 flex items-center justify-center transition-all"
      >
        <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-spirit-950/20 backdrop-blur-[1px] z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Full-height anchor, pinned to the right edge of the viewport.
              Vertical centering is done via flexbox (not a transform) so it
              never collides with the slide-in animation's own transform. */}
          <div className="fixed inset-y-0 right-0 z-50 flex items-center py-4">
            <div
              ref={panelRef}
              role="menu"
              aria-label="Share this product"
              className="mr-3 sm:mr-5 flex flex-col items-center gap-1 sm:gap-1.5 bg-white rounded-[28px] shadow-2xl border border-slate-100 py-3 px-2 sm:px-2.5 max-h-full overflow-y-auto custom-scrollbar animate-slide-in-right"
            >
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close"
                aria-label="Close share menu"
                className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-red-500 transition-colors sticky top-0 bg-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-6 h-px bg-slate-100 my-0.5 shrink-0" />

              {shareLinks.map(({ label, icon: Icon, href, hoverClass }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={label}
                  aria-label={`Share via ${label}`}
                  onClick={() => setIsOpen(false)}
                  className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-slate-600 bg-slate-50 transition-colors ${hoverClass}`}
                >
                  <Icon className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                </a>
              ))}

              <div className="w-6 h-px bg-slate-100 my-0.5 shrink-0" />

              <button
                type="button"
                onClick={handleCopyLink}
                title={copied ? "Copied!" : "Copy Link"}
                aria-label={copied ? "Link copied" : "Copy link"}
                className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center transition-colors sticky bottom-0 ${
                  copied ? "bg-green-500 text-white" : "bg-slate-50 text-slate-600 hover:bg-spirit-900 hover:text-white"
                }`}
              >
                {copied ? <Check className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" /> : <Copy className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
