import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageSection } from '../types';
import { getStoreSettings, saveStoreSettings } from '../data/storeSettings';
import { HOMEPAGE_SECTIONS } from '../data/homepageSections';
import { Trash2, RotateCcw, AlertTriangle, Layout, Globe, FolderOpen, Loader2 } from 'lucide-react';

// Everything an admin can delete/remove — a designed Elementor section or
// custom page (components/PageSectionBuilder.tsx, soft-deleted via
// config.trashedAt) and a built-in Home page section (removed via
// StoreSettings.homepageSectionsRemoved) — lands here, restorable. Designed
// sections/pages can also be permanently deleted from here; built-in
// sections can't be (there's no row to delete — see the note in the UI).
export const TrashTab: React.FC = () => {
  const [trashedSections, setTrashedSections] = useState<PageSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [removedHomepageKeys, setRemovedHomepageKeys] = useState<string[]>(
    () => getStoreSettings().homepageSectionsRemoved || []
  );
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<PageSection | null>(null);

  const fetchTrash = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('category', '_page_section_')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const mapped: PageSection[] = data.map((post: any) => {
          let config: any = {};
          try {
            config = JSON.parse(post.content);
          } catch (e) {}
          return {
            id: post.id,
            title: post.title,
            pageTarget: post.excerpt,
            created_at: post.created_at,
            status: post.status || 'published',
            isPage: config.isPage || false,
            slug: config.slug,
            config,
          } as PageSection;
        });
        setTrashedSections(mapped.filter((s) => !!s.config?.trashedAt));
      }
    } catch (e) {
      console.warn('Failed to load trash:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
    const handleUpdate = () => {
      fetchTrash();
      setRemovedHomepageKeys(getStoreSettings().homepageSectionsRemoved || []);
    };
    window.addEventListener('lumina_page_sections_updated', handleUpdate);
    window.addEventListener('store_settings_updated', handleUpdate);
    return () => {
      window.removeEventListener('lumina_page_sections_updated', handleUpdate);
      window.removeEventListener('store_settings_updated', handleUpdate);
    };
  }, []);

  const restoreSection = async (section: PageSection) => {
    setRestoreError(null);
    const { trashedAt, ...restoredConfig } = section.config;
    try {
      const { error } = await supabase
        .from('posts')
        .update({ content: JSON.stringify(restoredConfig) })
        .eq('id', section.id);
      if (error) throw error;
    } catch (e: any) {
      setRestoreError(`Failed to restore "${section.title}": ${e?.message || 'Unknown error'}`);
      return;
    }

    setTrashedSections((prev) => prev.filter((s) => s.id !== section.id));
    try {
      const cached = JSON.parse(localStorage.getItem('lumina_page_sections') || '[]');
      const updatedCache = Array.isArray(cached)
        ? cached.map((s: any) => (s.id === section.id ? { ...s, config: restoredConfig } : s))
        : cached;
      localStorage.setItem('lumina_page_sections', JSON.stringify(updatedCache));
    } catch (e) {}
    window.dispatchEvent(new Event('lumina_page_sections_updated'));
  };

  const permanentlyDeleteSection = async (section: PageSection) => {
    try {
      await supabase.from('posts').delete().eq('id', section.id);
    } catch (e) {
      console.warn(e);
    }
    setTrashedSections((prev) => prev.filter((s) => s.id !== section.id));
    try {
      const cached = JSON.parse(localStorage.getItem('lumina_page_sections') || '[]');
      const updatedCache = Array.isArray(cached) ? cached.filter((s: any) => s.id !== section.id) : cached;
      localStorage.setItem('lumina_page_sections', JSON.stringify(updatedCache));
    } catch (e) {}
    window.dispatchEvent(new Event('lumina_page_sections_updated'));
    setPermanentDeleteTarget(null);
  };

  const restoreHomepageSection = (key: string) => {
    const next = removedHomepageKeys.filter((k) => k !== key);
    setRemovedHomepageKeys(next);
    saveStoreSettings({ ...getStoreSettings(), homepageSectionsRemoved: next });
  };

  const isEmpty = trashedSections.length === 0 && removedHomepageKeys.length === 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 font-sans pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2.5">
          <Trash2 className="w-6 h-6 text-slate-400" /> Trash
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Deleted pages, designed sections, and removed built-in homepage sections all land here — restore
          anything, or permanently delete a designed section/page to free it up for good.
        </p>
      </div>

      {restoreError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl px-4 py-3">
          {restoreError}
        </div>
      )}

      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          <Loader2 className="w-8 h-8 animate-spin text-accent-600 mb-3" />
          <p className="text-sm font-semibold">Loading trash...</p>
        </div>
      ) : isEmpty ? (
        <div className="p-16 text-center max-w-md mx-auto bg-white rounded-2xl border border-slate-200">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-serif font-bold text-slate-800 mb-1">Trash is empty</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Deleted pages, sections, and removed homepage sections will show up here.
          </p>
        </div>
      ) : (
        <>
          {trashedSections.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800">Deleted Pages & Designed Sections</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {trashedSections.map((sec) => (
                  <div key={sec.id} className="flex items-center justify-between gap-4 p-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold ${
                          sec.isPage ? 'bg-sky-100 text-sky-700' : 'bg-accent-100 text-accent-700'
                        }`}
                      >
                        {sec.isPage ? <Globe className="w-4 h-4" /> : <Layout className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{sec.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {sec.isPage ? 'Custom Page' : 'Section'} · {sec.pageTarget} · deleted{' '}
                          {sec.config?.trashedAt ? new Date(sec.config.trashedAt).toLocaleDateString() : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => restoreSection(sec)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermanentDeleteTarget(sec)}
                        title="Delete permanently"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {removedHomepageKeys.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800">Removed Homepage Sections</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Built-in page sections — nothing to permanently delete here, since they're part of the
                  page's design, not stored content. Restore brings them right back.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {removedHomepageKeys.map((key) => {
                  const def = HOMEPAGE_SECTIONS.find((s) => s.key === key);
                  if (!def) return null;
                  return (
                    <div key={key} className="flex items-center justify-between gap-4 p-5">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800">{def.label}</p>
                        {def.description && <p className="text-xs text-slate-400 mt-0.5">{def.description}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => restoreHomepageSection(key)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Permanent Delete Confirmation */}
      {permanentDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-100">
            <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="font-serif font-bold text-lg text-slate-900 mb-2">
              Permanently delete "{permanentDeleteTarget.title}"?
            </h3>
            <p className="text-xs text-slate-500 mb-1 leading-relaxed">
              This removes it from the database entirely — it will no longer be in Trash, and there's no
              further way to get it back.
            </p>
            <p className="text-xs font-bold text-red-600 mb-6 mt-2">This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPermanentDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => permanentlyDeleteSection(permanentDeleteTarget)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-md transition"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrashTab;
