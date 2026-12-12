// Shared data layer for the three editable mega-menu sections in the header:
// "Spiritual Services" (categories + sub-items, and a flat services grid),
// "Aura Healing", and "Our Impact". Admins manage all of it from
// Admin > Nav Menus; Header.tsx renders whatever comes back from here.
import {
  type LucideIcon,
  Sparkles, Moon, Compass, Star, Wand2, Scissors, ScrollText, Gem, Landmark,
  Leaf, HeartPulse, HeartHandshake, TrendingUp, ShieldCheck, Mail, MessageCircle,
  Wrench, ShoppingBag, Pill, HandHeart, Crown, Plane, Brain, Gift, BookOpen,
  Heart, Briefcase, Baby, Stethoscope, Wind, Home, Sun, Eraser, ArrowUpRight,
  Zap, Flame, Eye, Lock, Shield, Users, Feather, Droplet, Package, FileText,
} from "lucide-react";
import { supabase } from "./supabase";
import navMenuSeed from "../data/navMenuSeed.json";
import { type CategoryPageExtras, parsePageExtras } from "./categoryPageExtras";

export type NavMenuSection =
  | "spiritual_services_categories"
  | "spiritual_services_grid"
  | "aura_healing"
  | "our_impact"
  | "contact_links";

// Human-readable label for each section, shared by the admin UI
// (components/NavMenuManager.tsx, components/MenuDisplayPicker.tsx) and the
// public dedicated-page template (pages/MenuItemPage.tsx).
export const NAV_SECTION_LABELS: Record<NavMenuSection, string> = {
  spiritual_services_categories: "Spiritual Services",
  spiritual_services_grid: "Spiritual Services — Grid",
  aura_healing: "Aura Healing",
  our_impact: "Our Impact",
  contact_links: "Contact Us",
};

export interface NavMenuItem {
  id: string;
  section: NavMenuSection;
  parentId: string | null;
  title: string;
  description: string;
  message: string;
  contributionText: string;
  badgeText: string;
  badgeColor: string;
  href: string;
  iconName: string;
  iconImageUrl: string;
  bgColor: string;
  iconColor: string;
  textColor: string;
  orderIndex: number;
  status: "active" | "inactive";
  // Dedicated, admin-designable page support (see pages/MenuItemPage.tsx)
  slug: string;
  pageEnabled: boolean;
  headerImageUrl: string;
  // Optional CTA strip + process section shown on category landing pages
  // (see components/CategoryPageTemplate.tsx)
  pageExtras: CategoryPageExtras;
  // Blog post ids chosen to show in the Articles section of this category's
  // page (only meaningful on a top-level category item).
  relatedArticles: string[];
}

export interface NavMenuCategory extends NavMenuItem {
  items: NavMenuItem[];
}

// Icon choices offered in the admin picker — covers every icon used by the
// current menu content plus a handful of common extras for new entries.
export const NAV_ICON_MAP: Record<string, LucideIcon> = {
  Sparkles, Moon, Compass, Star, Wand2, Scissors, ScrollText, Gem, Landmark,
  Leaf, HeartPulse, HeartHandshake, TrendingUp, ShieldCheck, Mail, MessageCircle,
  Wrench, ShoppingBag, Pill, HandHeart, Crown, Plane, Brain, Gift, BookOpen,
  Heart, Briefcase, Baby, Stethoscope, Wind, Home, Sun, Eraser, ArrowUpRight,
  Zap, Flame, Eye, Lock, Shield, Users, Feather, Droplet, Package, FileText,
};

export const NAV_ICON_NAMES = Object.keys(NAV_ICON_MAP).sort();

export const getNavIcon = (name: string): LucideIcon => NAV_ICON_MAP[name] || Sparkles;

