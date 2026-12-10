import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Minus, Plus, Trash2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import useCart from '../../hooks/useCart';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, imageUrl } from '../../utils/format';

export default function Cart() {
  const { items, summary, loading, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  const [busyId, setBusyId] = useState(null);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    document.title = 'Shopping Cart | ShopSphere';
  }, []);

  const run = async (id, action) => {
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async () => {
    if (!window.confirm('Remove all items from your cart?')) return;
    setClearing(true);
    try {
      await clearCart();
      toast.success('Cart cleared');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setClearing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          message="Looks like you have not added anything yet. Find something you like."
          actionLabel="Continue shopping"
          actionTo="/shop"
        />
      </div>
    );
  }

  const canCheckout = !summary.hasIssues && summary.subtotal > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">
          Shopping Cart{' '}
          <span className="text-base font-medium text-gray-500">
            ({summary.itemCount} item{summary.itemCount === 1 ? '' : 's'})
          </span>
        </h1>
        <button
          onClick={handleClear}
          disabled={clearing}
          className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
        >
          Clear cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ul className="space-y-4">
          {items.map((item) => {
            const busy = busyId === item._id;
            return (
              <li
                key={item._id}
                className={`flex gap-4 rounded-2xl bg-white p-4 ring-1 ${
                  item.available ? 'ring-gray-200' : 'ring-red-200'
                }`}
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100 sm:h-28 sm:w-28"
                >
                  <img src={imageUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  {item.brand && (
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{item.brand}</p>
                  )}
                  <Link
                    to={`/product/${item.slug}`}
                    className="line-clamp-2 text-sm font-semibold hover:text-brand-600"
                  >
                    {item.name}
                  </Link>

                  {(item.size || item.color) && (
                    <p className="mt-1 text-xs text-gray-500">
                      {[item.size && `Size: ${item.size}`, item.color && `Colour: ${item.color}`]
                        .filter(Boolean)
                        .join('  |  ')}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                    <span className="font-bold">{formatPrice(item.price)}</span>
                    {item.mrp > item.price && (
                      <span className="text-xs text-gray-400 line-through">{formatPrice(item.mrp)}</span>
                    )}
                  </div>

                  {!item.available && (
                    <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-red-600">
                      <AlertCircle size={14} className="mt-px shrink-0" /> {item.issue}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center rounded-lg border border-gray-300">
                      <button
                        onClick={() => run(item._id, () => updateQuantity(item._id, item.quantity - 1))}
                        disabled={busy || item.quantity <= 1}
                        className="flex h-9 w-9 items-center justify-center hover:bg-gray-50 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-9 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => run(item._id, () => updateQuantity(item._id, item.quantity + 1))}
                        disabled={busy || item.quantity >= item.maxQuantity}
                        className="flex h-9 w-9 items-center justify-center hover:bg-gray-50 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      {item.available && (
                        <span className="text-sm font-bold">{formatPrice(item.lineTotal)}</span>
                      )}
                      <button
                        onClick={() =>
                          run(item._id, async () => {
                            await removeItem(item._id);
                            toast.success('Item removed');
                          })
                        }
                        disabled={busy}
                        className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit rounded-2xl bg-white p-5 ring-1 ring-gray-200 lg:sticky lg:top-36">
          <h2 className="font-semibold">Order summary</h2>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Price ({summary.itemCount} items)</dt>
              <dd>{formatPrice(summary.mrpTotal)}</dd>
            </div>
            {summary.savings > 0 && (
              <div className="flex justify-between text-green-600">
                <dt>Discount</dt>
                <dd>- {formatPrice(summary.savings)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-bold">
              <dt>Subtotal</dt>
              <dd>{formatPrice(summary.subtotal)}</dd>
            </div>
          </dl>

          <p className="mt-3 text-xs text-gray-500">Shipping and taxes are calculated at checkout.</p>

          {summary.hasIssues && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              Some items are unavailable and are not included in the subtotal. Remove them or reduce the
              quantity to continue.
            </p>
          )}

          <Button
            onClick={() => navigate('/checkout')}
            disabled={!canCheckout}
            className="mt-5 w-full py-3"
          >
            Proceed to Checkout
          </Button>
          <Link
            to="/shop"
            className="mt-3 block text-center text-sm font-semibold text-brand-600 hover:underline"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}