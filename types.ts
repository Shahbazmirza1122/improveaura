
export type ElementorWidgetType =
  | 'section_container'
  | 'columns'
  | 'inner_section'
  | 'heading'
  | 'text'
  | 'image'
  | 'video'
  | 'button'
  | 'star_rating'
  | 'divider'
  | 'google_maps'
  | 'icon'
  | 'image_box'
  | 'iconbox'
  | 'gallery'
  | 'carousel'
  | 'icon_list'
  | 'counter'
  | 'spacer'
  | 'testimonial'
  | 'tabs'
  | 'accordion'
  | 'toggle'
  | 'social_icons'
  | 'progress_bar'
  | 'soundcloud'
  | 'shortcode'
  | 'html'
  | 'menu_anchor'
  | 'sidebar'
  | 'alert'
  | 'hero'
  | 'cta'
  | 'stats'
  | 'form'
  | 'ayat'
  | 'islamic_services_bar'
  | 'happy_clients_showcase'
  | 'dynamic_page_articles'
  | 'blog_posts';

export interface ElementorBlock {
  id: string;
  type: ElementorWidgetType;
  title?: string;
  columnsCount?: number;
  columnLayout?: string;
  columnsData?: ElementorBlock[][];
  data: {
    text?: string;
    subtext?: string;
    headingTag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'p';
    htmlContent?: string;
    buttonText?: string;
    buttonLink?: string;
    buttonVariant?: 'primary' | 'secondary' | 'outline' | 'amber' | 'emerald';
    buttonSize?: 'sm' | 'md' | 'lg';
    openInNewTab?: boolean;
    imageUrl?: string;
    imageAlt?: string;
    imageCaption?: string;
    imageRadius?: string;
    videoUrl?: string;
    heroTitle?: string;
    heroSubtitle?: string;
    heroBadge?: string;
    heroPrimaryBtnText?: string;
    heroPrimaryBtnLink?: string;
    heroSecondaryBtnText?: string;
    heroSecondaryBtnLink?: string;
    ctaTitle?: string;
    ctaDescription?: string;
    ctaBtnText?: string;
    ctaBtnLink?: string;
    accordionItems?: Array<{ id: string; title: string; content: string }>;
    testimonialQuote?: string;
    testimonialAuthor?: string;
    testimonialRole?: string;
    testimonialAvatar?: string;
    testimonialRating?: number;
    statsItems?: Array<{ id: string; number: string; label: string; icon?: string }>;
    arabicText?: string;
    translationText?: string;
    sourceRef?: string;
    iconName?: string;
    iconTitle?: string;
    iconDescription?: string;
    iconLink?: string;
    formTitle?: string;
    formSubtitle?: string;
    formButtonText?: string;
    formFields?: Array<{ name: string; label: string; type: string; placeholder: string; required: boolean }>;
    dividerStyle?: 'solid' | 'dashed' | 'dotted' | 'ornate';
    spacerHeight?: number;
    mapLocation?: string;
    mapZoom?: number;
    iconSymbol?: string;
    iconSize?: 'sm' | 'md' | 'lg' | 'xl';
    // 'blog_posts' widget — either a hand-picked row of specific posts, or
    // every published post in one category (always live-queried at render
    // time, so newly published/edited/deleted posts reflect immediately).
    blogPostsMode?: 'manual' | 'category';
    blogPostCategory?: string;
    blogPostIds?: string[];
    blogPostsLimit?: number;
    blogPostsHeading?: string;
    [key: string]: any;
  };
  styles: {
    align?: 'left' | 'center' | 'right' | 'justify';
    textColor?: string;
    bgColor?: string;
    bgGradient?: string;
    bgImageUrl?: string;
    bgOverlayOpacity?: number;
    fontFamily?: 'serif' | 'sans' | 'arabic' | 'mono';
    fontSize?: 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
    paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    paddingX?: 'none' | 'sm' | 'md' | 'lg';
    borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
    borderWidth?: 'none' | 'thin' | 'medium';
    borderColor?: string;
    shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    animation?: 'none' | 'fade-in' | 'slide-up' | 'zoom-in' | 'pulse';
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
    overlapBanner?: boolean;
    marginTop?: 'none' | '-sm' | '-md' | '-lg' | '-xl' | '-half' | string;
    [key: string]: any;
  };
}

export interface PageSection {
  id: string;
  title: string;
  pageTarget: string; // which page to show on, e.g. '/', '/services', or custom slug 'my-page'
  isPage?: boolean; // true if this is a standalone full custom page
  slug?: string;
  status?: 'published' | 'draft';
  created_at?: string;
  config: {
    sectionType?: 'hero' | 'cta' | 'text' | 'features';
    bgUrl?: string;
    bgColor?: string;
    overlayStyle?: string;
    textColor?: string;
    fontFamily?: string;
    animation?: string;
    padding?: string;
    content?: string;
    isElementor?: boolean;
    elements?: ElementorBlock[];
    // SEO (standalone pages only) — written into <head> meta tags when the page
    // renders, never shown in the page body. See components/elementor/ElementorBuilder.tsx
    // (editor fields) and pages/DynamicCustomPage.tsx (where they're applied).
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    // Display order among sections sharing the same pageTarget (ascending,
    // lower first) — set via drag-reorder in components/PageSectionBuilder.tsx.
    // Missing on a section that predates this feature, or on one that's
    // never been reordered — those fall back to created_at ordering.
    order?: number;
    // Soft-delete timestamp (ISO string) — set instead of actually deleting
    // the row when an admin clicks Delete (components/PageSectionBuilder.tsx).
    // A trashed section never shows on the live site (hooks/usePageSections.ts)
    // or in the main Sections/Pages list, but is restorable (or permanently
    // deletable) from Admin > Trash (components/TrashTab.tsx).
    trashedAt?: string;
    [key: string]: any;
  };
}

export interface BlogPost {
  id: string;
  created_at?: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  imageUrl: string;
  category: string;
  relatedIds?: string[]; // IDs of manually selected related articles
  isLatest?: boolean;
  status?: 'published' | 'draft';
  coverWidth?: number; // Custom display width (px) for the cover image on the article page
  coverHeight?: number; // Custom display height (px) for the cover image on the article page
  coverCropX?: number; // Focal crop: % of natural image width, from the left
  coverCropY?: number; // Focal crop: % of natural image height, from the top
  coverCropWidth?: number; // Focal crop: % of natural image width visible (controls zoom)
  coverCropHeight?: number; // Focal crop: % of natural image height visible
  slug?: string; // URL-friendly identifier, for SEO/display purposes
  seoKeywords?: string; // Comma-separated focus keywords this post targets
  featuredPages?: string[]; // pageTarget values (e.g. "/p/aura-emotional-detox", "/menu/<id>") this post should appear on
  tags?: string[]; // Topic tags — shown on the article and fed into its SEO keywords/schema
  metaTitle?: string; // SEO <title> override (falls back to the post title)
  metaDescription?: string; // SEO meta description override (falls back to the excerpt)
  canonicalUrl?: string; // Optional canonical URL override, for syndicated/duplicate content
  ogImage?: string; // Social share image override (falls back to imageUrl)
  noindex?: boolean; // Hide this post from search engines (adds a noindex,nofollow robots tag)
}

export interface Service {
  id: string;
  title: string;
  description: string;
  icon: string;
  price: string;
}

export interface NavItem {
  label: string;
  to: string; // URL path or Hash
  isExternalRoute?: boolean; // True if it leads to a separate page like /blog
}

export interface Inquiry {
  id: string;
  date?: string; // Legacy string date
  created_at?: string; // DB timestamp
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}
