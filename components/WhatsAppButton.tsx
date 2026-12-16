import { useState, useRef } from "react";
import { User, ShoppingBag, Sparkles } from "lucide-react";

const WHATSAPP_BASE = "https://wa.me";
const MESSAGE = "?text=Assalam%20o%20Alaikum";

const links = {
  spiritualMale: `${WHATSAPP_BASE}/447308702445${MESSAGE}`,
  spiritualFemale: `${WHATSAPP_BASE}/447308703883${MESSAGE}`,
  sales: `${WHATSAPP_BASE}/923009999999${MESSAGE}`,
};

export default function WhatsAppButton() {
  const [open, setOpen] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      setOpen(false);
    }, 300);
  };

  return (
    <>
      {/* Mobile Backdrop to close on tap outside */}
      {open && (
        <div
          className="fixed inset-0 z-40 sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div 
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Popup Menu */}
        {open && (
          <div 
            className="relative mb-2 w-[calc(100vw-2.5rem)] sm:w-72 max-w-[310px] rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 overflow-hidden animate-fade-in transition-all duration-300"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
          {/* Close button */}
          <button
            onClick={() => setOpen(false)}
            className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {/* Header */}
          <div className="bg-[#9e164a] px-4 py-3 pr-10 flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#ffd4df] rounded-full animate-ping"></span>
            <p className="text-xs font-bold uppercase tracking-wide text-white">
              Instant WhatsApp Support
            </p>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Box 1: Spiritual Person Consultation */}
            <div className="bg-accent-50/70 border border-accent-200/90 rounded-2xl p-3 shadow-sm">
              <p className="text-[11px] font-sans font-extrabold text-[#7d1139] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#9e164a]" />
                <span>Chat with Spiritual Person</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={links.spiritualMale}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-[#9e164a] hover:text-white px-3 py-2.5 transition-all duration-200 group border border-accent-200 shadow-sm"
                >
                  <User size={15} className="text-[#9e164a] group-hover:text-white" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-white">
                    Male
                  </span>
                </a>
                <a
                  href={links.spiritualFemale}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-[#9e164a] hover:text-white px-3 py-2.5 transition-all duration-200 group border border-accent-200 shadow-sm"
                >
                  <User size={15} className="text-[#9e164a] group-hover:text-white" />
                  <span className="text-xs font-bold text-slate-800 group-hover:text-white">
                    Female
                  </span>
                </a>
              </div>
            </div>

            {/* Box 2: Sales Person Highlighted Box */}
            <div className="bg-accent-50/80 border-2 border-accent-200 rounded-2xl p-3 shadow-sm">
              <p className="text-[11px] font-sans font-extrabold text-[#7d1139] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ShoppingBag size={13} className="text-[#9e164a]" />
                <span>Store & Order Inquiries</span>
              </p>
              <a
                href={links.sales}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2.5 rounded-xl bg-white hover:bg-[#9e164a] hover:text-white px-3 py-2.5 transition-all duration-200 group border border-accent-200 shadow-sm w-full"
              >
                <ShoppingBag size={16} className="text-[#9e164a] group-hover:text-white transition-colors" />
                <span className="text-xs font-bold text-slate-800 group-hover:text-white transition-colors">
                  Chat with Sales Person
                </span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp FAB */}
      <div className="relative h-14 w-14">
        {/* Zooming-out border pulse */}
        <span className="absolute inset-0 rounded-full border-4 border-[#ff2d7a] animate-ping [animation-duration:0.6s] pointer-events-none"></span>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Open WhatsApp chat"
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#9e164a] shadow-xl hover:bg-[#7d1139] active:scale-95 transition-all duration-200 ring-4 ring-[#ffd4df] hover:scale-105 cursor-pointer"
        >
          {/* WhatsApp SVG icon */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            className="h-7 w-7 fill-white"
          >
            <path d="M24 4C12.954 4 4 12.954 4 24c0 3.566.938 6.918 2.576 9.818L4 44l10.418-2.541A19.9 19.9 0 0024 44c11.046 0 20-8.954 20-20S35.046 4 24 4zm0 36a16.013 16.013 0 01-8.188-2.258l-.587-.347-6.185 1.509 1.542-5.983-.382-.617A15.95 15.95 0 018 24c0-8.822 7.178-16 16-16s16 7.178 16 16-7.178 16-16 16zm8.779-11.773c-.482-.241-2.852-1.408-3.294-1.568-.441-.16-.762-.241-1.082.241-.321.482-1.243 1.568-1.524 1.889-.28.321-.561.361-1.042.12-.482-.24-2.034-.749-3.874-2.389-1.432-1.276-2.398-2.852-2.679-3.333-.281-.482-.03-.742.21-.981.217-.216.482-.561.722-.841.24-.28.321-.482.482-.802.16-.321.08-.601-.04-.842-.121-.24-1.083-2.609-1.483-3.572-.391-.938-.789-.811-1.082-.826a19.6 19.6 0 00-.922-.017c-.321 0-.842.12-1.283.601-.441.482-1.684 1.645-1.684 4.012s1.724 4.654 1.964 4.975c.241.321 3.393 5.183 8.222 7.267 1.148.496 2.044.792 2.742 1.013 1.152.366 2.201.315 3.03.191.924-.138 2.852-1.167 3.253-2.293.4-1.126.4-2.092.28-2.293-.12-.2-.44-.321-.922-.561z" />
          </svg>
        </button>
      </div>
    </div>
    </>
  );
}
