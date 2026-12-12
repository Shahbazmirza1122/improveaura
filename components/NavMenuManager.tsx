import React, { useEffect, useMemo, useState } from "react";
import {
  Plus, Trash2, Pencil, Check, X, AlertCircle, Copy, ChevronDown, ChevronRight,
  MoveUp, MoveDown, EyeOff, Eye, Layers, Grid3x3, Wind, HandHeart, Loader2, Image as ImageIcon,
  Mail, FileCode2, PanelLeft, PanelRight, Globe2, Megaphone,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import {
  NavMenuItem,
  NavMenuSection,
  NAV_ICON_MAP,
  NAV_ICON_NAMES,
  NAV_MENU_ITEMS_TABLE_SQL,
  fetchNavMenuSection,
  getNavIcon,
  groupIntoCategories,
  slugify,
} from "../lib/navMenuData";
import { getStoreSettings, saveStoreSettings } from "../data/storeSettings";
import { type CategoryPageExtras, DEFAULT_PAGE_EXTRAS, parsePageExtras, HERO_IMAGE_TRANSITIONS, HERO_TEXT_ANIMATIONS } from "../lib/categoryPageExtras";
import { AdminSession, adminDb } from "../lib/adminAuth";

interface NavMenuManagerProps {
  session: AdminSession;
  onNotification?: (msg: string) => void;
}

// Every section supports nested sub-items (a top-level entry can have
// children, shown as an expandable row — see groupIntoCategories() in
// lib/navMenuData.ts, which is generic over all sections). `hasDescription`
// just controls whether the Short Description field is shown in the form —
// the Spiritual Services categories don't use it (Header.tsx never renders
// a description for them), the rest do.
const SECTION_TABS: { key: NavMenuSection; label: string; icon: React.ElementType; hasDescription?: boolean }[] = [
  { key: "spiritual_services_categories", label: "Spiritual Services — Categories", icon: Layers },
  { key: "spiritual_services_grid", label: "Spiritual Services — Grid", icon: Grid3x3, hasDescription: true },
  { key: "aura_healing", label: "Aura Healing", icon: Wind, hasDescription: true },
  { key: "our_impact", label: "Our Impact", icon: HandHeart, hasDescription: true },
  { key: "contact_links", label: "Contact Us", icon: Mail, hasDescription: true },
];

type FormState = {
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
  status: "active" | "inactive";
  slug: string;
  pageEnabled: boolean;
  headerImageUrl: string;
  pageExtras: CategoryPageExtras;
  relatedArticles: string[];
};

const emptyForm: FormState = {
  title: "",
  description: "",
  message: "",
  contributionText: "",
  badgeText: "",
  badgeColor: "#2563eb",
  href: "",
  iconName: "Sparkles",
  iconImageUrl: "",
  bgColor: "#9e164a",
  iconColor: "#ffffff",
  textColor: "#9e164a",
  status: "active",
  slug: "",
  pageEnabled: false,
  headerImageUrl: "",
  pageExtras: DEFAULT_PAGE_EXTRAS,
  relatedArticles: [],
};

const toForm = (item: NavMenuItem): FormState => ({
  title: item.title,
  description: item.description,
  message: item.message,
  contributionText: item.contributionText,
  badgeText: item.badgeText,
  badgeColor: item.badgeColor || "#2563eb",
  href: item.href,
  iconName: item.iconName,
  iconImageUrl: item.iconImageUrl,
  bgColor: item.bgColor,
  iconColor: item.iconColor,
  textColor: item.textColor,
  status: item.status,
  slug: item.slug || "",
  pageEnabled: item.pageEnabled || false,
  headerImageUrl: item.headerImageUrl || "",
  pageExtras: parsePageExtras(item.pageExtras),
  relatedArticles: item.relatedArticles || [],
});

export const NavMenuManager: React.FC<NavMenuManagerProps> = ({ session, onNotification }) => {
  const [activeSection, setActiveSection] = useState<NavMenuSection>("spiritual_services_categories");
  const [items, setItems] = useState<NavMenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formParentId, setFormParentId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<NavMenuItem | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [sidebarPosition, setSidebarPosition] = useState<"left" | "right">(
    getStoreSettings().menuPages?.sidebarPosition || "left",
  );
  // Blog posts available to pick from for a category's Articles section
  // (components/CategoryPageTemplate.tsx). Loaded once, lazily.
  const [availablePosts, setAvailablePosts] = useState<{ id: string; title: string }[] | null>(null);
  const [articleSearch, setArticleSearch] = useState("");

  const notify = (msg: string) => onNotification && onNotification(msg);
  const sectionMeta = SECTION_TABS.find((s) => s.key === activeSection)!;
  const isCategoriesSection = activeSection === "spiritual_services_categories";
  const hasDescriptionField = !!sectionMeta.hasDescription;

  useEffect(() => {
    loadSection(activeSection);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const loadAvailablePosts = async () => {
    if (availablePosts !== null) return;
    const { data } = await supabase
      .from("posts")
      .select("id, title, category")
      .neq("category", "_page_section_")
      .neq("category", "_form_lead_")
      .neq("category", "_banner_")
      .neq("category", "_blog_section_")
      .order("created_at", { ascending: false });
    setAvailablePosts((data || []).map((p: any) => ({ id: p.id, title: p.title })));
  };

  const loadSection = async (section: NavMenuSection) => {
    setIsLoading(true);
    const { items: fetched, tableMissing: missing } = await fetchNavMenuSection(section);
    setItems(fetched);
    setTableMissing(missing);
    setIsLoading(false);
  };

  // Every section is grouped the same way: top-level items (no parent) with
  // their sub-items nested underneath, regardless of section.
  const categories = useMemo(() => groupIntoCategories(items), [items]);

  const copySql = async () => {
    try {
      await navigator.clipboard.writeText(NAV_MENU_ITEMS_TABLE_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {}
  };

  const openAdd = (parentId: string | null) => {
    setEditingId(null);
    setFormParentId(parentId);
    setForm(emptyForm);
    setFormError(null);
    setSlugTouched(false);
    setArticleSearch("");
    setIsFormOpen(true);
    loadAvailablePosts();
  };

  const openEdit = (item: NavMenuItem) => {
    setEditingId(item.id);
    setFormParentId(item.parentId);
    setForm(toForm(item));
    setFormError(null);
    setSlugTouched(!!item.slug);
    setArticleSearch("");
    setIsFormOpen(true);
    loadAvailablePosts();
  };

  const toggleArticleSelection = (postId: string) =>
    setForm((f) => ({
      ...f,
      relatedArticles: f.relatedArticles.includes(postId)
        ? f.relatedArticles.filter((id) => id !== postId)
        : [...f.relatedArticles, postId],
    }));

  // Helpers for editing the nested CTA / process "page extras" fields on a
  // category item (see components/CategoryPageTemplate.tsx).
  const updateCta = (patch: Partial<CategoryPageExtras["cta"]>) =>
    setForm((f) => ({ ...f, pageExtras: { ...f.pageExtras, cta: { ...f.pageExtras.cta, ...patch } } }));

  const updateProcess = (patch: Partial<CategoryPageExtras["process"]>) =>
    setForm((f) => ({ ...f, pageExtras: { ...f.pageExtras, process: { ...f.pageExtras.process, ...patch } } }));

  const updateHero = (patch: Partial<CategoryPageExtras["hero"]>) =>
    setForm((f) => ({ ...f, pageExtras: { ...f.pageExtras, hero: { ...f.pageExtras.hero, ...patch } } }));

  const updateStep = (idx: number, patch: Partial<{ title: string; description: string }>) =>
    setForm((f) => {
      const steps = [...f.pageExtras.process.steps];
      steps[idx] = { ...steps[idx], ...patch };
      return { ...f, pageExtras: { ...f.pageExtras, process: { ...f.pageExtras.process, steps } } };
    });

  const addStep = () =>
    setForm((f) => {
      if (f.pageExtras.process.steps.length >= 3) return f;
      return {
        ...f,
        pageExtras: {
          ...f.pageExtras,
          process: { ...f.pageExtras.process, steps: [...f.pageExtras.process.steps, { title: "", description: "" }] },
        },
      };
    });

  const removeStep = (idx: number) =>
    setForm((f) => ({
      ...f,
      pageExtras: {
        ...f.pageExtras,
        process: { ...f.pageExtras.process, steps: f.pageExtras.process.steps.filter((_, i) => i !== idx) },
      },
    }));

  const changeSidebarPosition = (position: "left" | "right") => {
    setSidebarPosition(position);
    const settings = getStoreSettings();
    saveStoreSettings({ ...settings, menuPages: { ...settings.menuPages, sidebarPosition: position } });
    notify(`Menu page sidebar moved to the ${position}.`);
  };

  const siblingsOf = (parentId: string | null) =>
    items.filter((i) => i.parentId === parentId).sort((a, b) => a.orderIndex - b.orderIndex);

  // Picks a unique slug for a dedicated menu page: starts from the given
  // candidate, and appends -2, -3, ... until no other item already has it.
  const ensureUniqueSlug = async (candidate: string): Promise<string> => {
    let attempt = candidate;
    let suffix = 2;
    // A handful of lookups at most in practice; bail out after a sane limit.
    for (let i = 0; i < 50; i++) {
      const { data } = await supabase
        .from("nav_menu_items")
        .select("id")
        .eq("slug", attempt)
        .neq("id", editingId || "00000000-0000-0000-0000-000000000000")
        .limit(1)
        .maybeSingle();
      if (!data) return attempt;
      attempt = `${candidate}-${suffix++}`;
    }
    return attempt;
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setFormError("Please enter a title/name.");
      return;
    }
    setIsSaving(true);
    setFormError(null);

    let slug = form.slug.trim();
    if (form.pageEnabled) {
      if (!slug) slug = slugify(form.title);
      try {
        slug = await ensureUniqueSlug(slug);
      } catch {
        // Table may not have the slug column yet (not migrated) — fall through
        // and let the insert/update itself surface the real error, if any.
      }
    }

    const row: any = {
      section: activeSection,
      parent_id: formParentId,
      title: form.title.trim(),
      description: form.description.trim(),
      message: form.message.trim(),
      contribution_text: form.contributionText.trim(),
      badge_text: form.badgeText.trim(),
      badge_color: form.badgeColor,
      href: form.href.trim(),
      icon_name: form.iconName,
      icon_image_url: form.iconImageUrl.trim(),
      bg_color: form.bgColor,
      icon_color: form.iconColor,
      text_color: form.textColor,
      status: form.status,
      slug: form.pageEnabled ? slug : "",
      page_enabled: form.pageEnabled,
      header_image_url: form.headerImageUrl.trim(),
      page_extras: form.pageExtras,
      related_articles: form.relatedArticles,
    };

    try {
      if (editingId) {
        await adminDb.update("nav_menu_items", editingId, row, session.token);
        notify("Updated successfully!");
      } else {
        const siblings = siblingsOf(formParentId);
        row.order_index = siblings.length;
        await adminDb.insert("nav_menu_items", [row], session.token);
        notify("Added successfully!");
      }
      setIsFormOpen(false);
      await loadSection(activeSection);
    } catch (err: any) {
      setFormError(err.message || "Failed to save. Has the table been set up yet?");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await adminDb.remove("nav_menu_items", deleteConfirm.id, session.token);
      notify("Removed successfully.");
      await loadSection(activeSection);
    } catch (err: any) {
      notify("Failed to remove: " + err.message);
    }
    setDeleteConfirm(null);
  };

  const handleToggleStatus = async (item: NavMenuItem) => {
    const nextStatus = item.status === "active" ? "inactive" : "active";
    try {
      await adminDb.update("nav_menu_items", item.id, { status: nextStatus }, session.token);
      await loadSection(activeSection);
    } catch (err: any) {
      notify("Failed to update: " + err.message);
    }
  };

  const handleMove = async (item: NavMenuItem, direction: -1 | 1) => {
    const siblings = siblingsOf(item.parentId);
    const index = siblings.findIndex((s) => s.id === item.id);
    const swapWith = index + direction;
    if (index === -1 || swapWith < 0 || swapWith >= siblings.length) return;
    const a = siblings[index];
    const b = siblings[swapWith];
    try {
      await adminDb.update("nav_menu_items", a.id, { order_index: b.orderIndex }, session.token);
      await adminDb.update("nav_menu_items", b.id, { order_index: a.orderIndex }, session.token);
      await loadSection(activeSection);
    } catch (err: any) {
      notify("Failed to reorder: " + err.message);
    }
  };

  const toggleExpanded = (id: string) => setExpandedCategories((prev) => ({ ...prev, [id]: !prev[id] }));

  if (tableMissing) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-amber-200 shadow-sm p-8 text-center">
        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-xl font-serif font-bold text-gray-800 mb-2">One-time setup needed</h2>
        <p className="text-sm text-gray-500 mb-5">
          The <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">nav_menu_items</code> table doesn't exist
          yet. Paste this into your Supabase SQL editor once (it also seeds your current live menu content), then
          reload this page.
        </p>
        <div className="relative text-left">
          <pre className="bg-gray-900 text-emerald-300 text-[11px] rounded-xl p-4 overflow-x-auto whitespace-pre-wrap max-h-72">
            {NAV_MENU_ITEMS_TABLE_SQL}
          </pre>
          <button
            onClick={copySql}
            className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"
          >
            <Copy size={13} /> {sqlCopied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-gray-100">
          <div>
            <h1 className="text-2xl font-serif font-bold text-gray-900">Nav Menus</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Edit the names, icons, and colors shown in the Spiritual Services, Aura Healing, Our Impact, and Contact Us menus.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAdd(null)}
            className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-sm transition shrink-0"
          >
            <Plus size={16} />
            <span>{isCategoriesSection ? "Add Category" : "Add Item"}</span>
          </button>
        </div>

        <div className="mt-5 flex items-center gap-1.5 flex-wrap">
          {SECTION_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSection(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                activeSection === tab.key ? "bg-spirit-900 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              <tab.icon size={13} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-xs font-bold text-gray-700">Dedicated menu pages — sidebar position</p>
            <p className="text-[11px] text-gray-400">Applies to every page generated from a menu/sub-menu item.</p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
            <button
              type="button"
              onClick={() => changeSidebarPosition("left")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                sidebarPosition === "left" ? "bg-spirit-900 text-white" : "text-gray-500 hover:bg-gray-200"
              }`}
            >
              <PanelLeft size={13} /> Left
            </button>
            <button
              type="button"
              onClick={() => changeSidebarPosition("right")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                sidebarPosition === "right" ? "bg-spirit-900 text-white" : "text-gray-500 hover:bg-gray-200"
              }`}
            >
              <PanelRight size={13} /> Right
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center text-gray-400">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {categories.length === 0 && <EmptyState isCategoriesSection={isCategoriesSection} />}
          {categories.map((cat, idx) => (
            <div key={cat.id} className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
              <div className="flex items-center gap-3 p-4">
                <button
                  type="button"
                  onClick={() => toggleExpanded(cat.id)}
                  className="text-gray-400 hover:text-gray-700 shrink-0"
                >
                  {expandedCategories[cat.id] ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </button>
                <ItemAvatar item={cat} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-gray-900 truncate">{cat.title}</p>
                    {cat.badgeText && (
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white uppercase"
                        style={{ backgroundColor: cat.badgeColor || "#9e164a" }}
                      >
                        {cat.badgeText}
                      </span>
                    )}
                  </div>
                  {hasDescriptionField && cat.description ? (
                    <p className="text-xs text-gray-500 truncate">{cat.description}</p>
                  ) : (
                    <p className="text-[11px] text-gray-400">
                      {cat.items.length} sub-item{cat.items.length === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
                <RowActions
                  item={cat}
                  onEdit={() => openEdit(cat)}
                  onDelete={() => setDeleteConfirm(cat)}
                  onToggleStatus={() => handleToggleStatus(cat)}
                  onMoveUp={() => handleMove(cat, -1)}
                  onMoveDown={() => handleMove(cat, 1)}
                  disableUp={idx === 0}
                  disableDown={idx === categories.length - 1}
                />
              </div>
              {expandedCategories[cat.id] && (
                <div className="border-t border-gray-100 bg-gray-50/60 p-4 space-y-2">
                  {cat.items.map((sub, subIdx) => (
                    <div key={sub.id} className="flex items-center gap-3 bg-white rounded-xl border border-gray-200 p-3">
                      <ItemAvatar item={sub} size={32} iconSize={15} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm text-gray-800 truncate">{sub.title}</p>
                          {sub.badgeText && (
                            <span
                              className="text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white uppercase"
                              style={{ backgroundColor: sub.badgeColor || "#9e164a" }}
                            >
                              {sub.badgeText}
                            </span>
                          )}
                        </div>
                        {hasDescriptionField && sub.description && (
                          <p className="text-xs text-gray-500 truncate">{sub.description}</p>
                        )}
                      </div>
                      <RowActions
                        item={sub}
                        onEdit={() => openEdit(sub)}
                        onDelete={() => setDeleteConfirm(sub)}
                        onToggleStatus={() => handleToggleStatus(sub)}
                        onMoveUp={() => handleMove(sub, -1)}
                        onMoveDown={() => handleMove(sub, 1)}
                        disableUp={subIdx === 0}
                        disableDown={subIdx === cat.items.length - 1}
                        compact
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => openAdd(cat.id)}
                    className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-spirit-700 hover:text-spirit-900 py-2 rounded-xl border border-dashed border-spirit-200 hover:bg-spirit-50 transition"
                  >
                    <Plus size={13} /> Add Sub-Item to {cat.title}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsFormOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-spirit-200 z-10 animate-scale-up p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <h3 className="font-serif font-bold text-xl text-spirit-950">
                {editingId ? "Edit" : formParentId ? "Add Sub-Item" : isCategoriesSection ? "Add Category" : "Add Item"}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Live preview */}
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                  style={{ backgroundColor: form.bgColor, boxShadow: `0 4px 14px ${form.bgColor}66` }}
                >
                  {form.iconImageUrl ? (
                    <img src={form.iconImageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    React.createElement(getNavIcon(form.iconName), { size: 24, color: form.iconColor })
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-sans font-extrabold text-sm uppercase tracking-wide truncate" style={{ color: form.textColor }}>
                    {form.title || "Preview Title"}
                  </p>
                  {form.description && <p className="text-xs text-slate-500 truncate">{form.description}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Name / Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setForm((f) => ({
                      ...f,
                      title,
                      slug: f.pageEnabled && !slugTouched ? slugify(title) : f.slug,
                    }));
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                />
              </div>

              {hasDescriptionField && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Short Description</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                  />
                </div>
              )}

              {activeSection === "our_impact" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Message (popup)</label>
                    <textarea
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Contribution Line</label>
                    <input
                      type="text"
                      value={form.contributionText}
                      onChange={(e) => setForm({ ...form, contributionText: e.target.value })}
                      placeholder="e.g. Contribution: $5 per Box"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                    />
                  </div>
                </>
              )}

              {activeSection !== "our_impact" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Link (href)</label>
                  <input
                    type="text"
                    value={form.href}
                    onChange={(e) => setForm({ ...form, href: e.target.value })}
                    placeholder="/services or /contact"
                    disabled={form.pageEnabled}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none disabled:bg-slate-50 disabled:text-slate-400"
                  />
                  {form.pageEnabled && (
                    <p className="text-[11px] text-slate-400 mt-1">Ignored while "Create a dedicated page" is on below.</p>
                  )}
                </div>
              )}

              {/* Dedicated page support: gives this item its own admin-designable
                  page at /menu/<slug> instead of (or in addition to) a manual link. */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.pageEnabled}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm((f) => ({
                        ...f,
                        pageEnabled: checked,
                        slug: checked && !f.slug ? slugify(f.title) : f.slug,
                      }));
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-spirit-700 focus:ring-spirit-500"
                  />
                  <span className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                    <Globe2 size={13} className="text-spirit-600" /> Create a dedicated page for this item
                  </span>
                </label>

                {form.pageEnabled && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Page URL</label>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-slate-400 font-mono shrink-0">/menu/</span>
                        <input
                          type="text"
                          value={form.slug}
                          onChange={(e) => {
                            setSlugTouched(true);
                            setForm({ ...form, slug: slugify(e.target.value) });
                          }}
                          placeholder="auto-generated-from-title"
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1.5">
                        <FileCode2 size={11} className="shrink-0" />
                        Design this page's body content in <strong className="text-slate-600">Page Sections</strong> using
                        page target <code className="bg-white border border-slate-200 rounded px-1 py-0.5">/menu/{form.slug || "…"}</code>
                      </p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1.5">
                        <ImageIcon size={12} /> Header Banner Image URL (optional)
                      </label>
                      <input
                        type="text"
                        value={form.headerImageUrl}
                        onChange={(e) => setForm({ ...form, headerImageUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* CTA strip, process section, and articles: available on any
                  menu or sub-menu item's dedicated page, in any section
                  (components/CategoryPageTemplate.tsx via pages/MenuItemPage.tsx). */}
              {form.pageEnabled && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
                  <p className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                    <Megaphone size={13} className="text-spirit-600" /> Page Extras (CTA &amp; Process)
                  </p>

                  {/* CTA */}
                  <div className="space-y-2.5 border border-slate-200 bg-white rounded-lg p-3">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.pageExtras.cta.enabled}
                        onChange={(e) => updateCta({ enabled: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-spirit-700 focus:ring-spirit-500"
                      />
                      <span className="text-xs font-bold text-slate-600">Show CTA strip</span>
                    </label>
                    {form.pageExtras.cta.enabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-6">
                        <input
                          type="text"
                          value={form.pageExtras.cta.heading}
                          onChange={(e) => updateCta({ heading: e.target.value })}
                          placeholder="Eyebrow, e.g. Get a Free Consultation"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                        <input
                          type="text"
                          value={form.pageExtras.cta.phone}
                          onChange={(e) => updateCta({ phone: e.target.value })}
                          placeholder="Phone number"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                        <input
                          type="text"
                          value={form.pageExtras.cta.description}
                          onChange={(e) => updateCta({ description: e.target.value })}
                          placeholder="Short description"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none sm:col-span-2"
                        />
                        <input
                          type="text"
                          value={form.pageExtras.cta.buttonText}
                          onChange={(e) => updateCta({ buttonText: e.target.value })}
                          placeholder="Button text"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                        <input
                          type="text"
                          value={form.pageExtras.cta.buttonLink}
                          onChange={(e) => updateCta({ buttonLink: e.target.value })}
                          placeholder="Button link, e.g. /contact"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Process */}
                  <div className="space-y-2.5 border border-slate-200 bg-white rounded-lg p-3">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.pageExtras.process.enabled}
                        onChange={(e) => updateProcess({ enabled: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-spirit-700 focus:ring-spirit-500"
                      />
                      <span className="text-xs font-bold text-slate-600">Show process section</span>
                    </label>
                    {form.pageExtras.process.enabled && (
                      <div className="pl-6 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            value={form.pageExtras.process.badge}
                            onChange={(e) => updateProcess({ badge: e.target.value })}
                            placeholder="Badge, e.g. Our Process"
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                          />
                          <input
                            type="text"
                            value={form.pageExtras.process.heading}
                            onChange={(e) => updateProcess({ heading: e.target.value })}
                            placeholder="Heading"
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                          />
                          <input
                            type="text"
                            value={form.pageExtras.process.subheading}
                            onChange={(e) => updateProcess({ subheading: e.target.value })}
                            placeholder="Subheading"
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                          />
                        </div>

                        {form.pageExtras.process.steps.map((step, idx) => (
                          <div key={idx} className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                            <span className="text-[11px] font-bold text-slate-400 mt-2 shrink-0">{idx + 1}.</span>
                            <div className="flex-1 space-y-1.5">
                              <input
                                type="text"
                                value={step.title}
                                onChange={(e) => updateStep(idx, { title: e.target.value })}
                                placeholder="Step title"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                              />
                              <input
                                type="text"
                                value={step.description}
                                onChange={(e) => updateStep(idx, { description: e.target.value })}
                                placeholder="Step description"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeStep(idx)}
                              className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition shrink-0"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}

                        {form.pageExtras.process.steps.length < 3 && (
                          <button
                            type="button"
                            onClick={addStep}
                            className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-spirit-700 hover:text-spirit-900 py-2 rounded-lg border border-dashed border-spirit-200 hover:bg-spirit-50 transition"
                          >
                            <Plus size={13} /> Add Step
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Articles */}
                  <div className="space-y-2.5 border border-slate-200 bg-white rounded-lg p-3">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.pageExtras.articles.enabled}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            pageExtras: { ...f.pageExtras, articles: { ...f.pageExtras.articles, enabled: e.target.checked } },
                          }))
                        }
                        className="w-4 h-4 rounded border-slate-300 text-spirit-700 focus:ring-spirit-500"
                      />
                      <span className="text-xs font-bold text-slate-600">Show articles section</span>
                    </label>
                    {form.pageExtras.articles.enabled && (
                      <div className="pl-6 space-y-3">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Articles per row</label>
                            <select
                              value={form.pageExtras.articles.columns}
                              onChange={(e) =>
                                setForm((f) => ({
                                  ...f,
                                  pageExtras: { ...f.pageExtras, articles: { ...f.pageExtras.articles, columns: Number(e.target.value) } },
                                }))
                              }
                              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                            >
                              {[1, 2, 3, 4].map((n) => (
                                <option key={n} value={n}>{n}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Number of rows</label>
                            <select
                              value={form.pageExtras.articles.rows}
                              onChange={(e) =>
                                setForm((f) => ({
                                  ...f,
                                  pageExtras: { ...f.pageExtras, articles: { ...f.pageExtras.articles, rows: Number(e.target.value) } },
                                }))
                              }
                              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                            >
                              {[1, 2, 3].map((n) => (
                                <option key={n} value={n}>{n}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                            Choose Articles ({form.relatedArticles.length} selected)
                          </label>
                          <input
                            type="text"
                            value={articleSearch}
                            onChange={(e) => setArticleSearch(e.target.value)}
                            placeholder="Search articles..."
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none mb-2"
                          />
                          <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                            {availablePosts === null ? (
                              <div className="p-3 flex justify-center text-slate-300">
                                <Loader2 className="w-4 h-4 animate-spin" />
                              </div>
                            ) : availablePosts.length === 0 ? (
                              <p className="text-xs text-slate-400 p-3">No published articles yet.</p>
                            ) : (
                              availablePosts
                                .filter((p) => p.title.toLowerCase().includes(articleSearch.trim().toLowerCase()))
                                .map((post) => (
                                  <label
                                    key={post.id}
                                    className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={form.relatedArticles.includes(post.id)}
                                      onChange={() => toggleArticleSelection(post.id)}
                                      className="w-3.5 h-3.5 rounded border-slate-300 text-spirit-700 focus:ring-spirit-500 shrink-0"
                                    />
                                    <span className="truncate font-medium text-slate-700">{post.title}</span>
                                  </label>
                                ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Header Animation */}
                  <div className="space-y-2.5 border border-slate-200 bg-white rounded-lg p-3">
                    <span className="text-xs font-bold text-slate-600 block">Header image &amp; text animation</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Image Transition</label>
                        <select
                          value={form.pageExtras.hero.imageTransition}
                          onChange={(e) => updateHero({ imageTransition: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                        >
                          {HERO_IMAGE_TRANSITIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Heading Animation</label>
                        <select
                          value={form.pageExtras.hero.headingAnimation}
                          onChange={(e) => updateHero({ headingAnimation: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                        >
                          {HERO_TEXT_ANIMATIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Text Animation</label>
                        <select
                          value={form.pageExtras.hero.textAnimation}
                          onChange={(e) => updateHero({ textAnimation: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                        >
                          {HERO_TEXT_ANIMATIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {(form.pageExtras.hero.headingAnimation === "typewriter" ||
                      form.pageExtras.hero.textAnimation === "typewriter") && (
                      <div className="sm:w-1/3">
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Typewriter Speed</label>
                        <select
                          value={form.pageExtras.hero.typewriterSpeed}
                          onChange={(e) => updateHero({ typewriterSpeed: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                        >
                          <option value="slow">Slow</option>
                          <option value="normal">Normal</option>
                          <option value="fast">Fast</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeSection === "spiritual_services_grid" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Badge Text</label>
                    <input
                      type="text"
                      value={form.badgeText}
                      onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                      placeholder="e.g. Free Service"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                    />
                  </div>
                  <ColorField label="Badge Color" value={form.badgeColor} onChange={(v) => setForm({ ...form, badgeColor: v })} />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Icon</label>
                <IconPicker value={form.iconName} onChange={(name) => setForm({ ...form, iconName: name })} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1.5">
                  <ImageIcon size={12} /> Custom Icon Image URL (optional, overrides the icon above)
                </label>
                <input
                  type="text"
                  value={form.iconImageUrl}
                  onChange={(e) => setForm({ ...form, iconImageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ColorField label="Icon Background" value={form.bgColor} onChange={(v) => setForm({ ...form, bgColor: v })} />
                <ColorField label="Icon Color" value={form.iconColor} onChange={(v) => setForm({ ...form, iconColor: v })} />
                <ColorField label="Text Color" value={form.textColor} onChange={(v) => setForm({ ...form, textColor: v })} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as "active" | "inactive" })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none font-medium"
                >
                  <option value="active">Active (Visible)</option>
                  <option value="inactive">Inactive (Hidden)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  <span>{isSaving ? "Saving..." : "Save"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-2xl max-w-sm w-full shadow-2xl z-10 p-6 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="font-bold text-gray-900 mb-1">Delete "{deleteConfirm.title}"?</h3>
            <p className="text-sm text-gray-500 mb-6">
              {!deleteConfirm.parentId && items.some((i) => i.parentId === deleteConfirm.id)
                ? "This will also delete all of its sub-items. "
                : ""}
              This cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ItemAvatar: React.FC<{ item: NavMenuItem; size?: number; iconSize?: number }> = ({
  item,
  size = 44,
  iconSize = 18,
}) => {
  const Icon = getNavIcon(item.iconName);
  return (
    <div
      className="rounded-full flex items-center justify-center shrink-0 overflow-hidden"
      style={{ width: size, height: size, backgroundColor: item.bgColor, opacity: item.status === "inactive" ? 0.4 : 1 }}
    >
      {item.iconImageUrl ? (
        <img src={item.iconImageUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        <Icon size={iconSize} color={item.iconColor} />
      )}
    </div>
  );
};

const RowActions: React.FC<{
  item: NavMenuItem;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disableUp?: boolean;
  disableDown?: boolean;
  compact?: boolean;
}> = ({ item, onEdit, onDelete, onToggleStatus, onMoveUp, onMoveDown, disableUp, disableDown, compact }) => (
  <div className="flex items-center gap-0.5 shrink-0">
    <div className="flex flex-col mr-1">
      <button type="button" onClick={onMoveUp} disabled={disableUp} title="Move up" className="p-0.5 text-gray-400 hover:text-spirit-900 disabled:opacity-25 transition">
        <MoveUp size={13} />
      </button>
      <button type="button" onClick={onMoveDown} disabled={disableDown} title="Move down" className="p-0.5 text-gray-400 hover:text-spirit-900 disabled:opacity-25 transition">
        <MoveDown size={13} />
      </button>
    </div>
    <button
      type="button"
      onClick={onToggleStatus}
      title={item.status === "active" ? "Hide" : "Show"}
      className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
    >
      {item.status === "active" ? <Eye size={compact ? 14 : 15} /> : <EyeOff size={compact ? 14 : 15} />}
    </button>
    <button type="button" onClick={onEdit} title="Edit" className="p-1.5 text-gray-400 hover:text-spirit-900 hover:bg-slate-100 rounded-lg transition">
      <Pencil size={compact ? 14 : 15} />
    </button>
    <button type="button" onClick={onDelete} title="Delete" className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition">
      <Trash2 size={compact ? 14 : 15} />
    </button>
  </div>
);

const ColorField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">{label}</label>
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        value={value || "#9e164a"}
        onChange={(e) => onChange(e.target.value)}
        className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer shrink-0"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none font-mono"
      />
    </div>
  </div>
);

const IconPicker: React.FC<{ value: string; onChange: (name: string) => void }> = ({ value, onChange }) => (
  <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-white">
    {NAV_ICON_NAMES.map((name) => {
      const Icon = NAV_ICON_MAP[name];
      const selected = value === name;
      return (
        <button
          key={name}
          type="button"
          title={name}
          onClick={() => onChange(name)}
          className={`aspect-square flex items-center justify-center rounded-lg transition ${
            selected ? "bg-spirit-900 text-white" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
          }`}
        >
          <Icon size={16} />
        </button>
      );
    })}
  </div>
);

const EmptyState: React.FC<{ isCategoriesSection?: boolean }> = ({ isCategoriesSection }) => (
  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
    <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
    <h3 className="text-base font-bold text-slate-700">Nothing here yet</h3>
    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
      Click "{isCategoriesSection ? "Add Category" : "Add Item"}" above to create the first one.
    </p>
  </div>
);

export default NavMenuManager;
