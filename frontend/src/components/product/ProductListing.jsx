import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, PackageSearch } from 'lucide-react';
import productService from '../../services/productService';
import ProductGrid from './ProductGrid';
import ProductFilters from './ProductFilters';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import { ProductGridSkeleton } from '../common/Skeleton';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Customer rating' },
];

const FILTER_KEYS = ['minPrice', 'maxPrice', 'brand', 'minRating', 'inStock', 'page'];
const LIMIT = 12;

// `fixed` holds the part of the query the page decides (category, q or group)
export default function ProductListing({ fixed = {} }) {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ products: [], total: 0, pages: 1, page: 1 });
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fixedKey = JSON.stringify(fixed);
  const paramString = params.toString();

  const values = {
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    brand: params.get('brand') || '',
    minRating: params.get('minRating') || '',
    inStock: params.get('inStock') || '',
  };
  const sort = params.get('sort') || 'newest';

  // Fetch products whenever the URL changes
  useEffect(() => {
    let active = true;
    const p = new URLSearchParams(paramString);

    setLoading(true);
    setError('');
    productService
      .list({
        ...JSON.parse(fixedKey),
        page: p.get('page') || 1,
        limit: LIMIT,
        sort: p.get('sort') || 'newest',
        minPrice: p.get('minPrice') || undefined,
        maxPrice: p.get('maxPrice') || undefined,
        brand: p.get('brand') || undefined,
        minRating: p.get('minRating') || undefined,
        inStock: p.get('inStock') || undefined,
      })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [paramString, fixedKey]);

  // Brand list for the filter
  useEffect(() => {
    let active = true;
    const f = JSON.parse(fixedKey);
    productService
      .brands({ category: f.category, group: f.group })
      .then((res) => active && setBrands(res.brands))
      .catch(() => active && setBrands([]));
    return () => {
      active = false;
    };
  }, [fixedKey]);

  // Merge changes into the URL. Any change except page resets to page 1.
  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined || value === false) next.delete(key);
      else next.set(key, String(value));
    });
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams(params);
    FILTER_KEYS.forEach((k) => next.delete(k));
    setParams(next);
  };

  const changePage = (page) => {
    update({ page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasFilters = Object.values(values).some(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      {/* Filters: always visible on desktop, toggled on mobile */}
      <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}>
        <div className="lg:sticky lg:top-36">
          <ProductFilters values={values} brands={brands} onApply={update} onClear={clearFilters} />
        </div>
      </aside>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-600">
            {loading ? 'Loading...' : `${data.total} product${data.total === 1 ? '' : 's'} found`}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFiltersOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium lg:hidden"
            >
              <SlidersHorizontal size={16} /> Filters
            </button>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              aria-label="Sort products"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <EmptyState icon={PackageSearch} title="Could not load products" message={error} />
        ) : loading ? (
          <ProductGridSkeleton count={LIMIT} />
        ) : data.products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No products found"
            message={
              hasFilters
                ? 'Try removing some filters to see more products.'
                : 'Nothing matches this search yet. Try a different keyword.'
            }
          />
        ) : (
          <>
            <ProductGrid products={data.products} />
            <Pagination page={data.page} pages={data.pages} onChange={changePage} />
          </>
        )}
      </div>
    </div>
  );
}