import React, { useState } from 'react';
import { Link2, X, Check, AlertCircle, Loader2, ChevronRight } from 'lucide-react';
import {
  type NavMenuItem,
  type NavMenuSection,
  fetchNavMenuSection,
  groupIntoCategories,
} from '../lib/navMenuData';
import { adminDb } from '../lib/adminAuth';
import { useAdminSession } from '../context/AdminSessionContext';

const MENU_SECTION_LABELS: Record<NavMenuSection, string> = {
  spiritual_services_categories: 'Spiritual Services — Categories',
  spiritual_services_grid: 'Spiritual Services — Grid',
  aura_healing: 'Aura Healing',
  our_impact: 'Our Impact',
  contact_links: 'Contact Us',
};
const MENU_SECTIONS = Object.keys(MENU_SECTION_LABELS) as NavMenuSection[];

interface MenuDisplayPickerProps {
  /** The page's route, e.g. "/p/my-page". Picker is disabled until this is set (e.g. slug filled in). */
  pageTarget: string;
  /** Used as the default name when creating a brand-new menu/sub-menu item. */
  pageTitle: string;
  /** Visual size: "full" for a standalone control (page list row), "compact" for inline next to a title (page builder canvas). */
  variant?: 'full' | 'compact';
  onSaved?: (item: NavMenuItem) => void;
}

