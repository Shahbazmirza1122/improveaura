export interface BannerSlideConfig {
  imageTransition: string;
  overlayHeight: string;
  overlayWidth: string;
  overlayPosition: string;
  overlayColor: string;
  overlayOpacity: string;
  blur?: string;
  headingAnimation: string;
  textAnimation: string;
  headingSize: string;
  textSize: string;
  spacing: string;
  typewriterSpeed: string;
  images?: string[];
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  images?: string[];
  linkText: string;
  linkTarget: string;
  config: BannerSlideConfig;
  createdAt?: string;
}

export const defaultBannerConfig: BannerSlideConfig = {
  imageTransition: 'none',
  overlayHeight: '100%',
  overlayWidth: '100%',
  overlayPosition: 'bottom',
  overlayColor: '#000000',
  overlayOpacity: '0.4',
  blur: 'none',
  headingAnimation: 'fade-in-up',
  textAnimation: 'fade-in-up',
  headingSize: 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl',
  textSize: 'text-base sm:text-lg md:text-xl',
  spacing: 'mb-4 md:mb-6',
  typewriterSpeed: 'normal',
};

const STORAGE_KEY = 'sacred_banners';

export const defaultBanners: BannerItem[] = [
  {
    id: "ede8063d-8fdd-42f9-bc32-d268daa71be5",
    title: "Submit Your Pray Request Here",
    subtitle: "Read Astaghfar at least 5 times with sincerity and click below to join our sacred prayer program",
    imageUrl: "/hero-banner.jpg",
    linkText: "Pray For Me",
    linkTarget: "#services",
    config: { 
      ...defaultBannerConfig, 
      overlayPosition: 'left', 
      overlayColor: '#0a1428', 
      overlayOpacity: '0.55',
      imageTransition: 'none',
    },
  },
];

// LocalStorage helpers for reliable persistence (mirrors data/servicesData.ts).
export const getStoredBanners = (): BannerItem[] => {
  if (typeof window === 'undefined') return defaultBanners;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultBanners;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaultBanners;
  } catch (e) {
    console.warn('Failed reading banners from localStorage', e);
    return defaultBanners;
  }
};

export const saveStoredBanners = (banners: BannerItem[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(banners));
  } catch (e) {
    console.warn('Failed saving banners to localStorage', e);
  }
};
