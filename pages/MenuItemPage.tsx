import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Loader2, ArrowLeft, Home } from 'lucide-react';
import { usePageSections } from '../hooks/usePageSections';
import DynamicSection from '../components/DynamicSection';
import CategoryPageTemplate, { type CategoryGridItem } from '../components/CategoryPageTemplate';
import PageSectionsWithSpotlight from '../components/PageSectionsWithSpotlight';
import {
  type NavMenuItem,
  fetchNavMenuItemBySlug,
  fetchPublicNavMenu,
  groupIntoCategories,
  resolveItemHref,
  NAV_SECTION_LABELS,
} from '../lib/navMenuData';
import { supabase } from '../lib/supabase';
import { type BlogPost } from '../types';

// Renders the dedicated page an admin generated for a menu/sub-menu item
// (components/NavMenuManager.tsx -> "Create a dedicated page for this item").
// Header content comes from the item itself; sidebar lists its sibling
// menu items; body content is whatever's been designed in Admin > Page
// Sections for pageTarget "/menu/<slug>" (same system as /p/:slug pages).
export const MenuItemPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<NavMenuItem | null>(null);
  const [siblings, setSiblings] = useState<NavMenuItem[]>([]);
  // All top-level Spiritual Services categories, for the "more categories"
  // sidebar on a category's own page (components/CategoryPageTemplate.tsx).
  // Admin-managed per-category today via Admin > Nav Menus; a dedicated
  // "which categories show here" control can be added later if needed.
  const [topCategories, setTopCategories] = useState<NavMenuItem[]>([]);
  const [articles, setArticles] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  const { sections, loading: sectionsLoading } = usePageSections(`/menu/${slug || ''}`);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      if (!slug) {
        setItem(null);
        setLoading(false);
        return;
      }
      const { item: found } = await fetchNavMenuItemBySlug(slug);
      if (cancelled) return;
      setItem(found);

      if (found) {
        const sectionItems = await fetchPublicNavMenu(found.section);
        if (cancelled) return;

        if (found.relatedArticles.length > 0) {
          const { data: postsData } = await supabase.from('posts').select('*').in('id', found.relatedArticles);
          if (!cancelled && postsData) {
            // Preserve the admin-picked order (relatedArticles), not the DB's.
            const byId = new Map(postsData.map((p: any) => [p.id, p]));
            setArticles(
              found.relatedArticles
                .map((id) => byId.get(id))
                .filter(Boolean)
                .map((p: any) => ({
                  id: p.id,
                  title: p.title,
                  excerpt: p.excerpt,
                  content: p.content,
                  author: p.author,
                  date: p.date,
                  imageUrl: p.image_url,
                  category: p.category,
                })),
            );
          }
        } else {
          setArticles([]);
        }

        // Every item — a top-level Menu (e.g. "Healing Talismans") or a
        // nested Sub Menu (e.g. "OCD") — gets grouped the same way,
        // regardless of section: a Menu's "related" grid is its own
        // children, a Sub Menu's is its siblings under the same parent.
        const categories = groupIntoCategories(sectionItems);
        setTopCategories(categories);
        if (found.parentId) {
          const parent = categories.find((c) => c.id === found.parentId);
          setSiblings(parent?.items || []);
        } else {
          const self = categories.find((c) => c.id === found.id);
          setSiblings(self?.items || []);
        }
      } else {
        setSiblings([]);
        setTopCategories([]);
        setArticles([]);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-spirit-600">
        <Loader2 className="w-10 h-10 animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-500">Loading page...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
          <Home className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-serif font-bold text-spirit-900 mb-2">Page Not Found</h2>
        <p className="text-sm text-slate-500 mb-6 leading-relaxed">
          This menu page doesn't exist or hasn't been published yet. Please check back soon or return to the homepage.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-spirit-900 text-white text-sm font-bold shadow-md hover:bg-spirit-800 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>
    );
  }

  // Spiritual Services items (every tab + sub-item) skip the hero+grid
  // template entirely and render exactly like a /p/:slug page (same format
  // as the Emotional & Spiritual Aura Detox page) — no mismatched colored
  // header or sibling grid stacked above the published content.
  if (item.section === 'spiritual_services_categories') {
    if (sectionsLoading) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-spirit-600">
          <Loader2 className="w-10 h-10 animate-spin mb-4" />
          <p className="text-sm font-semibold text-slate-500">Loading page...</p>
        </div>
      );
    }
    if (sections.length === 0) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
            <Home className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-spirit-900 mb-2">Page Under Construction</h2>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            This page hasn't been designed or published yet. Please check back soon or return to the homepage.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-spirit-900 text-white text-sm font-bold shadow-md hover:bg-spirit-800 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      );
    }
    return (
      <div className="w-full flex flex-col min-h-[70vh]">
        <PageSectionsWithSpotlight sections={sections} />
      </div>
    );
  }

  const bodyContent = sectionsLoading ? (
    <div className="py-16 flex justify-center text-slate-300">
      <Loader2 className="w-7 h-7 animate-spin" />
    </div>
  ) : sections.length > 0 ? (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <DynamicSection key={section.id} section={section} />
      ))}
    </div>
  ) : (
    <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center text-slate-400">
      <p className="text-sm font-semibold">This page's content hasn't been designed yet.</p>
      <p className="text-xs mt-1">
        An admin can add it in <span className="font-mono">Page Sections</span> targeting{' '}
        <code className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">/menu/{slug}</code>.
      </p>
    </div>
  );

  // Every item — a top-level Menu (e.g. "Healing Talismans") and a nested
  // Sub Menu item (e.g. "OCD") alike, in any section — gets the same
  // dedicated hero+grid+CTA+process+articles template
  // (components/CategoryPageTemplate.tsx), so admins can design/edit any
  // menu or sub-menu item's page the same way.
  //
  // The grid shows "related" items: a Menu's own Sub Menu items, or (for a
  // Sub Menu item itself) its siblings under the same parent Menu —
  // `siblings` already holds the right list either way; just exclude the
  // item itself.
  const gridItems: CategoryGridItem[] = siblings
    .filter((sibling) => sibling.id !== item.id)
    .map((sibling) => ({
      id: sibling.id,
      title: sibling.title,
      iconName: sibling.iconName,
      href: resolveItemHref(sibling),
    }));

  const otherCategories: CategoryGridItem[] = topCategories.map((cat) => ({
    id: cat.id,
    title: cat.title,
    iconName: cat.iconName,
    href: resolveItemHref(cat),
  }));

  return (
    <CategoryPageTemplate
      title={item.title}
      description={item.description}
      heroImageUrl={item.headerImageUrl}
      heroBgColor={item.bgColor}
      heroTextColor={item.textColor}
      gridItems={gridItems}
      extras={item.pageExtras}
      categories={otherCategories}
      categoriesLabel={NAV_SECTION_LABELS[item.section]}
      currentCategoryId={item.id}
      articles={articles}
    >
      <div className="max-w-7xl mx-auto w-full px-6 py-10">{bodyContent}</div>
    </CategoryPageTemplate>
  );
};

export default MenuItemPage;
