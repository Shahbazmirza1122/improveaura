import React from 'react';
import {
  PK, SA, AE, GB, US, CA, IN, BD, QA, KW, BH, OM, AU, DE, FR, MY, TR, ZA, ID, SG,
} from 'country-flag-icons/react/3x2';

// Bundled SVG flags, keyed by the iso2 codes used across COUNTRY_CODES — no
// network request, so nothing to silently fail if a CDN is blocked/slow.
// Add the matching import above whenever a new country is added to
// data/countryCodes.ts.
const FLAGS: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  PK, SA, AE, GB, US, CA, IN, BD, QA, KW, BH, OM, AU, DE, FR, MY, TR, ZA, ID, SG,
};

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
