import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import ProductListing from '../components/product/ProductListing';
import EmptyState from '../components/common/EmptyState';

export default function SearchResults() {
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim();

  useEffect(() => {
    document.title = q ? `"${q}" - Search | ShopSphere` : 'Search | ShopSphere';
  }, [q]);

  if (!q) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Search}
          title="What are you looking for?"
          message="Type a product, brand or category in the search bar above."
          actionLabel="Browse all products"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">
        Results for <span className="text-brand-600">&ldquo;{q}&rdquo;</span>
      </h1>
      <ProductListing fixed={{ q }} />
    </div>
  );
}