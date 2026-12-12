import React from 'react';

interface SiteLogoProps {
  className?: string;
  /** Defaults to the brand's spirit-900 maroon so it reads clearly on a white popup. */
  color?: string;
}

// `/logo.png` is a flat white silhouette on a transparent background — fine on
// a dark header, invisible on a white card. Rather than boxing it in an opaque
// badge, this recolors the silhouette itself via a CSS mask: the logo's shape
// becomes a cutout filled with `color`, everything else stays fully
// transparent, so it sits directly on any background with no visible box.
export const SiteLogo: React.FC<SiteLogoProps> = ({ className = 'h-10 w-36', color = '#45091f' }) => (
  <div
    role="img"
    aria-label="Site Logo"
    className={className}
    style={{
      backgroundColor: color,
      WebkitMaskImage: 'url(/logo.png)',
      maskImage: 'url(/logo.png)',
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
      WebkitMaskPosition: 'center',
      maskPosition: 'center',
      WebkitMaskSize: 'contain',
      maskSize: 'contain',
    }}
  />
);

export default SiteLogo;
