import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../common/Button';

const RATINGS = [4, 3, 2];

export default function ProductFilters({ values, brands, onApply, onClear }) {
  const [min, setMin] = useState(values.minPrice);
  const [max, setMax] = useState(values.maxPrice);

  // Keep the inputs in sync when the URL changes (e.g. "Clear all")
  useEffect(() => {
    setMin(values.minPrice);
    setMax(values.maxPrice);
  }, [values.minPrice, values.maxPrice]);

  const selectedBrands = values.brand ? values.brand.split(',') : [];
  const hasFilters = Boolean(
    values.minPrice || values.maxPrice || values.brand || values.minRating || values.inStock
  );

  const applyPrice = () => {
    const lo = min === '' ? null : Number(min);
    const hi = max === '' ? null : Number(max);
    if ((lo !== null && (Number.isNaN(lo) || lo < 0)) || (hi !== null && (Number.isNaN(hi) || hi < 0))) {
      return toast.error('Enter valid price values');
    }
    if (lo !== null && hi !== null && lo > hi) {
      return toast.error('Minimum price cannot be higher than maximum price');
    }
    onApply({ minPrice: min, maxPrice: max });
  };

  const toggleBrand = (brand) => {
    const next = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    onApply({ brand: next.join(',') });
  };

  const section = 'border-t border-gray-200 py-4 first:border-t-0 first:pt-0';
  const heading = 'mb-2.5 text-sm font-semibold text-gray-900';
  const inputCls =
    'w-full rounded-lg border border-gray-300 px-2.5 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Filters</h2>
        {hasFilters && (
          <button
            onClick={onClear}
            className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            <X size={14} /> Clear all
          </button>
        )}
      </div>

      <div className={section}>
        <h3 className={heading}>Price (₹)</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Min"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            className={inputCls}
            aria-label="Minimum price"
          />
          <span className="text-gray-400">-</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Max"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            className={inputCls}
            aria-label="Maximum price"
          />
        </div>
        <Button variant="outline" onClick={applyPrice} className="mt-2 w-full py-2">
          Apply
        </Button>
      </div>

      {brands.length > 0 && (
        <div className={section}>
          <h3 className={heading}>Brand</h3>
          <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
            {brands.map((b) => (
              <li key={b}>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(b)}
                    onChange={() => toggleBrand(b)}
                    className="h-4 w-4 rounded border-gray-300 accent-brand-600"
                  />
                  {b}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={section}>
        <h3 className={heading}>Customer rating</h3>
        <ul className="space-y-2">
          {RATINGS.map((r) => (
            <li key={r}>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="minRating"
                  checked={values.minRating === String(r)}
                  onChange={() => onApply({ minRating: r })}
                  className="h-4 w-4 accent-brand-600"
                />
                {r}★ &amp; above
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className={section}>
        <h3 className={heading}>Availability</h3>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={values.inStock === 'true'}
            onChange={(e) => onApply({ inStock: e.target.checked ? 'true' : '' })}
            className="h-4 w-4 rounded border-gray-300 accent-brand-600"
          />
          In stock only
        </label>
      </div>
    </div>
  );
}