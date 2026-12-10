import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, ShieldCheck, RefreshCcw, Headphones, ArrowRight } from 'lucide-react';
import categoryService from '../services/categoryService';
import ProductSection from '../components/product/ProductSection';
import { Skeleton } from '../components/common/Skeleton';
import { imageUrl } from '../utils/format';

const PERKS = [
  { icon: Truck, title: 'Free delivery', text: 'On orders above ₹999' },
  { icon: RefreshCcw, title: 'Easy returns', text: '7-day return policy' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'Your data stays safe' },
  { icon: Headphones, title: 'Friendly support', text: 'We are here to help' },
];

function CategoryTiles() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    categoryService
      .list()
      .then((data) => active && setCategories(data.categories))
      .catch(() => active && setCategories([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (!loading && categories.length === 0) return null;

  return (
    <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6">
      <h2 className="mb-5 text-xl font-bold tracking-tight sm:text-2xl">Shop by category</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
        {loading
          ? Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3] w-full" />)
          : categories.map((c) => (
              <Link
                key={c._id}
                to={`/category/${c.slug}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-gray-200"
              >
                <img
                  src={imageUrl(c.image)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-black/10 to-transparent p-3">
                  <p className="text-sm font-semibold text-white">{c.name}</p>
                  <p className="text-xs text-white/80">{c.productCount} products</p>
                </div>
              </Link>
            ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="pb-4">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-900 px-8 py-14 text-white sm:px-12 sm:py-20 lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-100">
              New season, new deals
            </p>
            <h1 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight sm:text-5xl">
              Fashion and electronics, all in one place
            </h1>
            <p className="mt-4 max-w-md text-sm text-brand-100 sm:text-base">
              Discover clothing, footwear, phones, laptops and audio at prices you will love.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50"
              >
                Shop now <ArrowRight size={16} />
              </Link>
              <Link
                to="/shop?sort=popularity"
                className="rounded-lg border border-white/40 px-5 py-3 text-sm font-semibold hover:bg-white/10"
              >
                Best sellers
              </Link>
            </div>
          </div>

          <div className="grid gap-4">
            <Link
              to="/shop?group=fashion"
              className="flex flex-col justify-end rounded-3xl bg-gradient-to-br from-rose-500 to-orange-400 p-6 text-white transition hover:shadow-lg"
            >
              <p className="text-xs font-semibold uppercase tracking-widest text-white/80">Fashion</p>
              <p className="mt-1 text-xl font-bold">Up to 50% off clothing and shoes</p>
            </Link>
            <Link
              to="/shop?group=electronics"
              className="flex flex-col justify-end rounded-3xl bg-gradient-to-br from-teal-600 to-cyan-500 p-6 text-white transition hover:shadow-lg"
            >
              <p className="text-xs font-semibold uppercase tracking-widest text-white/80">Electronics</p>
              <p className="mt-1 text-xl font-bold">Phones, laptops and audio deals</p>
            </Link>
          </div>
        </div>
      </section>

      {/* Perks */}
      <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-200 lg:grid-cols-4">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3 p-2">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Icon size={22} />
              </div>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-gray-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <CategoryTiles />

      <ProductSection
        title="Trending now"
        params={{ sort: 'popularity' }}
        viewAllTo="/shop?sort=popularity"
      />
      <ProductSection
        title="Featured picks"
        params={{ featured: 'true', sort: 'rating' }}
        viewAllTo="/shop?sort=rating"
      />
      <ProductSection title="New arrivals" params={{ sort: 'newest' }} viewAllTo="/shop" />
    </div>
  );
}