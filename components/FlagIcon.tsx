import React from 'react';
import * as Flags from 'country-flag-icons/react/3x2';

// Bundled SVG flags for every ISO 3166-1 country the package ships — no
// network request, so nothing to silently fail if a CDN is blocked/slow, and
// no per-country import list to keep in sync with data/countryCodes.ts.
const FLAGS = Flags as unknown as Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>>;

export const FlagIcon: React.FC<{ iso2: string; className?: string }> = ({ iso2, className }) => {
  const Flag = FLAGS[iso2.toUpperCase()];
  if (!Flag) return <span className={`inline-block w-5 h-[15px] rounded-[2px] bg-slate-200 shrink-0 ${className || ''}`} />;
  return (
    <Flag
      aria-label={iso2}
      className={`inline-block w-5 h-[15px] rounded-[2px] object-cover shrink-0 ${className || ''}`}
    />
  );
};

export default FlagIcon;
