import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import productService from '../../services/productService';
import useAuth from '../../hooks/useAuth';
import StarRating from '../common/StarRating';
import Pagination from '../common/Pagination';
import Button from '../common/Button';
import { Skeleton } from '../common/Skeleton';
import { formatDate } from '../../utils/format';

const EMPTY_DISTRIBUTION = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={n <= (hover || value) ? 'text-amber-400' : 'text-gray-300'}
        >
          <Star size={28} fill="currentColor" strokeWidth={0} />
        </button>
      ))}
    </div>
  );
}

export default function ReviewSection({ productSlug, onSummaryChange }) {
  const { user } = useAuth();

  const [data, setData] = useState({
    reviews: [],
    pages: 1,
    total: 0,
    rating: 0,
    numReviews: 0,
    distribution: EMPTY_DISTRIBUTION,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ rating: 0, comment: '' });
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Keep the latest callback without making it a dependency
  const summaryRef = useRef(onSummaryChange);
  summaryRef.current = onSummaryChange;

  const load = useCallback(
    async (p) => {
      try {
        const res = await productService.reviews(productSlug, { page: p, limit: 5 });
        setData(res);
        summaryRef.current?.({ rating: res.rating, numReviews: res.numReviews });
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    },
    [productSlug]
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  const mine = user ? data.reviews.find((r) => r.user?._id === user._id) : null;
  const showForm = user && (!mine || editingId);

  const startEdit = (review) => {
    setEditingId(review._id);
    setForm({ rating: review.rating, comment: review.comment });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ rating: 0, comment: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rating) return toast.error('Please select a star rating');
    if (!form.comment.trim()) return toast.error('Please write a review');

    setSubmitting(true);
    try {
      if (editingId) {
        await productService.updateReview(productSlug, editingId, form);
        toast.success('Review updated');
      } else {
        await productService.addReview(productSlug, form);
        toast.success('Thanks for your review!');
      }
      cancelEdit();
      setPage(1);
      await load(1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm('Delete your review?')) return;
    try {
      await productService.deleteReview(productSlug, review._id);
      toast.success('Review deleted');
      cancelEdit();
      setPage(1);
      await load(1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section id="reviews" className="mt-14">
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Ratings &amp; Reviews</h2>

      <div className="mt-5 grid gap-8 lg:grid-cols-[18rem_1fr]">
        {/* Summary */}
        <div className="h-fit rounded-2xl bg-white p-5 ring-1 ring-gray-200">
          <div className="flex items-center gap-3">
            <span className="text-4xl font-extrabold">{data.rating ? data.rating.toFixed(1) : '-'}</span>
            <div>
              <StarRating value={data.rating} size={18} />
              <p className="mt-0.5 text-xs text-gray-500">
                {data.numReviews} rating{data.numReviews === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <ul className="mt-4 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = data.distribution[star] || 0;
              const percent = data.numReviews ? (count / data.numReviews) * 100 : 0;
              return (
                <li key={star} className="flex items-center gap-2 text-xs text-gray-600">
                  <span className="w-6">{star}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="w-8 text-right">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          {/* Write / edit form */}
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="mb-6 rounded-2xl bg-white p-5 ring-1 ring-gray-200"
            >
              <h3 className="font-semibold">{editingId ? 'Edit your review' : 'Write a review'}</h3>
              <div className="mt-3">
                <StarInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
              </div>
              <textarea
                value={form.comment}
                onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                rows={3}
                maxLength={1000}
                placeholder="Share your experience with this product"
                className="mt-3 w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <div className="mt-3 flex gap-2">
                <Button type="submit" loading={submitting}>
                  {editingId ? 'Save changes' : 'Submit review'}
                </Button>
                {editingId && (
                  <Button variant="outline" onClick={cancelEdit}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          )}

          {!user && (
            <p className="mb-6 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
              <Link to="/login" className="font-semibold underline">
                Log in
              </Link>{' '}
              to write a review.
            </p>
          )}

          {/* Review list */}
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : data.reviews.length === 0 ? (
            <p className="rounded-xl bg-white px-5 py-10 text-center text-sm text-gray-500 ring-1 ring-gray-200">
              No reviews yet. Be the first to review this product.
            </p>
          ) : (
            <>
              <ul className="space-y-4">
                {data.reviews.map((r) => {
                  const isMine = user && r.user?._id === user._id;
                  const canDelete = isMine || user?.role === 'admin';
                  return (
                    <li key={r._id} className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <StarRating value={r.rating} size={15} />
                          <p className="mt-1 text-sm font-semibold">
                            {r.user?.name || 'Customer'}
                            {isMine && <span className="ml-2 text-xs font-medium text-brand-600">(You)</span>}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-gray-400">{formatDate(r.createdAt)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{r.comment}</p>

                      {(isMine || canDelete) && (
                        <div className="mt-3 flex gap-3 text-xs font-semibold">
                          {isMine && (
                            <button
                              onClick={() => startEdit(r)}
                              className="flex items-center gap-1 text-brand-600 hover:underline"
                            >
                              <Pencil size={13} /> Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(r)}
                              className="flex items-center gap-1 text-red-600 hover:underline"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <Pagination page={page} pages={data.pages} onChange={setPage} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}