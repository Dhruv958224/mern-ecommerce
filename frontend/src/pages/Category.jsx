import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Layers } from 'lucide-react';
import categoryService from '../services/categoryService';
import ProductListing from '../components/product/ProductListing';
import EmptyState from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';

export default function Category() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    categoryService
      .get(slug)
      .then((data) => {
        if (!active) return;
        setCategory(data.category);
        document.title = `${data.category.name} | ShopSphere`;
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Layers}
          title="Category not found"
          message="This category does not exist or is no longer available."
          actionLabel="Browse all products"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-3 text-xs text-gray-500">
        <Link to="/" className="hover:text-brand-600">Home</Link> /{' '}
        <Link to="/shop" className="hover:text-brand-600">Shop</Link> /{' '}
        <span className="text-gray-800">{category?.name || slug}</span>
      </nav>

      {loading ? (
        <Skeleton className="mb-6 h-8 w-64" />
      ) : (
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight">{category.name}</h1>
          {category.description && <p className="mt-1 text-sm text-gray-500">{category.description}</p>}
        </div>
      )}

      <ProductListing fixed={{ category: slug }} />
    </div>
  );
}