// The Home page's built-in (hardcoded) sections, each wrapped in Home.tsx
// with a visibility check against StoreSettings.homepageSections. Separate
// from the admin's Elementor "Sections" builder (which adds brand-new,
// freely designed sections) — this just lets an admin show/hide the
// sections that already ship with the page.
export interface HomepageSectionDef {
  key: string;
  label: string;
  description?: string;
}

export const HOMEPAGE_SECTIONS: HomepageSectionDef[] = [
  { key: "hero", label: "Hero Banner", description: "Top banner with the main heading, action buttons, and live counter card." },
  { key: "quickActionsAndBanner", label: "Quick Actions & Promo Banner Slider" },
  { key: "spiritualServicesCards", label: "Quick Service Cards", description: "Istikhara, Dua, Ism-e-Azam quick-access cards." },
  { key: "productCarousel", label: "Spiritual Essentials", description: "Store product carousel." },
  { key: "shopByCategory", label: "Shop By Category" },
  { key: "servicesSection", label: "Spiritual Solutions (Services) Section" },
  { key: "happyClients", label: "Our Happy Clients" },
  { key: "about", label: "About Section" },
  { key: "collectivePrayer", label: "Collective Prayer Section" },
  { key: "whyChooseUs", label: "Divine Guidance & Why Choose Us" },
  { key: "ismEAzam", label: "Get Ism-e-Azam Section" },
  { key: "blogCarousel", label: "Blog Carousel Section" },
  { key: "newsletterCta", label: "Seek the Light (Newsletter / Contact)" },
];

// A section with no explicit entry is visible — this keeps every existing
// site (saved before this feature existed) rendering exactly as before.
export function isHomepageSectionVisible(
  visibility: Record<string, boolean> | undefined,
  key: string
): boolean {
  if (!visibility) return true;
  return visibility[key] !== false;
}

export function isHomepageSectionRemoved(removed: string[] | undefined, key: string): boolean {
  return !!removed && removed.includes(key);
}

// What the admin's "Edit" button should tell them for each section — these
// are hand-coded page sections, not saved records, so there's no generic
// content editor to open. Where part of a section's content genuinely is
// already editable elsewhere (e.g. the banner slider, testimonials), this
// points at that tab; otherwise it says plainly that changing the text/
// design means asking for a code change.
export interface HomepageSectionEditInfo {
  existingTab?: string; // display label for the admin tab that already edits (part of) this section's content
  tabKey?: string; // that tab's actual key, for an admin shell that can navigate to it directly
  note: string;
}

export const HOMEPAGE_SECTION_EDIT_INFO: Record<string, HomepageSectionEditInfo> = {
  hero: {
    note: "This section's heading, subtitle, buttons, and counter card are built into the page's design, not stored content. To change the text or image, describe what you'd like updated and ask for a code change.",
  },
  quickActionsAndBanner: {
    existingTab: "Banners",
    tabKey: "banners",
    note: "The promo slides shown here are managed in the Banners tab. The quick-action buttons alongside it are built into the page and need a code change to update.",
  },
  spiritualServicesCards: {
    note: "These quick-access cards (Istikhara, Dua, Ism-e-Azam) are built into the page's design. To change their text or links, ask for a code change.",
  },
  productCarousel: {
    existingTab: "Manage Products",
    tabKey: "products",
    note: "The products shown here come straight from your product catalog — edit them in Manage Products. The section's heading/subtitle text is built into the page and needs a code change to update.",
  },
  shopByCategory: {
    existingTab: "Manage Products",
    tabKey: "products",
    note: "The products behind each tab come from your product catalog — edit them in Manage Products. The tab labels and trust badges are built into the page and need a code change to update.",
  },
  servicesSection: {
    note: "This section's content is built into the page's design, not stored content. To change the text or layout, describe what you'd like updated and ask for a code change.",
  },
  happyClients: {
    existingTab: "Testimonials",
    tabKey: "testimonials",
    note: "The testimonial quotes shown here are managed in the Testimonials tab. The stats row (e.g. happy clients count) is built into the page and needs a code change to update.",
  },
  about: {
    note: "This section's content is built into the page's design, not stored content. To change the text or image, describe what you'd like updated and ask for a code change.",
  },
  collectivePrayer: {
    note: "This section's content is built into the page's design, not stored content. To change the text or image, describe what you'd like updated and ask for a code change.",
  },
  whyChooseUs: {
    note: "This section's content is built into the page's design, not stored content. To change the text or feature cards, describe what you'd like updated and ask for a code change.",
  },
  ismEAzam: {
    note: "This section's content is built into the page's design, not stored content. To change the text or image, describe what you'd like updated and ask for a code change.",
  },
  blogCarousel: {
    existingTab: "Manage Blog",
    tabKey: "blog",
    note: "The articles shown here come straight from your blog — edit, publish, or reorder them in Manage Blog.",
  },
  newsletterCta: {
    note: "This section's content is built into the page's design, not stored content. To change the text, describe what you'd like updated and ask for a code change.",
  },
};

// Resolves to the full, de-duplicated key list in display order: saved
// custom order first (dropping any key that no longer exists), then any
// section missing from it appended in its original HOMEPAGE_SECTIONS
// position — so a newly added section always shows up even if the admin
// never touched reordering.
export function getOrderedHomepageSectionKeys(order: string[] | undefined): string[] {
  const known = new Set(HOMEPAGE_SECTIONS.map((s) => s.key));
  const fromOrder = (order || []).filter((k) => known.has(k));
  const remaining = HOMEPAGE_SECTIONS.map((s) => s.key).filter((k) => !fromOrder.includes(k));
  return [...fromOrder, ...remaining];
}

// CSS `order` value for one section — lets Home.tsx reorder its built-in
// sections purely via flex layout, without moving any JSX, so there's zero
// risk of breaking a section's own internal markup/positioning.
export function getHomepageSectionCssOrder(order: string[] | undefined, key: string): number {
  const keys = getOrderedHomepageSectionKeys(order);
  const idx = keys.indexOf(key);
  return idx === -1 ? keys.length : idx;
}
