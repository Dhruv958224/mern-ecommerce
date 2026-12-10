import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Store, Truck, ShieldCheck, Heart } from 'lucide-react';

const VALUES = [
  { icon: Store, title: 'Wide selection', text: 'Clothing, footwear and electronics from trusted brands, all in one store.' },
  { icon: Truck, title: 'Reliable delivery', text: 'Orders are packed with care and shipped quickly to your door.' },
  { icon: ShieldCheck, title: 'Safe shopping', text: 'Secure accounts and verified payments keep your information protected.' },
  { icon: Heart, title: 'Customer first', text: 'Honest prices, easy returns and support that actually helps.' },
];

export default function About() {
  useEffect(() => {
    document.title = 'About Us | ShopSphere';
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">About ShopSphere</h1>
        <p className="mx-auto mt-4 max-w-2xl text-gray-600">
          ShopSphere started with a simple idea: shopping for what you wear and what you use every day
          should be easy, fair and enjoyable. From t-shirts and sneakers to smartphones and headphones,
          we bring everything together in one place.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2">
        {VALUES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Icon size={22} />
            </div>
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-gray-600">{text}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 px-8 py-10 text-center text-white">
        <h2 className="text-2xl font-bold">Ready to start shopping?</h2>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/shop" className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            Browse products
          </Link>
          <Link to="/contact" className="rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold hover:bg-white/10">
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}