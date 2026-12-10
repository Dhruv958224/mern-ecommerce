import { Star } from 'lucide-react';

const Stars = ({ size }) => (
  <span className="flex w-max">
    {[0, 1, 2, 3, 4].map((i) => (
      <Star key={i} size={size} fill="currentColor" strokeWidth={0} />
    ))}
  </span>
);

// Read-only star display; supports decimals (e.g. 4.3)
export default function StarRating({ value = 0, size = 16, className = '' }) {
  const percent = (Math.max(0, Math.min(5, value)) / 5) * 100;

  return (
    <span
      className={`relative inline-flex ${className}`}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      <span className="text-gray-300">
        <Stars size={size} />
      </span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-amber-400" style={{ width: `${percent}%` }}>
        <Stars size={size} />
      </span>
    </span>
  );
}