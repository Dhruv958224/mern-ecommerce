import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  Heart,
  ShoppingCart,
  User,
  Menu,
  X,
  LogOut,
  Package,
  LayoutDashboard,
} from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { APP_NAME, NAV_CATEGORIES } from '../../utils/constants';
import useCart from '../../hooks/useCart';
import useWishlist from '../../hooks/useWishlist';
import ThemeToggle from './ThemeToggle';

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
    const { summary } = useCart();
  const { products: wishlistProducts } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userMenuRef = useRef(null);

  // Close menus when the page changes
  useEffect(() => {
    setMobileOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  // Close the user dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  const searchForm = (
    <form onSubmit={handleSearch} className="relative w-full">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for products, brands and more"
        className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2.5 pl-4 pr-11 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gray-500 hover:text-brand-600"
      >
        <Search size={18} />
      </button>
    </form>
  );

  const iconLink =
    'relative flex h-10 w-10 items-center justify-center rounded-full text-gray-700 transition hover:bg-gray-100';

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100 lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold text-brand-600">
          <ShoppingBag size={26} />
          <span className="hidden sm:inline">{APP_NAME}</span>
        </Link>

        {/* Desktop search */}
        <div className="mx-4 hidden max-w-xl flex-1 lg:block">{searchForm}</div>

        {/* Right icons */}
                <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Link to="/wishlist" className={iconLink} aria-label="Wishlist">
            <Heart size={21} />
            <CountBadge count={wishlistProducts.length} />
          </Link>
          <Link to="/cart" className={iconLink} aria-label="Cart">
            <ShoppingCart size={21} />
            <CountBadge count={summary.itemCount} />
          </Link>

          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-gray-100"
                aria-label="Account menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[7rem] truncate text-sm font-medium md:inline">
                  {user.name.split(' ')[0]}
                </span>
              </button>

              {userOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-gray-200">
                  <div className="border-b border-gray-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-gray-500">{user.email}</p>
                  </div>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
                    >
                      <LayoutDashboard size={16} /> Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to="/account"
                    className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
                  >
                    <User size={16} /> My Account
                  </Link>
                  <Link
                    to="/orders"
                    className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50"
                  >
                    <Package size={16} /> My Orders
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="ml-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Login
            </Link>
          )}
        </div>
      </div>

      {/* Desktop category bar */}
      <nav className="hidden border-t border-gray-100 lg:block">
        <ul className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-2 text-sm">
          <li>
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                `font-semibold ${isActive ? 'text-brand-600' : 'text-gray-800 hover:text-brand-600'}`
              }
            >
              All Products
            </NavLink>
          </li>
          {NAV_CATEGORIES.map((c) => (
            <li key={c.slug}>
              <NavLink
                to={`/category/${c.slug}`}
                className={({ isActive }) =>
                  isActive ? 'text-brand-600' : 'text-gray-600 hover:text-brand-600'
                }
              >
                {c.name}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Mobile panel */}
      {mobileOpen && (
        <div className="border-t border-gray-100 bg-white px-4 pb-4 pt-3 lg:hidden">
          {searchForm}
          <ul className="mt-3 grid grid-cols-2 gap-1 text-sm">
            <li>
              <Link to="/shop" className="block rounded-lg px-3 py-2 font-semibold hover:bg-gray-50">
                All Products
              </Link>
            </li>
            {NAV_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  to={`/category/${c.slug}`}
                  className="block rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-50"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}