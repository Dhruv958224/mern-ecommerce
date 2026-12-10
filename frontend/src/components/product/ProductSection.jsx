import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import productService from '../../services/productService';
import ProductGrid from './ProductGrid';
import { ProductGridSkeleton } from '../common/Skeleton';

export default function ProductSection({ title, params, viewAllTo, limit = 8 }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const key = JSON.stringify(params);

  useEffect(() => {
    let active = true;
    setLoading(true);
    productService
      .list({ ...JSON.parse(key), limit })
      .then((data) => active && setProducts(data.products))
      .catch(() => active && setProducts([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [key, limit]);

  // Hide the whole section if there is nothing to show
  if (!loading && products.length === 0) return null;

  return (
    <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"
          >
            View all <ArrowRight size={16} />
          </Link>
        )}
      </div>
      {loading ? <ProductGridSkeleton count={4} /> : <ProductGrid products={products} columns="md:grid-cols-3 lg:grid-cols-4" />}
    </section>
  );
}