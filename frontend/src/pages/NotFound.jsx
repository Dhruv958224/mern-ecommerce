import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-7xl font-extrabold text-brand-600">404</h1>
      <p className="text-lg font-medium text-gray-800">Page not found</p>
      <p className="text-sm text-gray-500">The page you are looking for does not exist or has moved.</p>
      <Link
        to="/"
        className="mt-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Back to home
      </Link>
    </div>
  );
}