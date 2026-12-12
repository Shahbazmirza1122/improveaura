import React, { useEffect, useState } from 'react';
import {
  Search,
  Edit3,
  Trash2,
  X,
  Star,
  AlertCircle,
  MessageSquareQuote,
  Check,
  Eye,
  EyeOff,
  Package,
} from 'lucide-react';
import {
  ProductReview,
  getStoredReviews,
  saveStoredReviews,
} from '../data/reviewsData';
import { Product } from '../data/products';
import { supabase } from '../lib/supabase';
import { recomputeProductRatingAggregate } from '../lib/reviews';
import { adminDb } from '../lib/adminAuth';
import { useAdminSession } from '../context/AdminSessionContext';

interface ReviewsManagerProps {
  products: Product[];
  onNotification?: (msg: string) => void;
}

type StatusFilter = 'all' | 'visible' | 'hidden';

const emptyEditForm = {
  customerName: '',
  rating: 5,
  comment: '',
  status: 'visible' as 'visible' | 'hidden',
};

export const ReviewsManager: React.FC<ReviewsManagerProps> = ({ products, onNotification }) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [productFilter, setProductFilter] = useState<string>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyEditForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; productId: string; customerName: string } | null>(null);
  const session = useAdminSession();

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const notify = (msg: string) => {
    if (onNotification) onNotification(msg);
  };

  const loadData = async () => {
    if (!session) return;
    setIsLoading(true);
    try {
      // Goes through the admin proxy (service-role key), not the public
      // client — reviews' customer_email column is hidden from the public
      // anon key, but admins still need to see it here.
      const data = await adminDb.list('reviews', session.token, { order: 'created_at.desc' });

      if (data) {
        const mapped: ProductReview[] = data.map((r: any) => ({
          id: r.id,
          productId: String(r.product_id),
          customerName: r.customer_name,
          customerEmail: r.customer_email || '',
          rating: r.rating ?? 5,
          comment: r.comment || '',
          status: r.status === 'hidden' ? 'hidden' : 'visible',
          createdAt: r.created_at,
        }));
        setReviews(mapped);
        saveStoredReviews(mapped);
      } else {
        setReviews(getStoredReviews());
      }
    } catch (e) {
      console.warn('Error loading reviews from Supabase, using local:', e);
      setReviews(getStoredReviews());
    } finally {
      setIsLoading(false);
    }
  };

  const productName = (id: string) => products.find((p) => String(p.id) === String(id))?.name || `#${id}`;

  const openEdit = (r: ProductReview) => {
    setFormError(null);
    setForm({
      customerName: r.customerName,
      rating: r.rating,
      comment: r.comment,
      status: r.status,
    });
    setEditingId(r.id);
    setIsModalOpen(true);
  };

  const applyLocalUpdate = (updated: ProductReview[]) => {
    setReviews(updated);
    saveStoredReviews(updated);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingId) return;
    if (!form.customerName.trim()) {
      setFormError('Please enter the customer name.');
      return;
    }
    if (!form.comment.trim()) {
      setFormError('Please enter the review text.');
      return;
    }
    setFormError(null);
    setIsLoading(true);

    const target = reviews.find((r) => r.id === editingId);
    const updatedList = reviews.map((r) =>
      r.id === editingId
        ? { ...r, customerName: form.customerName.trim(), rating: form.rating, comment: form.comment.trim(), status: form.status }
        : r
    );
    applyLocalUpdate(updatedList);

    try {
      if (!session) throw new Error('Please log in again.');
      await adminDb.update('reviews', editingId, {
        customer_name: form.customerName.trim(),
        rating: form.rating,
        comment: form.comment.trim(),
        status: form.status,
      }, session.token);
    } catch (err) {
      console.warn('Could not sync review update to Supabase:', err);
    }

    if (target) {
      await recomputeProductRatingAggregate(target.productId);
    }

    setIsLoading(false);
    setIsModalOpen(false);
    notify('Review updated successfully!');
  };

  const handleToggleVisibility = async (r: ProductReview) => {
    const nextStatus: 'visible' | 'hidden' = r.status === 'visible' ? 'hidden' : 'visible';
    const updatedList = reviews.map((item) => (item.id === r.id ? { ...item, status: nextStatus } : item));
    applyLocalUpdate(updatedList);
    try {
      if (!session) throw new Error('Please log in again.');
      await adminDb.update('reviews', r.id, { status: nextStatus }, session.token);
    } catch (e) {
      console.warn('Could not update review visibility in Supabase:', e);
    }
    await recomputeProductRatingAggregate(r.productId);
    notify(nextStatus === 'visible' ? 'Review is now visible on the product page.' : 'Review hidden from the product page.');
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    const { id, productId } = deleteConfirm;
    const updated = reviews.filter((r) => r.id !== id);
    applyLocalUpdate(updated);
    try {
      if (!session) throw new Error('Please log in again.');
      await adminDb.remove('reviews', id, session.token);
    } catch (e) {
      console.warn('Could not delete review from Supabase:', e);
    }
    await recomputeProductRatingAggregate(productId);
    notify('Review deleted successfully.');
    setDeleteConfirm(null);
  };

  const filtered = reviews
    .filter((r) => statusFilter === 'all' || r.status === statusFilter)
    .filter((r) => productFilter === 'all' || String(r.productId) === String(productFilter))
    .filter(
      (r) =>
        r.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.comment.toLowerCase().includes(searchTerm.toLowerCase()) ||
        productName(r.productId).toLowerCase().includes(searchTerm.toLowerCase())
    );

  const visibleCount = reviews.filter((r) => r.status === 'visible').length;
  const hiddenCount = reviews.filter((r) => r.status === 'hidden').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center shadow-xs">
              <Star className="w-5 h-5 text-spirit-700" />
            </span>
            <div>
              <h1 className="text-2xl font-serif font-bold text-gray-900">Product Reviews</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Customer reviews appear on their product page automatically. Hide, edit, or delete any review here —
                each product's star rating updates automatically from its visible reviews.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by customer, product, or text..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
            />
          </div>

          <div className="relative w-full lg:w-56">
            <Package className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-spirit-500 outline-none appearance-none"
            >
              <option value="all">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {([
              { key: 'all', label: 'All' },
              { key: 'visible', label: `Visible${visibleCount > 0 ? ` (${visibleCount})` : ''}` },
              { key: 'hidden', label: `Hidden${hiddenCount > 0 ? ` (${hiddenCount})` : ''}` },
            ] as { key: StatusFilter; label: string }[]).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                  statusFilter === tab.key ? 'bg-spirit-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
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
          <MessageSquareQuote className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Reviews Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchTerm || productFilter !== 'all' || statusFilter !== 'all'
              ? 'No reviews match your filters.'
              : 'Customers can leave a star rating and a comment from any product page — they will show up here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div
              key={r.id}
              className={`bg-white rounded-2xl border shadow-xs hover:shadow-md transition-all duration-200 p-5 ${
                r.status === 'hidden' ? 'border-gray-200 opacity-60' : 'border-gray-200 hover:border-spirit-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        r.status === 'visible'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-gray-100 text-gray-500 border border-gray-200'
                      }`}
                    >
                      {r.status === 'visible' ? 'Visible' : 'Hidden'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <Package size={11} /> {productName(r.productId)}
                    </span>
                    {r.createdAt && (
                      <span className="text-[10px] text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 mb-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={13} className={i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'} />
                    ))}
                  </div>

                  <h3 className="font-serif font-bold text-base text-gray-950">{r.customerName}</h3>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">{r.comment}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(r)}
                    title={r.status === 'visible' ? 'Hide from product page' : 'Show on product page'}
                    className={`p-1.5 rounded-lg transition ${
                      r.status === 'visible'
                        ? 'text-gray-400 hover:text-amber-600 hover:bg-amber-50'
                        : 'text-emerald-600 hover:text-white hover:bg-emerald-600 bg-emerald-50'
                    }`}
                  >
                    {r.status === 'visible' ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    title="Edit review"
                    className="p-1.5 text-gray-400 hover:text-spirit-900 hover:bg-slate-100 rounded-lg transition"
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm({ id: r.id, productId: r.productId, customerName: r.customerName })}
                    title="Delete review"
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

      {/* Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-spirit-200 z-10 animate-scale-up p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-spirit-100 text-spirit-900 flex items-center justify-center">
                  <Star size={20} className="text-spirit-700" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-xl text-spirit-950">Edit Review</h3>
                  <p className="text-xs text-slate-500">Adjust what the customer wrote, or change its visibility.</p>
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
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={form.customerName}
                  onChange={(e) => {
                    setForm({ ...form, customerName: e.target.value });
                    if (formError) setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Rating</label>
                <div className="flex items-center gap-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white w-fit">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setForm({ ...form, rating: n })} className="p-0.5">
                      <Star size={20} className={n <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Review Text *</label>
                <textarea
                  rows={4}
                  value={form.comment}
                  onChange={(e) => {
                    setForm({ ...form, comment: e.target.value });
                    if (formError) setFormError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none font-medium"
                >
                  <option value="visible">Visible (shown on product page)</option>
                  <option value="hidden">Hidden</option>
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
                  <span>{isLoading ? 'Saving...' : 'Update Review'}</span>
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
            <h3 className="font-bold text-gray-900 mb-1">Delete Review?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to remove <strong>{deleteConfirm.customerName}</strong>'s review? This cannot be undone.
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

export default ReviewsManager;
