
import React, { useEffect, useState } from 'react';

const DailyDuaa: React.FC = () => {
  const [duaa, setDuaa] = useState('');

  useEffect(() => {
    const fetchDuaa = () => {
        const stored = localStorage.getItem('lumina_daily_duaa');
        if (stored) {
            setDuaa(stored);
        } else {
            setDuaa("May your heart be filled with peace and your path illuminated with spiritual clarity today.");
        }
    };

    fetchDuaa();
  }, []);

  if (!duaa) return null;

  return (
    <div className="w-full bg-[#9e164a] border-b border-white/10 flex relative z-40 shadow-md overflow-hidden">
      {/* Left Static Label */}
      <div className="bg-[#9e164a] text-white px-2.5 sm:px-4 py-1.5 sm:py-2 border-r border-white/30 flex items-center justify-center font-sans font-extrabold text-[11px] sm:text-xs md:text-sm tracking-wider shrink-0 z-10 uppercase whitespace-nowrap">
        Hadees E Rasool ( S.A.W )
      </div>

      {/* Right Scrolling Content */}
      <div className="flex-1 overflow-hidden relative flex items-center py-1 sm:py-2">
        <style>{`
          @keyframes marquee-shifa {
            0% { transform: translateX(100%); }
            100% { transform: translateX(-100%); }
          }
          .animate-marquee-shifa {
            animation: marquee-shifa 70s linear infinite;
            white-space: nowrap;
            display: inline-block;
          }
          .animate-marquee-shifa:hover {
            animation-play-state: paused;
          }
        `}</style>
        <div className="flex items-center w-full relative">
            <div className="animate-marquee-shifa font-sans text-white font-extrabold text-xs sm:text-sm md:text-base px-6 sm:px-10 tracking-wide">
              {duaa} • {duaa} • {duaa}
            </div>
        </div>
      </div>
    </div>
  );
};

export default DailyDuaa;
