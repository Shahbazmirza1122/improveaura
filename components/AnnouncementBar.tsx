
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';

const DISMISS_KEY = 'jkk_announcement_dismissed';

interface AnnouncementBarProps {
  onHeightChange: (height: number) => void;
}

const AnnouncementBar: React.FC<AnnouncementBarProps> = ({ onHeightChange }) => {
  const [visible, setVisible] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setVisible(sessionStorage.getItem(DISMISS_KEY) !== '1');
    } catch {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    if (!visible || !barRef.current) {
      onHeightChange(0);
      return;
    }
    const el = barRef.current;
    const update = () => onHeightChange(el.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, onHeightChange]);

  if (!visible) return null;

  const handleClose = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore storage errors */
    }
  };

  return (
    <div ref={barRef} className="fixed top-0 left-0 w-full bg-[#9e164a] text-white z-[70]">
      <div className="relative max-w-7xl mx-auto px-10 sm:px-14 py-2 flex items-center justify-center text-center gap-2 flex-wrap">
        <p className="text-sm sm:text-base font-sans font-bold leading-tight">
          Your Trusted Hub for Spiritual Solutions
        </p>
        <Link
          to="/blog"
          className="bg-white text-[#9e164a] text-sm font-extrabold px-3 py-1 rounded-full hover:bg-[#ffd4df] hover:text-[#7d1139] transition-colors shrink-0"
        >
          Explore Now
        </Link>
        <button
          onClick={handleClose}
          aria-label="Close announcement"
          className="absolute right-0 top-1/2 -translate-y-1/2 text-white/80 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBar;