export function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || "#9e164a").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(158,22,74,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

const mapRow = (row: any): NavMenuItem => ({
  id: row.id,
  section: row.section,
  parentId: row.parent_id ?? null,
  title: row.title || "",
  description: row.description || "",
  message: row.message || "",
  contributionText: row.contribution_text || "",
  badgeText: row.badge_text || "",
  badgeColor: row.badge_color || "",
  href: row.href || "",
  iconName: row.icon_name || "Sparkles",
  iconImageUrl: row.icon_image_url || "",
  bgColor: row.bg_color || "#9e164a",
  iconColor: row.icon_color || "#ffffff",
  textColor: row.text_color || "#9e164a",
  orderIndex: row.order_index ?? 0,
  status: row.status === "inactive" ? "inactive" : "active",
  slug: row.slug || "",
  pageEnabled: !!row.page_enabled,
  headerImageUrl: row.header_image_url || "",
  pageExtras: parsePageExtras(row.page_extras),
  relatedArticles: Array.isArray(row.related_articles) ? row.related_articles : [],
});

// Turns a title into a URL-safe slug, e.g. "Husband Wife Love" -> "husband-wife-love".
export function slugify(title: string): string {
  return (title || "")
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "page";
}

// Where a nav menu item should navigate to: its own generated page when the
// admin has turned that on for it, otherwise its manually-set href (unchanged
// behavior for every item created before this feature existed).
export function resolveItemHref(
  item: Pick<NavMenuItem, "id" | "section" | "pageEnabled" | "slug" | "href">,
): string {
  // A page explicitly designed with the Page Builder and attached here
  // (components/PageSectionBuilder.tsx -> "Add to Menu") always wins — it's
  // a deliberate admin choice to show that freely-built layout instead of
  // the auto-generated category template below.
  if (item.href && (item.href.startsWith("/p/") || item.href.startsWith("/page/"))) {
    return item.href;
  }
  // Every other Spiritual Services item — category or sub-item — always has
  // a dedicated page (components/CategoryPageTemplate.tsx via
  // pages/MenuItemPage.tsx). Falls back to the item's own id when no custom
  // slug has been set yet, so this works immediately with no admin setup.
  if (item.section === "spiritual_services_categories") {
    return `/menu/${item.slug || item.id}`;
  }
  if (item.pageEnabled && item.slug) return `/menu/${item.slug}`;
  return item.href;
}

const SEED_ITEMS: NavMenuItem[] = (navMenuSeed as any[]).map(mapRow);

const isMissingTableError = (error: any) =>
  !!error &&
  (error.code === "42P01" ||
    error.message?.includes("Could not find the table") ||
    error.message?.includes("does not exist"));

// Fetches every row for a section (used by the admin manager — includes
// inactive rows so they can be re-activated).
export async function fetchNavMenuSection(
  section: NavMenuSection,
): Promise<{ items: NavMenuItem[]; tableMissing: boolean }> {
  try {
    const { data, error } = await supabase
      .from("nav_menu_items")
      .select("*")
      .eq("section", section)
      .order("order_index", { ascending: true });

    if (error) {
      return { items: SEED_ITEMS.filter((i) => i.section === section), tableMissing: isMissingTableError(error) };
    }
    if (!data || data.length === 0) {
      return { items: SEED_ITEMS.filter((i) => i.section === section), tableMissing: false };
    }
    return { items: data.map(mapRow), tableMissing: false };
  } catch (e) {
    console.warn("Failed to fetch nav_menu_items:", e);
    return { items: SEED_ITEMS.filter((i) => i.section === section), tableMissing: false };
  }
}

// Fetches only active rows for the public site, and (for the categories
// section) nests sub-items under their parent category.
export async function fetchPublicNavMenu(section: NavMenuSection): Promise<NavMenuItem[]> {
  const { items } = await fetchNavMenuSection(section);
  return items.filter((i) => i.status === "active");
}

// Looks up a single active item by its generated-page slug (used by
// pages/MenuItemPage.tsx to render /menu/:slug).
export async function fetchNavMenuItemBySlug(
  slugOrId: string,
): Promise<{ item: NavMenuItem | null; tableMissing: boolean }> {
  try {
    let { data, error } = await supabase
      .from("nav_menu_items")
      .select("*")
      .eq("slug", slugOrId)
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

    // Falls back to the raw item id — resolveItemHref() uses this for every
    // Spiritual Services item that hasn't been given a custom slug yet.
    if (!error && !data) {
      const byId = await supabase
        .from("nav_menu_items")
        .select("*")
        .eq("id", slugOrId)
        .eq("status", "active")
        .limit(1)
        .maybeSingle();
      data = byId.data;
      error = byId.error;
    }

    if (error) return { item: null, tableMissing: isMissingTableError(error) };
    return { item: data ? mapRow(data) : null, tableMissing: false };
  } catch (e) {
    console.warn("Failed to fetch nav_menu_items by slug:", e);
    return { item: null, tableMissing: false };
  }
}

export function groupIntoCategories(items: NavMenuItem[]): NavMenuCategory[] {
  const categories = items.filter((i) => !i.parentId).sort((a, b) => a.orderIndex - b.orderIndex);
  return categories.map((cat) => ({
    ...cat,
    items: items.filter((i) => i.parentId === cat.id).sort((a, b) => a.orderIndex - b.orderIndex),
  }));
}

export interface FeaturablePageOption {
  id: string;
  title: string;
  pageTarget: string;
}

export interface FeaturablePageGroup {
  label: string;
  options: FeaturablePageOption[];
}

// Every live Aura Healing + Spiritual Services page (tabs and sub-items
// alike), grouped for the "Feature On These Pages" picker in Admin > Blog
// (components/elementor/DynamicPageArticles.tsx renders whatever gets
// picked, matched by `pageTarget`). Pulled live from nav_menu_items so it
// always reflects whatever an admin has actually set up, with no separate
// list to keep in sync.
export async function fetchFeaturablePageGroups(): Promise<FeaturablePageGroup[]> {
  const [auraItems, servicesItems] = await Promise.all([
    fetchPublicNavMenu("aura_healing"),
    fetchPublicNavMenu("spiritual_services_categories"),
  ]);

  const groups: FeaturablePageGroup[] = [];

  if (auraItems.length > 0) {
    groups.push({
      label: NAV_SECTION_LABELS.aura_healing,
      options: auraItems
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((item) => ({ id: item.id, title: item.title, pageTarget: resolveItemHref(item) })),
    });
  }

  const serviceCategories = groupIntoCategories(servicesItems);
  serviceCategories.forEach((cat) => {
    groups.push({
      label: cat.title,
      options: [
        { id: cat.id, title: `${cat.title} (category page)`, pageTarget: resolveItemHref(cat) },
        ...cat.items.map((item) => ({ id: item.id, title: item.title, pageTarget: resolveItemHref(item) })),
      ],
    });
  });

  return groups;
}

export const NAV_MENU_ITEMS_TABLE_SQL = `-- NAV MENU ITEMS (Spiritual Services categories, Aura Healing, Our Impact, Contact Us)
create table if not exists public.nav_menu_items (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  section text not null check (section in ('spiritual_services_categories', 'spiritual_services_grid', 'aura_healing', 'our_impact', 'contact_links')),
  parent_id uuid references public.nav_menu_items(id) on delete cascade,
  title text not null,
  description text default '',
  message text default '',
  contribution_text text default '',
  badge_text text default '',
  badge_color text default '',
  href text default '',
  icon_name text default 'Sparkles',
  icon_image_url text default '',
  bg_color text default '#9e164a',
  icon_color text default '#ffffff',
  text_color text default '#9e164a',
  order_index int default 0,
  status text default 'active',
  slug text default '',
  page_enabled boolean default false,
  header_image_url text default '',
  page_extras jsonb default '{}'::jsonb,
  related_articles jsonb default '[]'::jsonb
);
alter table public.nav_menu_items enable row level security;
drop policy if exists "Enable all access for all users" on public.nav_menu_items;
create policy "Enable all access for all users" on public.nav_menu_items for all using (true) with check (true);

-- One-time migration for tables created before the dedicated-page feature:
-- safe to re-run, adds the new columns and widens the section check.
alter table public.nav_menu_items add column if not exists slug text default '';
alter table public.nav_menu_items add column if not exists page_enabled boolean default false;
alter table public.nav_menu_items add column if not exists header_image_url text default '';
alter table public.nav_menu_items add column if not exists page_extras jsonb default '{}'::jsonb;
alter table public.nav_menu_items add column if not exists related_articles jsonb default '[]'::jsonb;
alter table public.nav_menu_items drop constraint if exists nav_menu_items_section_check;
alter table public.nav_menu_items add constraint nav_menu_items_section_check
  check (section in ('spiritual_services_categories', 'spiritual_services_grid', 'aura_healing', 'our_impact', 'contact_links'));
create unique index if not exists nav_menu_items_slug_key on public.nav_menu_items (slug) where slug <> '';

-- Seed with the current (real) menu content so the admin starts from
-- today's live site instead of an empty list. Safe to re-run.
insert into public.nav_menu_items (id, section, parent_id, title, description, message, contribution_text, badge_text, badge_color, href, icon_name, icon_image_url, bg_color, icon_color, text_color, order_index, status) values
  ('3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'spiritual_services_categories', null, 'Healing Talismans', '', '', '', '', '', '/services?category=healing-talismans', 'HeartPulse', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('f607da42-1e23-4cba-a08a-755610ac0639', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'OCD', '', '', '', '', '', '/services?category=healing-talismans&service=ocd', 'HeartPulse', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('ac485059-db6a-4683-a9a0-20ad1f9328ad', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Depression', '', '', '', '', '', '/services?category=healing-talismans&service=depression', 'HeartPulse', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('9dc0debb-797a-4c74-909b-8ae39e3fd4d6', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Panic Attacks', '', '', '', '', '', '/services?category=healing-talismans&service=panic-attacks', 'HeartPulse', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('e46cc42c-5490-440e-a63f-4d64aaa3e08d', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Migraine', '', '', '', '', '', '/services?category=healing-talismans&service=migraine', 'HeartPulse', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('9bb7cb16-0c7b-4005-af2b-35e7ef75eb51', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Anxiety', '', '', '', '', '', '/services?category=healing-talismans&service=anxiety', 'HeartPulse', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('0e8c8b5a-a6e3-4846-8e4e-9887991b61b8', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Psoriasis', '', '', '', '', '', '/services?category=healing-talismans&service=psoriasis', 'HeartPulse', '', '#f43f5e', '#ffffff', '#f43f5e', 5, 'active'),
  ('9108500f-50b3-490e-a1a8-1c01ccd6050d', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'See All', '', '', '', '', '', '/services?category=healing-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 6, 'active'),
  ('9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'spiritual_services_categories', null, 'Love Talismans', '', '', '', '', '', '/services?category=love-talismans', 'HeartHandshake', '', '#f43f5e', '#ffffff', '#f43f5e', 1, 'active'),
  ('cc26fbb3-ee3f-4da9-a703-5022b7104f42', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Siblings Love', '', '', '', '', '', '/p/siblings-love', 'HeartHandshake', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('8420a568-4f3d-45be-9c49-e279f8a902b7', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Husband Wife Love', '', '', '', '', '', '/services?category=love-talismans&service=husband-wife-love', 'HeartHandshake', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('6a63fdd3-4354-47ea-bb69-a09a1c118cfd', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Love Marriage', '', '', '', '', '', '/services?category=love-talismans&service=love-marriage', 'HeartHandshake', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('f116a4c9-83e1-4586-b789-810524173ff3', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Ex Love Back', '', '', '', '', '', '/services?category=love-talismans&service=ex-love-back', 'HeartHandshake', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('366e55e6-5d68-4562-93aa-625f4af5c36a', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'To Make Child Obedient', '', '', '', '', '', '/services?category=love-talismans&service=to-make-child-obedient', 'HeartHandshake', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('68da6d98-6fe4-4fba-8519-c3ddd114f181', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Friend’s Love', '', '', '', '', '', '/services?category=love-talismans&service=friend-s-love', 'HeartHandshake', '', '#f43f5e', '#ffffff', '#f43f5e', 5, 'active'),
  ('50b928e8-5e98-468d-b105-a78dd6c02919', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'See All', '', '', '', '', '', '/services?category=love-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 6, 'active'),
  ('f850a01d-df3a-4cb7-9e45-589da85d4521', 'spiritual_services_categories', null, 'Success Talismans', '', '', '', '', '', '/services?category=success-talismans', 'TrendingUp', '', '#10b981', '#ffffff', '#10b981', 2, 'active'),
  ('a461b82c-ba51-4fb1-b236-31636892badc', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Business Success', '', '', '', '', '', '/services?category=success-talismans&service=business-success', 'TrendingUp', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('cca63e3e-821c-4711-9e78-9cf5b4feb938', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Exams Success', '', '', '', '', '', '/services?category=success-talismans&service=exams-success', 'TrendingUp', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('d41b0256-f0c9-4b2a-b1a5-fe441d024d86', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Travel Success', '', '', '', '', '', '/services?category=success-talismans&service=travel-success', 'TrendingUp', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('a51ae61a-2954-489a-80db-b53236079c0a', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Court Case Success', '', '', '', '', '', '/services?category=success-talismans&service=court-case-success', 'TrendingUp', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('6e3482ee-97c0-4d2c-8d1c-a3abd0833b88', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'See All', '', '', '', '', '', '/services?category=success-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 4, 'active'),
  ('a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'spiritual_services_categories', null, 'Wealth Talismans', '', '', '', '', '', '/services?category=wealth-talismans', 'Landmark', '', '#f59e0b', '#ffffff', '#f59e0b', 3, 'active'),
  ('97981caf-420c-438d-bf51-4ececf8b2c8e', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Debt Relief', '', '', '', '', '', '/services?category=wealth-talismans&service=debt-relief', 'Landmark', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('606b1589-9d7d-4231-85d6-0a2a907aac14', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Stuck Money', '', '', '', '', '', '/services?category=wealth-talismans&service=stuck-money', 'Landmark', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('ece681af-2952-4893-87bf-f5eba5877707', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Investment', '', '', '', '', '', '/services?category=wealth-talismans&service=investment', 'Landmark', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('0062d53e-c67e-4848-9d10-23cbeba22a91', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Customer Attraction', '', '', '', '', '', '/services?category=wealth-talismans&service=customer-attraction', 'Landmark', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('f46fea6a-c049-48b6-8e81-0ebe800b2d00', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Financial Blockages', '', '', '', '', '', '/services?category=wealth-talismans&service=financial-blockages', 'Landmark', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('75728181-b2ac-4009-b5b9-3b0d316c9fd8', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'See All', '', '', '', '', '', '/services?category=wealth-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('f031f235-af43-4c76-acc3-daf791a11497', 'spiritual_services_categories', null, 'Pregnancy Talismans', '', '', '', '', '', '/services?category=pregnancy-talismans', 'Baby', '', '#ec4899', '#ffffff', '#ec4899', 4, 'active'),
  ('ea880101-5f4f-4c72-8e5e-d5d5f1876213', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'For Baby Boy', '', '', '', '', '', '/services?category=pregnancy-talismans&service=for-baby-boy', 'Baby', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('784bb226-d78a-43cc-a535-3de0717759a8', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'For Baby Girl', '', '', '', '', '', '/services?category=pregnancy-talismans&service=for-baby-girl', 'Baby', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('9781a7c4-ac30-458d-a728-17213df25d3c', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'Get Pregnant', '', '', '', '', '', '/services?category=pregnancy-talismans&service=get-pregnant', 'Baby', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('6cd21fde-54bf-4271-b00f-321cde8cfdb3', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'Miscarriages', '', '', '', '', '', '/services?category=pregnancy-talismans&service=miscarriages', 'Baby', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('fc6e2beb-a7cb-4e19-bc9c-d6700177be13', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'Infertility', '', '', '', '', '', '/services?category=pregnancy-talismans&service=infertility', 'Baby', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('63bf5495-c7e9-4775-8296-6f67a1c65f90', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'See All', '', '', '', '', '', '/services?category=pregnancy-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('f8ee8fdb-5b39-4447-a875-2428c7e35303', 'spiritual_services_categories', null, 'Protection Talismans', '', '', '', '', '', '/services?category=protection-talismans', 'ShieldCheck', '', '#2563eb', '#ffffff', '#2563eb', 5, 'active'),
  ('af39e3f2-be10-4963-a3a2-3aed2e4edd7c', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Evil Energies', '', '', '', '', '', '/services?category=protection-talismans&service=evil-energies', 'ShieldCheck', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('dac23a50-9663-4cf7-9745-a275bd08be51', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Evil Eye', '', '', '', '', '', '/services?category=protection-talismans&service=evil-eye', 'ShieldCheck', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('cd8d7592-e09b-4b74-ab51-019c3f6ba21a', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Obsessive Spirit Detachment', '', '', '', '', '', '/services?category=protection-talismans&service=obsessive-spirit-detachment', 'ShieldCheck', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('fa0409ad-ad76-468d-bbf5-3c36c8f7243a', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Sleep Paralysis', '', '', '', '', '', '/services?category=protection-talismans&service=sleep-paralysis', 'ShieldCheck', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('b8d8ef9c-32ed-49ca-ac53-fb837857c861', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Black Magic', '', '', '', '', '', '/services?category=protection-talismans&service=black-magic', 'ShieldCheck', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('ab52baab-6ce7-4e6c-9c5a-9b1cc98419bb', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'See All', '', '', '', '', '', '/services?category=protection-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('5ed619ce-6af1-4326-8c8e-91aac3358505', 'spiritual_services_categories', null, 'Employees Talismans', '', '', '', '', '', '/services?category=employees-talismans', 'Briefcase', '', '#0891b2', '#ffffff', '#0891b2', 6, 'active'),
  ('c099055b-d273-4d36-8d36-d2b77477db88', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'For Strict Boss', '', '', '', '', '', '/services?category=employees-talismans&service=for-strict-boss', 'Briefcase', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('4b11c17f-5783-4025-8e90-2cfe971d0742', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'For Promotion', '', '', '', '', '', '/services?category=employees-talismans&service=for-promotion', 'Briefcase', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('7aff67be-ed0e-4046-99b6-ca631d359220', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'Make Boss Nice', '', '', '', '', '', '/services?category=employees-talismans&service=make-boss-nice', 'Briefcase', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('b9595d08-4d1b-4612-8b4c-2f442adeb788', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'Jealous Co-Workers', '', '', '', '', '', '/services?category=employees-talismans&service=jealous-co-workers', 'Briefcase', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('28d054e9-06c5-4d73-afd5-b3bc79b76d33', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'Salary and Commission', '', '', '', '', '', '/services?category=employees-talismans&service=salary-and-commission', 'Briefcase', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('83427944-87fe-49e2-b5bd-7fdd1926ca81', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'See All', '', '', '', '', '', '/services?category=employees-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('955a5120-7b48-4a03-a3b1-1040820dc7da', 'spiritual_services_grid', null, 'ROHANI ILAJ & SHIFA', 'Quranic healing for spiritual & physical distress', '', '', '', '', '/services', 'ShieldCheck', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('84745f5a-bd82-4d4a-a42a-fa60ecf54e23', 'spiritual_services_grid', null, 'ISTIKHARA', 'Prophetic spiritual guidance for life decisions', '', '', 'Free Service', '#2563eb', '/istikhara', 'Compass', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('116b82da-3d28-405b-9ad1-991edfd766b7', 'spiritual_services_grid', null, 'QURANI TAWEEZAT', 'Authentic hand-written taweez & sacred naqsh', '', '', '', '', '/store?category=Qurani%20Taweezat', 'ScrollText', '', '#00d084', '#ffffff', '#00d084', 2, 'active'),
  ('a19bcf7d-501d-45d2-83d0-48be2f528fc2', 'spiritual_services_grid', null, 'PERSONALIZED SACRED DHIKR/ISME AZAM', 'Personalized divine names calculation & recitation', '', '', '', '', '/ism-e-azam', 'Crown', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('72455b0d-8f00-46a1-b44d-773591b215fe', 'spiritual_services_grid', null, 'SCHOLAR CONSULTATION', 'Direct 1-on-1 private spiritual scholar guidance', '', '', 'WhatsApp Live', '#06b6d4', '/contact', 'MessageCircle', '', '#06b6d4', '#ffffff', '#06b6d4', 4, 'active'),
  ('090598be-bedf-4a12-8e02-925fdf88782a', 'spiritual_services_grid', null, 'SUBMIT PRAY REQUEST', 'Join 24,850+ believers in weekly collective prayers', '', '', '', '', '/dua', 'HandHeart', '', '#3b82f6', '#ffffff', '#3b82f6', 5, 'active'),
  ('064a70c4-e009-4fc1-8151-93c1261ca044', 'spiritual_services_grid', null, 'HIKMAT MEDICINES', 'Traditional pure herbal & Unani shifa formulas', '', '', '', '', '/store?category=Hikmat%20Medicines', 'Pill', '', '#0284c7', '#ffffff', '#0284c7', 6, 'active'),
  ('0631e3d8-aab1-448a-ae2f-5f78f625533d', 'spiritual_services_grid', null, 'SPIRITUAL RINGS', 'Blessed Aqeeq, Feroza & energized sacred rings', '', '', 'Energized', '#1e293b', '/store?category=Spiritual%20Rings', 'Gem', '', '#1e293b', '#ffffff', '#1e293b', 7, 'active'),
  ('f1a09cbc-cceb-4d8d-9ece-27df81dc2b21', 'spiritual_services_grid', null, 'MEDITATION', 'Heart tranquility, mindfulness & divine remembrance', '', '', '', '', '/dashboard?tab=muraqba', 'Brain', '', '#f97316', '#ffffff', '#f97316', 8, 'active'),
  ('6fbe0e50-7827-4b13-8abb-dffe1d0ebb0a', 'spiritual_services_grid', null, 'SPECIAL SPIRITUAL KITS', 'Complete all-in-one protection & barakah packages', '', '', '', '', '/store?category=Spiritual%20Kits', 'Sparkles', '', '#f43f5e', '#ffffff', '#f43f5e', 9, 'active'),
  ('9028173c-95ec-476d-b03c-a5371cd5a647', 'aura_healing', null, 'Emotional & Spiritual Aura Detox', 'A deep spiritual reset that releases stored grief, anxiety, and spiritual fatigue so your mind and soul can regain natural balance.', '', '', '', '', '/p/aura-emotional-detox', 'Wind', '', '#06b6d4', '#ffffff', '#06b6d4', 0, 'active'),
  ('17872376-26d9-45d9-8b31-d1bdbacbf4af', 'aura_healing', null, 'Home & Workplace Aura Cleansing', 'Purifying living spaces, bedrooms, or business premises from heavy energy, frequent arguments, and spiritual disturbances to restore harmony and barakah.', '', '', '', '', '/p/aura-home-workplace-cleansing', 'Home', '', '#f97316', '#ffffff', '#f97316', 1, 'active'),
  ('e09988c5-3b01-4a76-b1fb-82474eb1f6b3', 'aura_healing', null, 'Aura Protection Talisman', 'A personalized sacred Naqsh prepared with specific Quranic verses and your name to serve as a continuous spiritual shield wherever you go.', '', '', '', '', '/p/aura-protection-talisman', 'ShieldCheck', '', '#2563eb', '#ffffff', '#2563eb', 2, 'active'),
  ('ca57e042-0e56-49b1-8fde-50854c7d98a0', 'aura_healing', null, 'Positive Energy & Attraction Aura', 'Spiritual alignment aimed at enhancing your natural charisma, warmth, and social harmony so people respond to you with respect and kindness.', '', '', '', '', '/p/aura-positive-energy', 'Sun', '', '#eab308', '#ffffff', '#eab308', 3, 'active'),
  ('61f849c0-0d14-4b80-8629-2a3205c904fe', 'aura_healing', null, 'Remove Negative Energy from Aura', 'Targeted spiritual clearing designed to extract lingering heaviness, bad luck, and emotional exhaustion absorbed from toxic people or stressful environments.', '', '', '', '', '/p/aura-remove-negative-energy', 'Eraser', '', '#64748b', '#ffffff', '#64748b', 4, 'active'),
  ('8518565c-9fd0-47af-87ce-ca3dc49df925', 'our_impact', null, 'Sponsor a Sacred Quran Preservation Box (Sadaqah Jariyah)', 'A lasting Sadaqah Jariyah that keeps the Quran preserved for generations', 'Help protect sacred Islamic pages from disrespect. Sponsor a dedicated Quran Box in Lahore inscribed with your name or a loved one’s name—our ground team collects and preserves every page with utmost reverence.', 'Contribution: $5 per Box (Photo proof sent to you)', '', '', '', 'BookOpen', '', '#00b48f', '#ffffff', '#00b48f', 0, 'active'),
  ('bc72ccad-7758-4db6-9b09-bbb8a94294cf', 'our_impact', null, 'Gift the Reward of Dhikr — $1 per Digital Tasbih Counter', 'Fund unlimited dhikr and share endlessly in its reward', 'Put a digital Tasbih counter in the hands of a believer and earn continuous spiritual reward every time they remember Allah. A simple $1 gift sparks thousands of daily prayers.', 'Contribution: $1 per Counter (or $10 for 10 Counters)', '', '', '', 'Gift', '', '#8b3dff', '#ffffff', '#8b3dff', 1, 'active'),
  ('f5aa56c4-95cc-49af-9e14-45f599df5c66', 'our_impact', null, 'Direct Sadaqah & Family Relief Distribution', 'Deliver direct relief and support to families in need', '100% of your Sadaqah reaches verified, deserving families in Pakistan for daily food, cash, groceries, and essential household support—delivered with dignity and video transparency.', 'Contribution: $10, $25, $50, or Any Custom Amount', '', '', '', 'HandHeart', '', '#f82b7b', '#ffffff', '#f82b7b', 2, 'active'),
  ('1e6b2fec-f900-424f-b1f0-5f40dea77eaa', 'our_impact', null, 'Urgent Medical Aid & Doctor Fee Support (On-Need Basis)', 'Cover urgent doctor fees and medical expenses on a need basis', 'When an underprivileged patient cannot afford life-saving medicines or a doctor’s consultation fee, your donation steps in immediately. Executed strictly on an urgent, case-by-case need basis to restore health and hope.', 'Contribution: Any Amount (General Medical Fund)', '', '', '', 'Stethoscope', '', '#2563eb', '#ffffff', '#2563eb', 3, 'active'),
  ('e4389040-503d-4817-a97a-ff08c4a2b221', 'our_impact', null, 'Burial Assistance & Grave Restoration', 'Support dignified burials and restore neglected graves', 'When an underprivileged family loses a loved one, we step in to help cover essential burial and shroud (Kafan-Dafan) expenses so the deceased is laid to rest with full Islamic honor. Whenever a need arises, we also restore and reinforce damaged or neglected graves to preserve the dignity of the departed as an act of lasting Sadaqah Jariyah.', 'Contribution: Any Amount (Burial & Grave Care Fund)', '', '', '', 'Landmark', '', '#475569', '#ffffff', '#475569', 4, 'active'),
  ('00000000-0000-4000-8000-000000000101', 'contact_links', null, 'Get In Touch', 'Send us a message and our team will respond within 24 hours', '', '', '', '', '/contact', 'Mail', '', '#9e164a', '#ffffff', '#9e164a', 0, 'active'),
  ('00000000-0000-4000-8000-000000000102', 'contact_links', null, 'Chat With Us', 'Start a live conversation with our support team', '', '', '', '', '/contact', 'MessageCircle', '', '#10b981', '#ffffff', '#10b981', 1, 'active'),
  ('00000000-0000-4000-8000-000000000103', 'contact_links', null, 'Orders & Billing', 'Track your orders, invoices, and payment status', '', '', '', '', '/dashboard?tab=orders', 'Package', '', '#f97316', '#ffffff', '#f97316', 2, 'active'),
  ('00000000-0000-4000-8000-000000000104', 'contact_links', null, 'Consultation Support', 'Get personal guidance from our spiritual consultation team', '', '', '', '', '/contact', 'Wrench', '', '#8b3dff', '#ffffff', '#8b3dff', 3, 'active'),
  ('00000000-0000-4000-8000-000000000105', 'contact_links', null, 'FAQs & Guides', 'Find answers to common questions and helpful how-to guides', '', '', '', '', '/faq', 'FileText', '', '#64748b', '#ffffff', '#64748b', 4, 'active')
on conflict (id) do nothing;
`;
