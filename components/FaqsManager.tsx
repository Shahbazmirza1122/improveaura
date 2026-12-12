import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  AlertCircle,
  HelpCircle,
  Check,
  ArrowUp,
  ArrowDown,
  Store,
  Package,
  Globe,
} from 'lucide-react';
import {
  FaqItem,
  FaqProductScope,
  getStoredFaqs,
  saveStoredFaqs,
} from '../data/faqsData';
import { Product, products as staticProducts } from '../data/products';
import { supabase } from '../lib/supabase';
import { adminDb } from '../lib/adminAuth';
import { useAdminSession } from '../context/AdminSessionContext';

interface FaqsManagerProps {
  onNotification?: (msg: string) => void;
}

const emptyForm = {
  question: '',
  answer: '',
  showOnFaqPage: true,
  showOnStorePage: false,
  productScope: 'none' as FaqProductScope,
  productIds: [] as string[],
  status: 'active' as 'active' | 'inactive',
};

type StatusFilter = 'all' | 'active' | 'inactive';

export const FaqsManager: React.FC<FaqsManagerProps> = ({ onNotification }) => {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [products, setProducts] = useState<Product[]>(staticProducts);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; question: string } | null>(null);
  const session = useAdminSession();

  useEffect(() => {
    loadData();
  }, []);

  const notify = (msg: string) => {
    if (onNotification) onNotification(msg);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('faqs')
        .select('*')
        .order('order_index', { ascending: true });

      if (!error && data && data.length > 0) {
        const mapped: FaqItem[] = data.map((f: any) => ({
          id: f.id,
          question: f.question,
          answer: f.answer || '',
          showOnFaqPage: f.show_on_faq_page ?? true,
          showOnStorePage: f.show_on_store_page ?? false,
          productScope: (f.product_scope as FaqProductScope) || 'none',
          productIds: f.product_ids || [],
          order: f.order_index ?? 0,
          status: f.status === 'inactive' ? 'inactive' : 'active',
          createdAt: f.created_at,
        }));
        setFaqs(mapped);
        saveStoredFaqs(mapped);
      } else {
        setFaqs(getStoredFaqs());
      }
    } catch (e) {
      console.warn('Error loading FAQs from Supabase, using local:', e);
      setFaqs(getStoredFaqs());
    }

    // Products are only needed for the "specific products" picker — fetched
    // independently (not shared with Admin's own `products` state) since
    // this manager is a standalone tab that may be opened without ever
    // visiting the Products tab first.
    try {
      const { data, error } = await supabase.from('products').select('id, name, price');
      if (!error && data && data.length > 0) {
        setProducts(data.map((p: any) => ({ id: String(p.id), name: p.name, price: p.price } as Product)));
      }
    } catch (e) {
      console.warn('Error loading products for FAQ assignment, using local catalog:', e);
    }

    setIsLoading(false);
  };

  const openAdd = () => {
    setFormError(null);
    setForm(emptyForm);
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEdit = (f: FaqItem) => {
    setFormError(null);
    setForm({
      question: f.question,
      answer: f.answer,
      showOnFaqPage: f.showOnFaqPage,
      showOnStorePage: f.showOnStorePage,
      productScope: f.productScope,
      productIds: f.productIds,
      status: f.status,
    });
    setEditingId(f.id);
    setIsModalOpen(true);
  };

  const toggleProductId = (id: string) => {
    setForm((prev) => ({
      ...prev,
      productIds: prev.productIds.includes(id)
        ? prev.productIds.filter((p) => p !== id)
        : [...prev.productIds, id],
    }));
  };

  const persist = async (updatedList: FaqItem[], event = true) => {
    setFaqs(updatedList);
    saveStoredFaqs(updatedList);
    if (event && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('faqs-updated', { detail: updatedList }));
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.question.trim()) {
      setFormError('Please enter the question.');
      return;
    }
    if (!form.answer.trim()) {
      setFormError('Please enter the answer.');
      return;
    }
    if (form.productScope === 'specific' && form.productIds.length === 0) {
      setFormError('Pick at least one product, or choose "All Products" / "Not product-specific" instead.');
      return;
    }
    setFormError(null);
    setIsLoading(true);

    const payload: FaqItem = {
      id: editingId || `faq-${Date.now()}`,
      question: form.question.trim(),
      answer: form.answer.trim(),
      showOnFaqPage: form.showOnFaqPage,
      showOnStorePage: form.showOnStorePage,
      productScope: form.productScope,
      productIds: form.productScope === 'specific' ? form.productIds : [],
      order: editingId ? faqs.find((f) => f.id === editingId)?.order ?? faqs.length : faqs.length,
      status: form.status,
      createdAt: new Date().toISOString(),
    };

    const updatedList = editingId
      ? faqs.map((f) => (f.id === editingId ? payload : f))
      : [...faqs, payload];

    await persist(updatedList);

    try {
      const row = {
        question: payload.question,
        answer: payload.answer,
        show_on_faq_page: payload.showOnFaqPage,
        show_on_store_page: payload.showOnStorePage,
        product_scope: payload.productScope,
        product_ids: payload.productIds,
        order_index: payload.order,
        status: payload.status,
      };
      if (!session) throw new Error('Please log in again.');
      if (editingId) {
        await adminDb.update('faqs', editingId, row, session.token);
      } else {
        await adminDb.insert('faqs', [row], session.token);
      }
    } catch (err) {
      console.warn('Could not sync FAQ to Supabase (saved locally):', err);
    }

    setIsLoading(false);
    setIsModalOpen(false);
    notify(editingId ? 'FAQ updated successfully!' : 'New FAQ added successfully!');
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    const { id } = deleteConfirm;
    const updated = faqs.filter((f) => f.id !== id);
    await persist(updated);
    try {
      if (!session) throw new Error('Please log in again.');
      await adminDb.remove('faqs', id, session.token);
    } catch (e) {
      console.warn('Could not delete FAQ from Supabase:', e);
    }
    notify('FAQ removed successfully.');
    setDeleteConfirm(null);
  };

  const handleMove = async (id: string, direction: -1 | 1) => {
    const sorted = [...faqs].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((f) => f.id === id);
    const swapWith = index + direction;
    if (index === -1 || swapWith < 0 || swapWith >= sorted.length) return;

    const a = sorted[index];
    const b = sorted[swapWith];
    const updated = faqs.map((f) => {
      if (f.id === a.id) return { ...f, order: b.order };
      if (f.id === b.id) return { ...f, order: a.order };
      return f;
    });
    await persist(updated);
    try {
      if (!session) throw new Error('Please log in again.');
      await adminDb.update('faqs', a.id, { order_index: b.order }, session.token);
      await adminDb.update('faqs', b.id, { order_index: a.order }, session.token);
    } catch (e) {
      console.warn('Could not sync FAQ order to Supabase:', e);
    }
  };

  const filtered = faqs
    .filter((f) => statusFilter === 'all' || f.status === statusFilter)
    .filter(
      (f) =>
        f.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.answer.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    .sort((a, b) => a.order - b.order);

  const productName = (id: string) => products.find((p) => String(p.id) === String(id))?.name || `#${id}`;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center shadow-xs">
              <HelpCircle className="w-5 h-5 text-spirit-700" />
            </span>
            <div>
              <h1 className="text-2xl font-serif font-bold text-gray-900">Manage FAQs</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Add questions &amp; answers and choose exactly where each one shows — the public FAQ page, the Store page, and/or specific product pages.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-sm transition shrink-0"
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>+ Add FAQ</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search FAQs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {([
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'inactive', label: 'Inactive' },
            ] as { key: StatusFilter; label: string }[]).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                  statusFilter === tab.key
                    ? 'bg-spirit-900 text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
          <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No FAQs Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchTerm
              ? 'No FAQs match your search.'
              : "You haven't added any FAQs yet. Click '+ Add FAQ' to create your first one."}
          </p>
          <button
            onClick={openAdd}
            className="mt-4 inline-flex items-center gap-2 bg-spirit-900 text-white text-xs font-bold py-2.5 px-5 rounded-xl hover:bg-spirit-800 transition shadow-sm"
          >
            <Plus size={14} strokeWidth={2.5} /> Add First FAQ
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((f, index) => (
            <div
              key={f.id}
              className={`bg-white rounded-2xl border shadow-xs hover:shadow-md transition-all duration-200 p-5 ${
                f.status === 'inactive' ? 'border-gray-200 opacity-60' : 'border-gray-200 hover:border-spirit-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        f.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-gray-100 text-gray-500 border border-gray-200'
                      }`}
                    >
                      {f.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                    {f.showOnFaqPage && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                        <Globe size={11} /> FAQ Page
                      </span>
                    )}
                    {f.showOnStorePage && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200">
                        <Store size={11} /> Store Page
                      </span>
                    )}
                    {f.productScope === 'all' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Package size={11} /> All Products
                      </span>
                    )}
                    {f.productScope === 'specific' && f.productIds.length > 0 && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 max-w-[220px] truncate"
                        title={f.productIds.map(productName).join(', ')}
                      >
                        <Package size={11} /> {f.productIds.length === 1 ? productName(f.productIds[0]) : `${f.productIds.length} Products`}
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif font-bold text-base text-gray-950">{f.question}</h3>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2 leading-relaxed">{f.answer}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <div className="flex flex-col mr-1">
                    <button
                      type="button"
                      onClick={() => handleMove(f.id, -1)}
                      disabled={index === 0}
                      title="Move up"
                      className="p-1 text-gray-400 hover:text-spirit-900 disabled:opacity-25 disabled:cursor-not-allowed transition"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(f.id, 1)}
                      disabled={index === filtered.length - 1}
                      title="Move down"
                      className="p-1 text-gray-400 hover:text-spirit-900 disabled:opacity-25 disabled:cursor-not-allowed transition"
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(f)}
                    title="Edit FAQ"
                    className="p-1.5 text-gray-400 hover:text-spirit-900 hover:bg-slate-100 rounded-lg transition"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm({ id: f.id, question: f.question })}
                    title="Delete FAQ"
                    className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-spirit-200 z-10 animate-scale-up p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center">
                  <HelpCircle size={20} className="text-spirit-700" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-xl text-spirit-950">
                    {editingId ? 'Edit FAQ' : '+ Add FAQ'}
                  </h3>
                  <p className="text-xs text-slate-500">Write the question &amp; answer, then choose where it shows.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2 animate-shake">
                  <AlertCircle size={16} className="text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Question *</label>
                <input
                  type="text"
                  value={form.question}
                  onChange={(e) => {
                    setForm({ ...form, question: e.target.value });
                    if (formError) setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                  placeholder="e.g. How long does it take to see results?"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Answer *</label>
                <textarea
                  rows={4}
                  value={form.answer}
                  onChange={(e) => {
                    setForm({ ...form, answer: e.target.value });
                    if (formError) setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none resize-none"
                  placeholder="Write the answer customers will see..."
                />
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Where should this show?</h4>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showOnFaqPage}
                      onChange={(e) => setForm({ ...form, showOnFaqPage: e.target.checked })}
                      className="w-4 h-4 rounded text-spirit-600 focus:ring-spirit-500"
                    />
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Globe size={13} /> Public FAQ Page
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showOnStorePage}
                      onChange={(e) => setForm({ ...form, showOnStorePage: e.target.checked })}
                      className="w-4 h-4 rounded text-spirit-600 focus:ring-spirit-500"
                    />
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Store size={13} /> Store Page
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Product Pages</label>
                  <select
                    value={form.productScope}
                    onChange={(e) =>
                      setForm({ ...form, productScope: e.target.value as FaqProductScope, productIds: [] })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                  >
                    <option value="none">Not shown on any product page</option>
                    <option value="all">★ Every product page</option>
                    <option value="specific">Specific product(s)...</option>
                  </select>

                  {form.productScope === 'specific' && (
                    <div className="mt-2 max-h-40 overflow-y-auto border border-slate-200 rounded-xl bg-white p-2 space-y-0.5">
                      {products.map((p) => (
                        <label
                          key={p.id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={form.productIds.includes(String(p.id))}
                            onChange={() => toggleProductId(String(p.id))}
                            className="w-3.5 h-3.5 rounded text-spirit-600 focus:ring-spirit-500"
                          />
                          <span className="text-xs text-slate-700">{p.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none font-medium"
                >
                  <option value="active">Active (Visible)</option>
                  <option value="inactive">Inactive (Hidden)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={isLoading}
                  className="bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer active:scale-98"
                >
                  <Check size={16} />
                  <span>{isLoading ? 'Saving...' : editingId ? 'Update FAQ' : 'Save FAQ'}</span>
                </button>
              </div>
            </form>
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
            <h3 className="font-bold text-gray-900 mb-1">Delete FAQ?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to remove "<strong>{deleteConfirm.question}</strong>"? This cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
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

export default FaqsManager;
