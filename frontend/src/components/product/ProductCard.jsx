import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { formatPrice, imageUrl } from '../../utils/format';
import WishlistButton from './WishlistButton';

export default function ProductCard({ product }) {
  const {
    _id,
    slug,
    name,
    brand,
    price,
    mrp,
    images,
    rating,
    numReviews,
    discountPercent,
    inStock,
    isLowStock,
    stock,
  } = product;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-gray-200 transition hover:shadow-lg hover:ring-gray-300">
      <Link to={`/product/${slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square overflow-hidden bg-gray-100">
          <img
            src={imageUrl(images?.[0])}
            alt={name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-300 ${
              images?.[1] ? 'group-hover:opacity-0' : 'group-hover:scale-105'
            }`}
          />
          {images?.[1] && (
            <img
              src={imageUrl(images[1])}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-300 group-hover:opacity-100"
            />
          )}

          {discountPercent > 0 && (
            <span className="absolute left-2 top-2 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
              {discountPercent}% OFF
            </span>
          )}

          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70">
              <span className="rounded-md bg-gray-900 px-3 py-1 text-xs font-semibold text-white">
                Out of stock
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3">
          {brand && (
            <p className="truncate text-xs font-medium uppercase tracking-wide text-gray-500">{brand}</p>
          )}
          <h3 className="mt-0.5 line-clamp-2 min-h-10 text-sm font-medium text-gray-900">{name}</h3>

          {numReviews > 0 && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-0.5 rounded bg-green-600 px-1.5 py-0.5 font-semibold text-white">
                {rating.toFixed(1)} <Star size={10} fill="currentColor" strokeWidth={0} />
              </span>
              <span className="text-gray-500">({numReviews})</span>
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
            <span className="text-base font-bold text-gray-900">{formatPrice(price)}</span>
            {mrp > price && <span className="text-xs text-gray-400 line-through">{formatPrice(mrp)}</span>}
          </div>

          {isLowStock && <p className="mt-1 text-xs font-medium text-orange-600">Only {stock} left</p>}
        </div>
      </Link>

      <WishlistButton productId={_id} className="absolute right-2 top-2 z-10" />
    </div>
  );
}