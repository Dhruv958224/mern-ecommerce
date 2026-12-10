import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShoppingCart, Minus, Plus, Truck, RefreshCcw, ShieldCheck, PackageX } from 'lucide-react';
import toast from 'react-hot-toast';
import productService from '../services/productService';
import useCart from '../hooks/useCart';
import useRequireLogin from '../hooks/useRequireLogin';
import ImageGallery from '../components/product/ImageGallery';
import ProductCard from '../components/product/ProductCard';
import ReviewSection from '../components/product/ReviewSection';
import WishlistButton from '../components/product/WishlistButton';
import StarRating from '../components/common/StarRating';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { formatPrice } from '../utils/format';

const MAX_QTY = 10;

function Options({ label, options, value, onChange }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-sm font-semibold">
        {label}: <span className="font-normal text-gray-600">{value || 'Select'}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`min-w-12 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
              value === opt
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-gray-300 bg-white hover:border-gray-400'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function RelatedProducts({ slug }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let active = true;
    productService
      .related(slug)
      .then((data) => active && setProducts(data.products))
      .catch(() => active && setProducts([]));
    return () => {
      active = false;
    };
  }, [slug]);

  if (products.length === 0) return null;

  return (
    <section className="mt-14">
      <h2 className="mb-5 text-xl font-bold tracking-tight sm:text-2xl">You may also like</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, 4).map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    </section>
  );
}

export default function ProductDetails() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const requireLogin = useRequireLogin();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setSize('');
    setColor('');
    setQuantity(1);
    setJustAdded(false);
    window.scrollTo({ top: 0 });

    productService
      .get(slug)
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        document.title = `${data.product.name} | ShopSphere`;
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [slug]);

  // Called by the review section after reviews are added, edited or deleted
  const handleSummaryChange = useCallback(({ rating, numReviews }) => {
    setProduct((p) => (p ? { ...p, rating, numReviews } : p));
  }, []);

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          message="This product does not exist or is no longer available."
          actionLabel="Browse all products"
          actionTo="/shop"
        />
      </div>
    );
  }

  if (loading || !product) {
    return (
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  const { sizes, colors, stock, inStock, isLowStock } = product;
  const maxQty = Math.min(stock, MAX_QTY);

  const validateSelection = () => {
    if (sizes.length && !size) {
      toast.error('Please select a size');
      return false;
    }
    if (colors.length && !color) {
      toast.error('Please select a colour');
      return false;
    }
    return true;
  };

  const handleAddToCart = async () => {
    if (!requireLogin('Please log in to add items to your cart')) return;
    if (!validateSelection()) return;

    setAdding(true);
    try {
      await addItem(product._id, { quantity, size, color });
      toast.success('Added to cart');
      setJustAdded(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-xs text-gray-500">
        <Link to="/" className="hover:text-brand-600">Home</Link> /{' '}
        {product.category && (
          <>
            <Link to={`/category/${product.category.slug}`} className="hover:text-brand-600">
              {product.category.name}
            </Link>{' '}
            /{' '}
          </>
        )}
        <span className="text-gray-800">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <ImageGallery key={product._id} images={product.images} name={product.name} />

        <div>
          {product.brand && (
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">{product.brand}</p>
          )}
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{product.name}</h1>

          <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm">
            <StarRating value={product.rating} size={18} />
            <span className="text-gray-600">
              {product.numReviews > 0
                ? `${product.rating.toFixed(1)} (${product.numReviews} review${product.numReviews === 1 ? '' : 's'})`
                : 'No reviews yet'}
            </span>
          </a>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold">{formatPrice(product.price)}</span>
            {product.mrp > product.price && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatPrice(product.mrp)}</span>
                <span className="rounded-md bg-red-50 px-2 py-0.5 text-sm font-bold text-red-600">
                  {product.discountPercent}% OFF
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">Inclusive of all taxes</p>

          <p
            className={`mt-4 text-sm font-semibold ${
              !inStock ? 'text-red-600' : isLowStock ? 'text-orange-600' : 'text-green-600'
            }`}
          >
            {!inStock ? 'Out of stock' : isLowStock ? `Hurry, only ${stock} left in stock` : 'In stock'}
          </p>

          {sizes.length > 0 && <Options label="Size" options={sizes} value={size} onChange={setSize} />}
          {colors.length > 0 && <Options label="Colour" options={colors} value={color} onChange={setColor} />}

          {inStock && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold">Quantity</p>
              <div className="inline-flex items-center rounded-lg border border-gray-300">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="flex h-10 w-10 items-center justify-center hover:bg-gray-50 disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={quantity >= maxQty}
                  className="flex h-10 w-10 items-center justify-center hover:bg-gray-50 disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              onClick={handleAddToCart}
              loading={adding}
              disabled={!inStock}
              className="flex-1 py-3 sm:flex-none sm:px-8"
            >
              <ShoppingCart size={18} /> {inStock ? 'Add to Cart' : 'Out of Stock'}
            </Button>
            <WishlistButton productId={product._id} showLabel />
          </div>

          {justAdded && (
            <Link
              to="/cart"
              className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline"
            >
              View cart &rarr;
            </Link>
          )}

          <ul className="mt-8 grid gap-3 rounded-xl bg-white p-4 text-sm text-gray-700 ring-1 ring-gray-200 sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck size={18} className="text-brand-600" /> Fast delivery</li>
            <li className="flex items-center gap-2"><RefreshCcw size={18} className="text-brand-600" /> 7-day returns</li>
            <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-brand-600" /> Secure payment</li>
          </ul>

          <div className="mt-8">
            <h2 className="text-lg font-semibold">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{product.description}</p>
          </div>
        </div>
      </div>

      <ReviewSection key={product._id} productSlug={product.slug} onSummaryChange={handleSummaryChange} />

      <RelatedProducts slug={product.slug} />
    </div>
  );
}