// Lets an admin pick which menu / sub-menu this page should appear under —
// usable both from the page list (components/PageSectionBuilder.tsx) and
// directly inside the page builder's canvas (components/elementor/ElementorBuilder.tsx)
// so "where should this show" is part of creating the page, not an
// afterthought. Self-contained: fetches/saves nav_menu_items itself.
export const MenuDisplayPicker: React.FC<MenuDisplayPickerProps> = ({
  pageTarget,
  pageTitle,
  variant = 'full',
  onSaved,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuItems, setMenuItems] = useState<NavMenuItem[] | null>(null);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  // When creating a new item: is it a brand-new top-level Menu (its own box
  // in the nav, e.g. "Love Talismans"), or a Sub Menu nested inside an
  // existing Menu's flyout (e.g. "OCD" inside "Healing Talismans")?
  const [placement, setPlacement] = useState<'new_menu' | 'new_submenu'>('new_menu');
  const [section, setSection] = useState<NavMenuSection>('spiritual_services_categories');
  const [existingId, setExistingId] = useState('');
  const [parentId, setParentId] = useState('');
  const [newTitle, setNewTitle] = useState(pageTitle);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = useAdminSession();

  const linkedItem = menuItems?.find((i) => i.href === pageTarget) || null;

  const loadMenuItems = async (): Promise<NavMenuItem[]> => {
    if (menuItems !== null) return menuItems;
    setIsLoadingItems(true);
    const results = await Promise.all(MENU_SECTIONS.map((s) => fetchNavMenuSection(s)));
    const all = results.flatMap((r) => r.items);
    setMenuItems(all);
    setIsLoadingItems(false);
    return all;
  };

  const open = async () => {
    setError(null);
    setNewTitle(pageTitle);
    const items = await loadMenuItems();
    const current = items.find((i) => i.href === pageTarget) || null;
    if (current) {
      // Pre-fill with whatever this page is currently linked to, instead of
      // always resetting to the defaults — so reopening shows the truth.
      setMode('existing');
      setSection(current.section);
      setExistingId(current.id);
      setParentId('');
    } else {
      setMode('existing');
      setSection('spiritual_services_categories');
      setExistingId('');
      setParentId('');
      setPlacement('new_menu');
    }
    setIsOpen(true);
  };

  const handleSave = async () => {
    if (!pageTarget) {
      setError('Set the page URL slug first.');
      return;
    }
    if (!session) {
      setError('Please log in again.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      let savedItem: NavMenuItem | null = null;
      if (mode === 'existing') {
        if (!existingId) {
          setError('Pick a menu item to attach this page to.');
          setSaving(false);
          return;
        }
        await adminDb.update('nav_menu_items', existingId, { href: pageTarget }, session.token);
        savedItem = (menuItems || []).find((i) => i.id === existingId) || null;
      } else {
        const targetParentId = placement === 'new_submenu' ? parentId : null;
        if (placement === 'new_submenu' && !targetParentId) {
          setError('Pick a menu to nest this sub menu item under.');
          setSaving(false);
          return;
        }
        if (!newTitle.trim()) {
          setError('Enter a name for the new menu item.');
          setSaving(false);
          return;
        }
        const siblings = (menuItems || []).filter((i) => i.section === section && i.parentId === targetParentId);
        const { data } = await adminDb.insert(
          'nav_menu_items',
          [
            {
              section,
              parent_id: targetParentId,
              title: newTitle.trim(),
              href: pageTarget,
              icon_name: 'Sparkles',
              bg_color: '#9e164a',
              icon_color: '#ffffff',
              text_color: '#9e164a',
              order_index: siblings.length,
              status: 'active',
            },
          ],
          session.token,
        );
        savedItem = (data && data[0]) || null;
      }
      setMenuItems(null); // force a refetch next time so status badges reflect the change
      const refreshed = await loadMenuItems();
      const confirmed = refreshed.find((i) => i.href === pageTarget) || savedItem;
      setIsOpen(false);
      if (confirmed) onSaved?.(confirmed);
    } catch (err: any) {
      setError(err.message || 'Failed to save. Has the nav_menu_items table been set up yet?');
    } finally {
      setSaving(false);
    }
  };

  const isTopLevelCategoryTarget =
    mode === 'existing' &&
    section === 'spiritual_services_categories' &&
    !!existingId &&
    !!menuItems?.find((i) => i.id === existingId && !i.parentId);

  return (
    <>
      {variant === 'full' ? (
        <button
          type="button"
          onClick={open}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
            linkedItem
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700'
          }`}
          title="Choose which menu or sub-menu this page appears under"
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>{linkedItem ? `In menu: ${linkedItem.title}` : 'Add to Menu'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={!pageTarget}
          className="text-xs font-bold px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-500 hover:border-[#e01e5a] hover:text-[#e01e5a] transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          title={pageTarget ? 'Choose where this page shows in the site menu' : 'Set a page URL slug first'}
        >
          <Link2 className="w-3 h-3" />
          <span>{linkedItem ? `Menu: ${linkedItem.title}` : 'Where should this show?'}</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif font-bold text-lg text-slate-900">Where should this page show?</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2 mb-4">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {linkedItem && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 mb-4">
                <Check className="w-4 h-4 shrink-0" />
                <span>
                  Currently shown under <strong>{MENU_SECTION_LABELS[linkedItem.section]}</strong> as "{linkedItem.title}"
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl mb-4 w-full">
              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'existing' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Attach to Existing Item
              </button>
              <button
                type="button"
                onClick={() => setMode('new')}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
                  mode === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Create New Item
              </button>
            </div>

            <div className="space-y-3">
              {mode === 'existing' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Menu Section</label>
                    <select
                      value={section}
                      onChange={(e) => {
                        setSection(e.target.value as NavMenuSection);
                        setExistingId('');
                        setParentId('');
                      }}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                    >
                      {MENU_SECTIONS.map((s) => (
                        <option key={s} value={s}>{MENU_SECTION_LABELS[s]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Menu Item</label>
                    {isLoadingItems || menuItems === null ? (
                      <div className="flex justify-center py-4 text-slate-300">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </div>
                    ) : (
                      <select
                        value={existingId}
                        onChange={(e) => setExistingId(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="">Select an item...</option>
                        {groupIntoCategories(menuItems.filter((i) => i.section === section))
                          .flatMap((cat) => [
                            { id: cat.id, title: cat.title, depth: 0 },
                            ...cat.items.map((it) => ({ id: it.id, title: it.title, depth: 1 })),
                          ])
                          .map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.depth ? `— ${opt.title}` : opt.title}
                          </option>
                        ))}
                      </select>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1.5">This replaces that item's current link with this page.</p>
                    {isTopLevelCategoryTarget && (
                      <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 mt-2 flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          This is a top-level category heading — on the live site it opens a flyout of its sub-items rather
                          than navigating anywhere, so this link won't be clickable there. Pick one of its sub-items instead,
                          or switch to "Create New Item" to add this page as a new Sub Menu item inside it.
                        </span>
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Add as</label>
                    <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full">
                      <button
                        type="button"
                        onClick={() => setPlacement('new_menu')}
                        className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
                          placement === 'new_menu' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        New Menu
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlacement('new_submenu')}
                        className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition ${
                          placement === 'new_submenu' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        Sub Menu of an Existing Menu
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1">
                      <ChevronRight className="w-3 h-3 shrink-0" />
                      {placement === 'new_menu'
                        ? 'A brand-new top-level entry — its own box in the menu, e.g. "Love Talismans".'
                        : 'Nested inside an existing menu\'s flyout — e.g. "OCD" inside "Healing Talismans".'}
                    </p>
                  </div>

                  {placement === 'new_menu' ? (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Menu Section</label>
                      <select
                        value={section}
                        onChange={(e) => setSection(e.target.value as NavMenuSection)}
                        className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        {MENU_SECTIONS.map((s) => (
                          <option key={s} value={s}>{MENU_SECTION_LABELS[s]}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Choose Menu</label>
                      {isLoadingItems || menuItems === null ? (
                        <div className="flex justify-center py-4 text-slate-300">
                          <Loader2 className="w-5 h-5 animate-spin" />
                        </div>
                      ) : (
                        <select
                          value={parentId ? `${section}::${parentId}` : ''}
                          onChange={(e) => {
                            if (!e.target.value) {
                              setParentId('');
                              return;
                            }
                            const [s, p] = e.target.value.split('::');
                            setSection(s as NavMenuSection);
                            setParentId(p);
                          }}
                          className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                        >
                          <option value="">Select a menu...</option>
                          {MENU_SECTIONS.map((s) => {
                            const topLevelItems = menuItems.filter((i) => i.section === s && !i.parentId);
                            if (topLevelItems.length === 0) return null;
                            return (
                              <optgroup key={s} label={MENU_SECTION_LABELS[s]}>
                                {topLevelItems.map((cat) => (
                                  <option key={cat.id} value={`${s}::${cat.id}`}>{cat.title}</option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Name</label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-5 mt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MenuDisplayPicker;
