import { useState } from 'react';
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import useWishlist from '../../hooks/useWishlist';
import useRequireLogin from '../../hooks/useRequireLogin';

export default function WishlistButton({ productId, showLabel = false, className = '' }) {
  const { isWishlisted, toggle } = useWishlist();
  const requireLogin = useRequireLogin();
  const [busy, setBusy] = useState(false);

  const active = isWishlisted(productId);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!requireLogin('Please log in to use your wishlist')) return;

    setBusy(true);
    try {
      const added = await toggle(productId);
      toast.success(added ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-semibold transition hover:bg-gray-50 disabled:opacity-60 ${className}`}
      >
        <Heart
          size={18}
          fill={active ? 'currentColor' : 'none'}
          className={active ? 'text-red-500' : 'text-gray-700'}
        />
        {active ? 'Wishlisted' : 'Wishlist'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={active}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm ring-1 ring-gray-200 transition hover:bg-white disabled:opacity-60 ${className}`}
    >
      <Heart
        size={18}
        fill={active ? 'currentColor' : 'none'}
        className={active ? 'text-red-500' : 'text-gray-600'}
      />
    </button>
  );
}