// Shared "page extras" shape for category-style pages: an optional CTA strip
// and an optional numbered "process" section, both admin-toggleable and
// editable per category. Stored as a single jsonb column (`page_extras`) on
// both `nav_menu_items` (spiritual_services_categories) and
// `service_categories`, rendered by components/CategoryPageTemplate.tsx.

export interface CategoryPageCta {
  enabled: boolean;
  phone: string;
  heading: string;
  description: string;
  buttonText: string;
  buttonLink: string;
}

export interface CategoryPageProcessStep {
  title: string;
  description: string;
}

export interface CategoryPageProcess {
  enabled: boolean;
  badge: string;
  heading: string;
  subheading: string;
  steps: CategoryPageProcessStep[];
}

export interface CategoryPageArticles {
  enabled: boolean;
  columns: number; // cards per row (1-4)
  rows: number; // how many rows to show (total shown = columns * rows)
}

// Admin-configurable entrance animation for the hero banner on a category
// page — mirrors the same "image transition + heading/text animation"
// pattern already used by the home page banner slider (see
// data/bannersData.ts's BannerSlideConfig + components/HomeBannerSection.tsx),
// just applied once on mount instead of per-slide, since a category hero only
// ever shows a single static image.
export interface CategoryPageHero {
  imageTransition: string; // 'none' | 'fade' | 'zoom' | 'slide-left' | 'slide-right' | 'blocks'
  headingAnimation: string; // 'none' | 'fade-in-up' | 'fade-in-down' | 'fade-in-left' | 'fade-in-right' | 'zoom-in' | 'bounce-in' | 'slide-in-left' | 'slide-in-right' | 'typewriter'
  textAnimation: string; // same option set as headingAnimation
  typewriterSpeed: string; // 'slow' | 'normal' | 'fast'
}

export interface CategoryPageExtras {
  cta: CategoryPageCta;
  process: CategoryPageProcess;
  articles: CategoryPageArticles;
  hero: CategoryPageHero;
}

export const DEFAULT_PAGE_EXTRAS: CategoryPageExtras = {
  cta: {
    enabled: false,
    phone: '',
    heading: 'Get a Free Consultation',
    description: '',
    buttonText: 'Make Appointment',
    buttonLink: '/contact',
  },
  process: {
    enabled: false,
    badge: 'Our Process',
    heading: 'Process We Follow',
    subheading: '',
    steps: [],
  },
  articles: {
    enabled: false,
    columns: 3,
    rows: 2,
  },
  hero: {
    imageTransition: 'none',
    headingAnimation: 'fade-in-up',
    textAnimation: 'fade-in-up',
    typewriterSpeed: 'normal',
  },
};

export const HERO_IMAGE_TRANSITIONS: { value: string; label: string }[] = [
  { value: 'none', label: 'None (Static)' },
  { value: 'zoom', label: 'Ken Burns Zoom' },
  { value: 'fade', label: 'Cross Fade In' },
  { value: 'slide-left', label: 'Slide In — Left' },
  { value: 'slide-right', label: 'Slide In — Right' },
  { value: 'blocks', label: 'Blocks Reveal (Mosaic)' },
];

export const HERO_TEXT_ANIMATIONS: { value: string; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'fade-in-up', label: 'Fade In Up' },
  { value: 'fade-in-down', label: 'Fade In Down' },
  { value: 'fade-in-left', label: 'Fade In Left' },
  { value: 'fade-in-right', label: 'Fade In Right' },
  { value: 'zoom-in', label: 'Zoom In' },
  { value: 'bounce-in', label: 'Bounce In' },
  { value: 'slide-in-left', label: 'Slide In Left' },
  { value: 'slide-in-right', label: 'Slide In Right' },
  { value: 'typewriter', label: 'Typewriter Reveal' },
];

export function parsePageExtras(value: unknown): CategoryPageExtras {
  let parsed: any = value;
  if (typeof value === 'string') {
    try {
      parsed = value.trim() ? JSON.parse(value) : {};
    } catch {
      parsed = {};
    }
  }
  if (!parsed || typeof parsed !== 'object') parsed = {};

  return {
    cta: { ...DEFAULT_PAGE_EXTRAS.cta, ...(parsed.cta || {}) },
    process: {
      ...DEFAULT_PAGE_EXTRAS.process,
      ...(parsed.process || {}),
      steps: Array.isArray(parsed.process?.steps) ? parsed.process.steps : [],
    },
    articles: { ...DEFAULT_PAGE_EXTRAS.articles, ...(parsed.articles || {}) },
    hero: { ...DEFAULT_PAGE_EXTRAS.hero, ...(parsed.hero || {}) },
  };
}
