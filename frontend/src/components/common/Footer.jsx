import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { APP_NAME, NAV_CATEGORIES } from '../../utils/constants';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-brand-600">
            <ShoppingBag size={22} /> {APP_NAME}
          </Link>
          <p className="mt-3 text-sm text-gray-500">
            Fashion and electronics, all in one place. Quality products, fair prices, fast delivery.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-900">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            {NAV_CATEGORIES.slice(0, 5).map((c) => (
              <li key={c.slug}>
                <Link to={`/category/${c.slug}`} className="hover:text-brand-600">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-900">Electronics</h3>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            {NAV_CATEGORIES.slice(5).map((c) => (
              <li key={c.slug}>
                <Link to={`/category/${c.slug}`} className="hover:text-brand-600">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-900">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li>
              <Link to="/about" className="hover:text-brand-600">About Us</Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-brand-600">Contact Us</Link>
            </li>
            <li>
              <Link to="/account" className="hover:text-brand-600">My Account</Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-brand-600">Track Orders</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-100 py-5 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.
      </div>
    </footer>
  );
}