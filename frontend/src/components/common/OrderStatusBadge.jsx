const STYLES = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Confirmed: 'bg-blue-50 text-blue-700 ring-blue-200',
  Processing: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Shipped: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
  Delivered: 'bg-green-50 text-green-700 ring-green-200',
  Cancelled: 'bg-red-50 text-red-700 ring-red-200',
};

export default function OrderStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
        STYLES[status] || 'bg-gray-50 text-gray-700 ring-gray-200'
      }`}
    >
      {status}
    </span>
  );
}