import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import useWishlist from '../../hooks/useWishlist';
import useCart from '../../hooks/useCart';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, imageUrl } from '../../utils/format';

export default function Wishlist() {
  const { products, loading, remove } = useWishlist();
  const { addItem } = useCart();
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    document.title = 'My Wishlist | ShopSphere';
  }, []);

  const handleRemove = async (id) => {
    setBusyId(id);
    try {
      await remove(id);
      toast.success('Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // Add to the cart first; only remove from the wishlist if that worked
  const handleMoveToCart = async (product) => {
    setBusyId(product._id);
    try {
      await addItem(product._id, { quantity: 1 });
    } catch (err) {
      toast.error(err.message);
      setBusyId(null);
      return;
    }
    try {
      await remove(product._id);
    } catch {
      // The item is in the cart; leaving it in the wishlist as well is harmless
    }
    toast.success('Moved to cart');
    setBusyId(null);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Skeleton className="mb-6 h-8 w-48" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          message="Tap the heart on any product to save it here for later."
          actionLabel="Discover products"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">
        My Wishlist <span className="text-base font-medium text-gray-500">({products.length})</span>
      </h1>

      <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => {
          const busy = busyId === p._id;
          const needsOptions = p.sizes.length > 0 || p.colors.length > 0;

          return (
            <li key={p._id} className="flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
              <Link to={`/product/${p.slug}`} className="relative block aspect-square bg-gray-100">
                <img src={imageUrl(p.images?.[0])} alt={p.name} className="h-full w-full object-cover" />
                {!p.inStock && (
                  <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-xs font-semibold">
                    <span className="rounded-md bg-gray-900 px-3 py-1 text-white">Out of stock</span>
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-3">
                {p.brand && (
                  <p className="truncate text-xs font-medium uppercase tracking-wide text-gray-500">{p.brand}</p>
                )}
                <Link
                  to={`/product/${p.slug}`}
                  className="line-clamp-2 min-h-10 text-sm font-medium hover:text-brand-600"
                >
                  {p.name}
                </Link>

                <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-bold">{formatPrice(p.price)}</span>
                  {p.mrp > p.price && (
                    <span className="text-xs text-gray-400 line-through">{formatPrice(p.mrp)}</span>
                  )}
                </div>

                <div className="mt-auto space-y-2 pt-3">
                  {!p.inStock ? (
                    <Button disabled className="w-full py-2">
                      Out of stock
                    </Button>
                  ) : needsOptions ? (
                    <Link
                      to={`/product/${p.slug}`}
                      className="block rounded-lg bg-brand-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-brand-700"
                    >
                      Select options
                    </Link>
                  ) : (
                    <Button onClick={() => handleMoveToCart(p)} loading={busy} className="w-full py-2">
                      <ShoppingCart size={16} /> Move to cart
                    </Button>
                  )}

                  <button
                    onClick={() => handleRemove(p._id)}
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}