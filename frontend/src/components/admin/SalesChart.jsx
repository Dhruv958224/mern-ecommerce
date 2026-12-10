import { formatPrice } from '../../utils/format';

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

// Rounds up to a "nice" axis maximum: 1, 2, 5 or 10 times a power of ten
const niceCeil = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
};

const dayLabel = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function SalesChart({ data }) {
  const W = 700;
  const H = 260;
  const L = 52;
  const R = 10;
  const T = 12;
  const B = 30;
  const innerW = W - L - R;
  const innerH = H - T - B;

  const top = niceCeil(Math.max(...data.map((d) => d.sales), 0));
  const slot = innerW / data.length;
  const barW = Math.max(Math.min(slot * 0.68, 28), 2);
  const every = Math.ceil(data.length / 8); // about 8 labels on the x axis

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sales per day">
      {[0, 1, 2, 3, 4].map((i) => {
        const value = (top * i) / 4;
        const y = T + innerH - (value / top) * innerH;
        return (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y} y2={y} className="stroke-gray-200" />
            <text x={L - 8} y={y + 4} textAnchor="end" className="fill-gray-500 text-[11px]">
              {i === 0 ? '0' : `₹${compact.format(value)}`}
            </text>
          </g>
        );
      })}

      {data.map((d, i) => {
        const h = d.sales > 0 ? Math.max((d.sales / top) * innerH, 2) : 0;
        const x = L + i * slot + (slot - barW) / 2;
        return (
          <g key={d.date}>
            <rect x={x} y={T + innerH - h} width={barW} height={h} rx="2" className="fill-brand-500 hover:fill-brand-700">
              <title>{`${dayLabel(d.date)}: ${formatPrice(d.sales)} (${d.orders} order${d.orders === 1 ? '' : 's'})`}</title>
            </rect>
            {i % every === 0 && (
              <text x={x + barW / 2} y={H - 10} textAnchor="middle" className="fill-gray-500 text-[11px]">
                {dayLabel(d.date)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}