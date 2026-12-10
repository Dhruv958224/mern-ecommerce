import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductListing from '../components/product/ProductListing';

const TITLES = {
  fashion: 'Fashion',
  electronics: 'Electronics',
};

export default function Shop() {
  const [params] = useSearchParams();
  const group = params.get('group');
  const validGroup = TITLES[group] ? group : '';
  const title = validGroup ? TITLES[validGroup] : 'All Products';

  useEffect(() => {
    document.title = `${title} | ShopSphere`;
  }, [title]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">{title}</h1>
      <ProductListing fixed={validGroup ? { group: validGroup } : {}} />
    </div>
  );
}