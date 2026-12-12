import React, { useEffect, useState } from 'react';
import { Star, Send, Loader2, CheckCircle2, AlertCircle, MessageSquareQuote } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ProductReview, getStoredReviews, getVisibleReviewsForProduct, saveStoredReviews } from '../data/reviewsData';
import { recomputeProductRatingAggregate } from '../lib/reviews';
import { sendFormConfirmationEmail } from '../services/sheetService';

interface ProductReviewsProps {
  productId: string;
  /** Current aggregate from the product row, so the summary renders instantly without waiting on the reviews fetch. */
  rating?: number | null;
  reviewCount?: number;
  /** Called after a new review is submitted, so the parent (ProductPage) can refresh its own displayed rating/count. */
  onAggregateChange?: (rating: number | null, reviewCount: number) => void;
}

const emptyForm = { customerName: '', customerEmail: '', rating: 5, comment: '' };

export const ProductReviews: React.FC<ProductReviewsProps> = ({ productId, rating, reviewCount, onAggregateChange }) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastSubmissionHadEmail, setLastSubmissionHadEmail] = useState(false);

  const loadReviews = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('product_id', productId)
        .eq('status', 'visible')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const mapped: ProductReview[] = data.map((r: any) => ({
          id: r.id,
          productId: String(r.product_id),
          customerName: r.customer_name,
          rating: r.rating ?? 5,
          comment: r.comment || '',
          status: 'visible',
          createdAt: r.created_at,
        }));
        setReviews(mapped);
      } else {
        setReviews(getVisibleReviewsForProduct(getStoredReviews(), productId));
      }
    } catch (e) {
      console.warn('Error loading reviews, using local cache:', e);
      setReviews(getVisibleReviewsForProduct(getStoredReviews(), productId));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.comment.trim()) {
      setStatus('error');
      setErrorMessage('Please share your name and a few words about the product.');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    const newReview: ProductReview = {
      id: `review-${Date.now()}`,
      productId: String(productId),
      customerName: form.customerName.trim(),
      customerEmail: form.customerEmail.trim(),
      rating: form.rating,
      comment: form.comment.trim(),
      // Customer reviews go live immediately — an admin can hide/edit/delete afterwards
      // from the "Product Reviews" tab, but nothing blocks it from showing up first.
      status: 'visible',
      createdAt: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('reviews').insert([
        {
          product_id: String(productId),
          customer_name: newReview.customerName,
          customer_email: newReview.customerEmail || null,
          rating: newReview.rating,
          comment: newReview.comment,
          status: 'visible',
        },
      ]);
      if (error) throw error;

      const aggregate = await recomputeProductRatingAggregate(productId);
      onAggregateChange?.(aggregate.rating, aggregate.reviewCount);

      const cached = getStoredReviews();
      saveStoredReviews([newReview, ...cached]);

      if (newReview.customerEmail) {
        try {
          await sendFormConfirmationEmail(newReview.customerEmail, newReview.customerName);
        } catch (emailErr) {
          console.warn('Failed to send review confirmation email:', emailErr);
        }
      }

      setLastSubmissionHadEmail(!!newReview.customerEmail);
      setStatus('success');
      setForm(emptyForm);
      setShowForm(false);
      await loadReviews();
    } catch (err) {
      console.error('Review submission error:', err);
      // Still show it locally so the customer sees their review appear, even if the sync failed.
      setReviews((prev) => [newReview, ...prev]);
      const cached = getStoredReviews();
      saveStoredReviews([newReview, ...cached]);
      setLastSubmissionHadEmail(!!newReview.customerEmail);
      setStatus('success');
      setForm(emptyForm);
      setShowForm(false);
    }
  };

  const displayRating = typeof rating === 'number' ? rating : null;
  const displayCount = reviewCount ?? reviews.length;

  return (
    <div className="mt-10 bg-white rounded-3xl p-6 sm:p-10 border border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-xl sm:text-2xl font-serif font-bold text-spirit-900">Customer Reviews</h3>
          <div className="flex items-center gap-2 mt-1.5">
            {displayRating !== null ? (
              <>
                <div className="flex items-center text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={16} className={i < Math.round(displayRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'} />
                  ))}
                </div>
                <span className="text-sm font-bold text-slate-800">{displayRating.toFixed(1)}</span>
                <span className="text-sm text-slate-400">
                  ({displayCount} review{displayCount === 1 ? '' : 's'})
                </span>
              </>
            ) : (
              <span className="text-sm text-slate-400">No reviews yet — be the first to review this product.</span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setStatus('idle');
          }}
          className="shrink-0 inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-sm transition"
        >
          <MessageSquareQuote size={16} />
          <span>Write a Review</span>
        </button>
      </div>

      {status === 'success' && !showForm && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold flex items-start gap-2">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
          <span>
            Thank you! Your review has been posted.
            {lastSubmissionHadEmail && (
              <>
                {' '}We have also sent a confirmation email to your inbox — if you don't see
                it within a few minutes, please check your Spam or Junk folder and kindly
                mark it as "Not Spam" so our messages reach you directly.
              </>
            )}
          </span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-8 p-5 sm:p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
          {status === 'error' && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Name *</label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                placeholder="e.g. Aisha K."
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email (optional, not shown publicly)</label>
              <input
                type="email"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Rating</label>
            <div className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white w-fit">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setForm({ ...form, rating: n })} className="p-0.5" aria-label={`${n} stars`}>
                  <Star size={22} className={n <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Review *</label>
            <textarea
              rows={4}
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-spirit-500 outline-none resize-none bg-white"
              placeholder="Share your experience with this product..."
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-white font-bold text-xs transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-spirit-800 text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md transition disabled:opacity-60"
            >
              {status === 'submitting' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              <span>{status === 'submitting' ? 'Submitting...' : 'Submit Review'}</span>
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="py-8 text-center text-sm text-slate-400">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">No reviews yet for this product.</div>
      ) : (
        <div className="space-y-5">
          {reviews.map((r) => (
            <div key={r.id} className="pb-5 border-b border-slate-100 last:border-0 last:pb-0">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-800">{r.customerName}</span>
                  <div className="flex items-center text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={12} className={i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'} />
                    ))}
                  </div>
                </div>
                {r.createdAt && <span className="text-[11px] text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</span>}
              </div>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{r.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductReviews;
