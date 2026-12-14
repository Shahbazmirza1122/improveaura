import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PageSection } from '../types';
import { ElementorBuilder } from './elementor/ElementorBuilder';
import { MenuDisplayPicker } from './MenuDisplayPicker';
import { getStoreSettings, saveStoreSettings } from '../data/storeSettings';
import {
  HOMEPAGE_SECTIONS,
  isHomepageSectionVisible,
  getOrderedHomepageSectionKeys,
  HOMEPAGE_SECTION_EDIT_INFO,
} from '../data/homepageSections';
import {
  Plus,
  Pencil,
  Trash2,
  Copy,
  ExternalLink,
  Layout,
  FileText,
  Search,
  Sparkles,
  Globe,
  Eye,
  EyeOff,
  CheckCircle,
  Clock,
  Layers,
  ArrowRight,
  Loader2,
  Sliders,
  FolderOpen,
  GripVertical,
  AlertTriangle,
} from 'lucide-react';

interface PageSectionBuilderProps {
  defaultTab?: 'all' | 'home' | 'subpages' | 'custom_pages';
  // Lets the admin shell jump to another top-level tab (e.g. "Manage Blog")
  // from the Edit info modal below, when a built-in section's content is
  // already editable there.
  onNavigateTab?: (tabKey: string) => void;
}

