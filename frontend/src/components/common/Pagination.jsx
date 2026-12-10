import { ChevronLeft, ChevronRight } from 'lucide-react';

const getPages = (page, pages) => {
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const list = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const result = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) result.push('...');
    result.push(p);
  });
  return result;
};

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  const btn =
    'flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition';

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className={`${btn} border-gray-300 bg-white hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40`}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      {getPages(page, pages).map((p, i) =>
        p === '...' ? (
          <span key={`gap-${i}`} className="px-1 text-gray-400">
            ...
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`${btn} ${
              p === page
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-gray-300 bg-white hover:bg-gray-50'
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className={`${btn} border-gray-300 bg-white hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40`}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}