export const PageSectionBuilder: React.FC<PageSectionBuilderProps> = ({ defaultTab = 'all', onNavigateTab }) => {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'home' | 'subpages' | 'custom_pages'>(defaultTab);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Builder Modal State
  const [isElementorOpen, setIsElementorOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<PageSection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PageSection | null>(null);

  // Show/hide for the Home page's built-in (hardcoded) sections — separate
  // from the Elementor-designed sections list above, which already has its
  // own Draft/Published toggle.
  const [homepageVisibility, setHomepageVisibility] = useState<Record<string, boolean>>(
    () => getStoreSettings().homepageSections || {}
  );
  const toggleHomepageSection = (key: string) => {
    const next = { ...homepageVisibility, [key]: !isHomepageSectionVisible(homepageVisibility, key) };
    setHomepageVisibility(next);
    saveStoreSettings({ ...getStoreSettings(), homepageSections: next });
  };

  // Display order for the same built-in sections — see data/homepageSections.ts;
  // Home.tsx applies this via CSS `order`, so reordering here never has to
  // touch (or risk breaking) any section's own markup.
  const [homepageOrder, setHomepageOrder] = useState<string[]>(
    () => getOrderedHomepageSectionKeys(getStoreSettings().homepageSectionOrder)
  );
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const moveHomepageSection = (overKey: string) => {
    if (!draggedKey || draggedKey === overKey) return;
    const next = [...homepageOrder];
    const from = next.indexOf(draggedKey);
    const to = next.indexOf(overKey);
    if (from === -1 || to === -1) return;
    next.splice(from, 1);
    next.splice(to, 0, draggedKey);
    setHomepageOrder(next);
  };
  const persistHomepageOrder = (order: string[]) => {
    saveStoreSettings({ ...getStoreSettings(), homepageSectionOrder: order });
  };

  // "Delete" for a built-in section — these aren't rows in a table, so there's
  // nothing to actually destroy. This removes it from this list and from the
  // live site, same as hiding, but is meant for "I'm not using this at all" —
  // reversible any time via the "Removed sections" list below, so nothing is
  // ever really lost.
  const [homepageRemoved, setHomepageRemoved] = useState<string[]>(
    () => getStoreSettings().homepageSectionsRemoved || []
  );
  const [removeConfirmKey, setRemoveConfirmKey] = useState<string | null>(null);
  const removeHomepageSection = (key: string) => {
    const next = [...homepageRemoved, key];
    setHomepageRemoved(next);
    saveStoreSettings({ ...getStoreSettings(), homepageSectionsRemoved: next });
    setRemoveConfirmKey(null);
  };
  const restoreHomepageSection = (key: string) => {
    const next = homepageRemoved.filter((k) => k !== key);
    setHomepageRemoved(next);
    saveStoreSettings({ ...getStoreSettings(), homepageSectionsRemoved: next });
  };

  // "Edit" for a built-in section — there's no generic content editor for
  // hand-coded page sections, so this surfaces exactly what IS and isn't
  // already editable, and points at the right tab when part of it is.
  const [editInfoKey, setEditInfoKey] = useState<string | null>(null);

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    setIsLoading(true);
    let items: PageSection[] = [];

    // 1. Read from localStorage cache
    try {
      const local = localStorage.getItem('lumina_page_sections');
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) items = parsed;
      }
    } catch (e) {
      console.warn('LocalStorage parse error', e);
    }

    // 2. Read from Supabase
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('category', '_page_section_')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        const mapped: PageSection[] = data.map((post: any) => {
          let config: any = {};
          try {
            config = JSON.parse(post.content);
          } catch(e) {}

          return {
            id: post.id,
            title: post.title,
            pageTarget: post.excerpt,
            isPage: config.isPage || (post.excerpt && post.excerpt.startsWith('/p/')) || false,
            slug: config.slug,
            status: post.status || 'published',
            created_at: post.created_at,
            config
          } as PageSection;
        });

        // Merge with preference to Supabase. Supabase is the source of truth, so its
        // rows go in first; a local-cache entry is only kept if it isn't already
        // represented there (by id) AND isn't a stale duplicate of one (same page
        // target/title/content but a different id — this is how old client-generated
        // ids that never matched the real Supabase row used to show up twice).
        const map = new Map<string, PageSection>();
        const signature = (s: PageSection) => `${(s.pageTarget || '').toLowerCase()}|${s.title}|${JSON.stringify(s.config)}`;
        const seenSignatures = new Set<string>();

        mapped.forEach(s => {
          map.set(s.id, s);
          seenSignatures.add(signature(s));
        });
        items.forEach(s => {
          if (map.has(s.id) || seenSignatures.has(signature(s))) return;
          map.set(s.id, s);
        });
        items = Array.from(map.values());

        // Update local cache
        localStorage.setItem('lumina_page_sections', JSON.stringify(items));
      }
    } catch (e) {
      console.warn('Error fetching sections from supabase', e);
    }

    setSections(items);
    setIsLoading(false);
  };

  const handleCreateNewSection = () => {
    setEditingSection(null);
    setIsElementorOpen(true);
  };

  const handleCreateNewCustomPage = () => {
    // No pre-filled title/slug — the admin chooses the page's own URL
    // instead of every new page starting at the same "new-page-demo" link.
    setEditingSection({
      id: '',
      title: '',
      pageTarget: '',
      isPage: true,
      slug: '',
      status: 'published',
      config: {
        isElementor: true,
        elements: []
      }
    });
    setIsElementorOpen(true);
  };

  const handleEdit = (section: PageSection) => {
    setEditingSection(section);
    setIsElementorOpen(true);
  };

  const handleDuplicate = async (section: PageSection) => {
    // Fallback id, only used if the Supabase write fails (offline-only save).
    let newId = 'sec_' + Math.random().toString(36).substr(2, 9);

    // Save to Supabase first and use the real server-assigned id, so the local
    // cache never ends up tracking a different id than Supabase (which was
    // causing the duplicated section to be listed/rendered twice after a merge).
    try {
      const { data, error } = await supabase.from('posts').insert([{
        title: `${section.title} (Copy)`,
        category: '_page_section_',
        excerpt: section.pageTarget,
        content: JSON.stringify(section.config),
        status: section.status || 'published'
      }]).select().single();
      if (error) throw error;
      if (data?.id) newId = data.id;
    } catch (e) {
      console.warn(e);
    }

    const clone: PageSection = {
      ...section,
      id: newId,
      title: `${section.title} (Copy)`,
      created_at: new Date().toISOString()
    };

    // Save to localStorage
    const updated = [clone, ...sections];
    setSections(updated);
    localStorage.setItem('lumina_page_sections', JSON.stringify(updated));
    window.dispatchEvent(new Event('lumina_page_sections_updated'));
  };

  const handleDelete = (section: PageSection) => {
    setDeleteTarget(section);
  };

  // Quick show/hide from the list — flips published <-> draft without having
  // to open the full Elementor builder just to change that one field.
  const handleToggleStatus = async (section: PageSection) => {
    const nextStatus: 'published' | 'draft' = section.status === 'draft' ? 'published' : 'draft';

    try {
      await supabase.from('posts').update({ status: nextStatus }).eq('id', section.id);
    } catch (e) {
      console.warn('Status toggle save error:', e);
    }

    const updated = sections.map(s => (s.id === section.id ? { ...s, status: nextStatus } : s));
    setSections(updated);
    localStorage.setItem('lumina_page_sections', JSON.stringify(updated));
    window.dispatchEvent(new Event('lumina_page_sections_updated'));
  };

  // Soft delete — moves it to Admin > Trash (components/TrashTab.tsx) rather
  // than actually removing the row, so "Delete" here is always undoable.
  const executeDelete = async () => {
    if (!deleteTarget) return;
    const trashedConfig = { ...deleteTarget.config, trashedAt: new Date().toISOString() };
    try {
      await supabase.from('posts').update({ content: JSON.stringify(trashedConfig) }).eq('id', deleteTarget.id);
    } catch (e) {
      console.warn(e);
    }

    const updated = sections.map(s => (s.id === deleteTarget.id ? { ...s, config: trashedConfig } : s));
    setSections(updated);
    localStorage.setItem('lumina_page_sections', JSON.stringify(updated));
    window.dispatchEvent(new Event('lumina_page_sections_updated'));
    setDeleteTarget(null);
  };

  // Human-readable "where does this live" label for the delete warning —
  // "/" reads a lot clearer as "the Home page" to a non-technical admin.
  const pageTargetLabel = (target: string): string => {
    const t = (target || '').trim();
    if (t === '/' || t === '') return 'the Home page';
    if (t === 'all') return 'every page';
    return `"${t.replace(/^\//, '')}"`;
  };

  const handleSaveFromElementor = async (updatedData: Partial<PageSection>) => {
    const isNew = !editingSection || !editingSection.id;
    // Fallback id, only used if the Supabase write fails (offline-only save).
    let targetId = isNew ? 'sec_' + Math.random().toString(36).substr(2, 9) : editingSection!.id;

    const config = {
      ...(editingSection?.config || {}),
      ...(updatedData.config || {}),
      isElementor: true,
      isPage: updatedData.isPage || false,
      slug: updatedData.slug || ''
    };

    const payload = {
      title: updatedData.title || 'Untitled Section',
      category: '_page_section_',
      excerpt: updatedData.pageTarget || '/',
      content: JSON.stringify(config),
      status: updatedData.status || 'published'
    };

    // 1. Supabase write — capture the real server-assigned id for a new row so the
    // local cache never ends up tracking a different id than Supabase (which was
    // causing the same section to be listed/rendered twice after a merge).
    try {
      if (isNew) {
        const { data, error } = await supabase.from('posts').insert([payload]).select().single();
        if (error) throw error;
        if (data?.id) targetId = data.id;
      } else {
        const { error } = await supabase.from('posts').update(payload).eq('id', targetId);
        if (error) throw error;
      }
    } catch (e) {
      console.warn('Supabase save error:', e);
    }

    const fullSection: PageSection = {
      id: targetId,
      title: payload.title,
      pageTarget: payload.excerpt,
      isPage: updatedData.isPage || false,
      slug: updatedData.slug || '',
      status: payload.status,
      created_at: editingSection?.created_at || new Date().toISOString(),
      config
    };

    // 2. Sync localStorage
    let nextSections: PageSection[];
    if (isNew) {
      nextSections = [fullSection, ...sections];
    } else {
      nextSections = sections.map(s => s.id === targetId ? fullSection : s);
    }

    setSections(nextSections);
    localStorage.setItem('lumina_page_sections', JSON.stringify(nextSections));
    window.dispatchEvent(new Event('lumina_page_sections_updated'));

    // Keep editingSection in sync
    setEditingSection(fullSection);
  };

  // Trashed (soft-deleted) sections live in Admin > Trash, not here.
  const activeSections = sections.filter(sec => !sec.config?.trashedAt);

  // Filter sections
  const filteredSections = activeSections.filter(sec => {
    const matchesSearch =
      sec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sec.pageTarget.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeTab === 'home') return sec.pageTarget === '/' && !sec.isPage;
    if (activeTab === 'subpages') return sec.pageTarget !== '/' && !sec.isPage && !sec.pageTarget.startsWith('/p/');
    if (activeTab === 'custom_pages') return sec.isPage || sec.pageTarget.startsWith('/p/');
    return true;
  });
  // Same ordering rule the live site uses (hooks/usePageSections.ts), so this
  // list previews the real render order — reordered sections sort first (by
  // their saved position), everything else keeps the created_at-desc order
  // it already had (stable sort).
  filteredSections.sort((a, b) => {
    const orderA = typeof a.config?.order === 'number' ? a.config.order : Infinity;
    const orderB = typeof b.config?.order === 'number' ? b.config.order : Infinity;
    return orderA - orderB;
  });

  // Drag-reorder for this filtered view — reorders within `sections` so every
  // other tab's relative order is left untouched.
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);
  const moveFilteredSection = (overId: string) => {
    if (!draggedSectionId || draggedSectionId === overId) return;
    const current = [...filteredSections];
    const from = current.findIndex(s => s.id === draggedSectionId);
    const to = current.findIndex(s => s.id === overId);
    if (from === -1 || to === -1) return;
    const [moved] = current.splice(from, 1);
    current.splice(to, 0, moved);
    const filteredIds = new Set(filteredSections.map(s => s.id));
    let i = 0;
    setSections(sections.map(s => (filteredIds.has(s.id) ? current[i++] : s)));
  };
  const persistSectionOrder = async () => {
    const changed = filteredSections
      .map((s, idx) => ({ s, idx }))
      .filter(({ s, idx }) => (s.config?.order ?? -1) !== idx);
    if (changed.length === 0) return;

    for (const { s, idx } of changed) {
      try {
        await supabase.from('posts').update({ content: JSON.stringify({ ...s.config, order: idx }) }).eq('id', s.id);
      } catch (e) {
        console.warn('Section reorder save error:', e);
      }
    }

    const updated = sections.map(s => {
      const match = changed.find(c => c.s.id === s.id);
      return match ? { ...s, config: { ...s.config, order: match.idx } } : s;
    });
    setSections(updated);
    localStorage.setItem('lumina_page_sections', JSON.stringify(updated));
    window.dispatchEvent(new Event('lumina_page_sections_updated'));
  };

  // Calculate metrics
  const totalCount = activeSections.length;
  const customPagesCount = activeSections.filter(s => s.isPage || s.pageTarget.startsWith('/p/')).length;
  const publishedCount = activeSections.filter(s => s.status !== 'draft').length;

  return (
    <div className="max-w-7xl mx-auto space-y-8 font-sans pb-12">
      {/* Top Banner & Elementor Launchers */}
      <div className="bg-gradient-to-r from-slate-900 via-spirit-900 to-slate-900 rounded-3xl p-8 sm:p-10 text-white shadow-xl border border-white/10 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-500/20 border border-accent-500/30 text-accent-400 text-xs font-bold tracking-wider uppercase mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Elementor Visual Page Builder
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white mb-2 leading-tight">
              Page & Section Development
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Drag-and-drop live components, customize multi-column layouts, style typography & Islamic calligraphy, and publish sections across your site or build standalone custom pages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCreateNewCustomPage}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm transition flex items-center gap-2 shadow-sm"
            >
              <Globe className="w-4 h-4 text-sky-400" />
              New Standalone Page
            </button>

            <button
              type="button"
              onClick={handleCreateNewSection}
              className="px-6 py-3 rounded-xl bg-accent-600 hover:bg-accent-500 text-white font-bold text-xs sm:text-sm transition flex items-center gap-2 shadow-lg hover:shadow-accent-500/25 hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              Open Elementor Builder
            </button>
          </div>
        </div>

        {/* Quick Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/10">
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1 font-semibold uppercase tracking-wider">Total Sections</span>
            <span className="text-2xl sm:text-3xl font-serif font-bold text-white">{totalCount}</span>
          </div>
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1 font-semibold uppercase tracking-wider">Custom Pages</span>
            <span className="text-2xl sm:text-3xl font-serif font-bold text-sky-400">{customPagesCount}</span>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-white/5 rounded-2xl p-4 border border-white/5 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1 font-semibold uppercase tracking-wider">Live & Published</span>
            <span className="text-2xl sm:text-3xl font-serif font-bold text-emerald-400">{publishedCount}</span>
          </div>
        </div>
      </div>

      {/* Built-in Home Page Sections — show/hide, no Elementor builder needed.
          Separate from the list below, which is only sections an admin designed. */}
      {activeTab === 'home' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <h2 className="text-lg font-serif font-bold text-slate-900 mb-1">Homepage Layout</h2>
          <p className="text-xs text-slate-500 mb-2">
            Show, hide, and reorder the Home page's built-in sections — drag the handle to reposition one.
            Turning a section off removes it from the live site immediately; the content itself isn't deleted,
            so turning it back on restores it exactly as it was.
          </p>
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-5">
            Keep "Hero Banner" directly above "Quick Actions & Promo Banner Slider" — that slider is
            positioned to sit right against the hero's bottom edge, so separating them will look overlapped.
          </p>
          <div className="divide-y divide-slate-100">
            {homepageOrder.filter((key) => !homepageRemoved.includes(key)).map((key) => {
              const def = HOMEPAGE_SECTIONS.find((s) => s.key === key);
              if (!def) return null;
              const visible = isHomepageSectionVisible(homepageVisibility, def.key);
              const isDragOver = dragOverKey === def.key && draggedKey !== def.key;
              return (
                <div
                  key={def.key}
                  draggable
                  onDragStart={() => setDraggedKey(def.key)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverKey !== def.key) setDragOverKey(def.key);
                    moveHomepageSection(def.key);
                  }}
                  onDragEnd={() => {
                    setDraggedKey(null);
                    setDragOverKey(null);
                    persistHomepageOrder(homepageOrder);
                  }}
                  className={`flex items-center justify-between gap-3 py-3.5 transition-colors ${
                    draggedKey === def.key ? 'opacity-40' : ''
                  } ${isDragOver ? 'bg-accent-50/60' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 transition" title="Drag to reorder">
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800">{def.label}</p>
                      {def.description && <p className="text-xs text-slate-400 mt-0.5">{def.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleHomepageSection(def.key)}
                      title={visible ? 'Visible on the live site — click to hide' : 'Hidden — click to show'}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition ${
                        visible
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditInfoKey(def.key)}
                      title="Edit this section"
                      className="p-2 rounded-lg text-slate-400 hover:text-spirit-700 hover:bg-spirit-50 transition"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveConfirmKey(def.key)}
                      title="Remove this section"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {homepageRemoved.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Removed ({homepageRemoved.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {homepageRemoved.map((key) => {
                  const def = HOMEPAGE_SECTIONS.find((s) => s.key === key);
                  if (!def) return null;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => restoreHomepageSection(key)}
                      title="Restore this section"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 transition"
                    >
                      {def.label}
                      <span className="text-spirit-600 font-bold">Restore</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Remove Section Confirmation */}
      {removeConfirmKey && (() => {
        const def = HOMEPAGE_SECTIONS.find((s) => s.key === removeConfirmKey);
        if (!def) return null;
        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-100">
              <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">Remove "{def.label}"?</h3>
              <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                It will stop showing on the Home page and drop off this list. Unlike deleting a designed
                section, nothing is actually lost — you can bring it back anytime from the "Removed" list below.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRemoveConfirmKey(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => removeHomepageSection(def.key)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-md transition"
                >
                  Remove Section
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Edit Section Info */}
      {editInfoKey && (() => {
        const def = HOMEPAGE_SECTIONS.find((s) => s.key === editInfoKey);
        const info = HOMEPAGE_SECTION_EDIT_INFO[editInfoKey];
        if (!def || !info) return null;
        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-100">
              <div className="w-11 h-11 rounded-full bg-spirit-50 text-spirit-700 flex items-center justify-center mb-3">
                <Pencil className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">Edit "{def.label}"</h3>
              <p className="text-xs text-slate-500 mb-5 leading-relaxed">{info.note}</p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditInfoKey(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Close
                </button>
                {info.existingTab && info.tabKey && onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditInfoKey(null);
                      onNavigateTab(info.tabKey!);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-spirit-800 hover:bg-spirit-700 text-white shadow-md transition"
                  >
                    Go to {info.existingTab}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Content Area: Tabs, Search & Sections Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Controls Toolbar */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl w-full md:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === 'all' 
                  ? 'bg-white text-slate-900 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Content ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === 'home' 
                  ? 'bg-white text-slate-900 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Homepage (/)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('subpages')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === 'subpages' 
                  ? 'bg-white text-slate-900 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Subpages
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('custom_pages')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === 'custom_pages' 
                  ? 'bg-white text-slate-900 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Pages ({customPagesCount})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title or target..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-accent-500 transition bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        {/* Content Table / List */}
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-accent-600 mb-3" />
            <p className="text-sm font-semibold">Loading page sections...</p>
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="p-16 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <FolderOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-serif font-bold text-slate-800 mb-1">No page sections found</h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              {searchQuery ? 'No sections match your search criteria.' : 'You haven\'t created any page sections yet. Use the Elementor builder to start designing.'}
            </p>
            <button
              type="button"
              onClick={handleCreateNewSection}
              className="px-5 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-500 text-white text-xs font-bold transition inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Create First Section
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 pl-6 pr-2 w-8"></th>
                  <th className="py-4 px-6">Title & Type</th>
                  <th className="py-4 px-6">Page Target</th>
                  <th className="py-4 px-6">Components</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSections.map(sec => {
                  const isElementor = sec.config?.isElementor || (sec.config?.elements && sec.config.elements.length > 0);
                  const blockCount = sec.config?.elements?.length || 1;
                  const liveLink = sec.isPage
                    ? `#/p/${sec.slug || sec.pageTarget.replace(/^\/p\//, '')}`
                    : `#${sec.pageTarget}`;

                  return (
                    <tr
                      key={sec.id}
                      draggable
                      onDragStart={() => setDraggedSectionId(sec.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverSectionId !== sec.id) setDragOverSectionId(sec.id);
                        moveFilteredSection(sec.id);
                      }}
                      onDragEnd={() => {
                        setDraggedSectionId(null);
                        setDragOverSectionId(null);
                        persistSectionOrder();
                      }}
                      className={`hover:bg-slate-50/60 transition group ${draggedSectionId === sec.id ? 'opacity-40' : ''} ${
                        dragOverSectionId === sec.id && draggedSectionId !== sec.id ? 'bg-accent-50/60' : ''
                      }`}
                    >
                      <td className="py-4 pl-6 pr-2 w-8">
                        <span className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 transition" title="Drag to reorder">
                          <GripVertical className="w-4 h-4" />
                        </span>
                      </td>
                      {/* Title & Type */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold ${
                            sec.isPage ? 'bg-sky-100 text-sky-700' : 'bg-accent-100 text-accent-700'
                          }`}>
                            {sec.isPage ? <Globe className="w-4 h-4" /> : <Layout className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 group-hover:text-accent-600 transition flex items-center gap-2">
                              <span>{sec.title}</span>
                              {sec.isPage && (
                                <span className="text-[10px] uppercase font-bold bg-sky-50 text-sky-600 border border-sky-200 px-2 py-0.5 rounded-full">
                                  Custom Page
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-400 block mt-0.5">
                              {isElementor ? 'Elementor Visual Layout' : 'Rich Text Section'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Page Target */}
                      <td className="py-4 px-6">
                        <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200">
                          {sec.pageTarget}
                        </span>
                      </td>

                      {/* Components Info */}
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                          <Layers className="w-3.5 h-3.5 text-slate-400" />
                          {blockCount} {blockCount === 1 ? 'Block' : 'Blocks'}
                        </span>
                      </td>

                      {/* Status — click to toggle show/hide on the live site */}
                      <td className="py-4 px-6">
                        {sec.status === 'draft' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(sec)}
                            title="Hidden — click to publish and show it on the site"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition cursor-pointer"
                          >
                            Draft
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(sec)}
                            title="Live on the site — click to hide it (set to draft)"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                          >
                            <CheckCircle className="w-3 h-3 text-emerald-600" /> Published
                          </button>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(sec)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-accent-600 hover:text-white text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
                            title="Open Elementor Builder"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>

                          <a
                            href={liveLink}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs transition"
                            title="View on site"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>

                          {sec.isPage && (
                            <MenuDisplayPicker pageTarget={sec.pageTarget} pageTitle={sec.title} variant="full" />
                          )}

                          <button
                            type="button"
                            onClick={() => handleDuplicate(sec)}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs transition"
                            title="Duplicate"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(sec)}
                            className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs transition"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">
              {deleteTarget.isPage ? 'Delete this page?' : 'Delete this section?'}
            </h3>
            <p className="text-xs text-slate-500 mb-1 leading-relaxed">
              <span className="font-bold text-slate-700">"{deleteTarget.title}"</span>
              {deleteTarget.isPage ? (
                <>
                  {' '}is a standalone custom page. Deleting it removes the page immediately — its URL
                  (<span className="font-mono">/p/{deleteTarget.slug || deleteTarget.pageTarget.replace(/^\/p\//, '')}</span>)
                  will stop working, and any menu links or buttons pointing to it will break.
                </>
              ) : (
                <> will immediately stop showing on {pageTargetLabel(deleteTarget.pageTarget)} — visitors will no longer see it.</>
              )}
            </p>
            <p className="text-xs text-slate-500 mb-6">
              It'll move to <span className="font-bold text-slate-700">Admin &gt; Trash</span>, where you can restore it or delete it permanently.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-md transition"
              >
                {deleteTarget.isPage ? 'Delete Page' : 'Delete Section'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Screen Elementor Visual Builder Modal */}
      {isElementorOpen && (
        <ElementorBuilder
          initialSection={editingSection}
          onSave={handleSaveFromElementor}
          onClose={() => {
            setIsElementorOpen(false);
            setEditingSection(null);
            fetchSections();
          }}
        />
      )}
    </div>
  );
};

export default PageSectionBuilder;
