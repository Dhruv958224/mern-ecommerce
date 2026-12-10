import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Package,
  ClipboardList,
  Wallet,
  TrendingUp,
  Receipt,
  AlertCircle,
} from 'lucide-react';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import StatCard from '../../components/admin/StatCard';
import SalesChart from '../../components/admin/SalesChart';
import OrderStatusBadge from '../../components/common/OrderStatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, formatDate, imageUrl } from '../../utils/format';

const RANGES = [7, 30, 90];

const STATUS_BAR = {
  Pending: 'bg-amber-400',
  Confirmed: 'bg-blue-500',
  Processing: 'bg-indigo-500',
  Shipped: 'bg-cyan-500',
  Delivered: 'bg-green-500',
  Cancelled: 'bg-red-400',
};

const card = 'rounded-2xl bg-white p-5 ring-1 ring-gray-200';

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.title = 'Admin Dashboard | ShopSphere';
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminService
      .dashboard(days)
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [days, retry]);

  if (!data && loading) {
    return (
      <div>
        <Skeleton className="mb-6 h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="mt-6 h-72 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState icon={AlertCircle} title="Could not load the dashboard" message={error} />
        <div className="mt-4 text-center">
          <Button onClick={() => setRetry((n) => n + 1)}>Try again</Button>
        </div>
      </div>
    );
  }

  const { stats, salesOverview, recentOrders, lowStockProducts, topProducts } = data;
  const maxStatus = Math.max(...Object.values(stats.ordersByStatus), 1);

  return (
    <div className={loading ? 'opacity-60 transition' : 'transition'}>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your store"
        actions={
          <div className="inline-flex rounded-lg bg-white p-1 ring-1 ring-gray-200">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setDays(r)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  days === r ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {r} days
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard icon={Users} label="Registered customers" value={stats.totalCustomers.toLocaleString('en-IN')} tone="brand" />
        <StatCard
          icon={Package}
          label="Products"
          value={stats.totalProducts.toLocaleString('en-IN')}
          hint={`${stats.activeProducts} active`}
          tone="cyan"
        />
        <StatCard icon={ClipboardList} label="Total orders" value={stats.totalOrders.toLocaleString('en-IN')} tone="amber" />
        <StatCard
          icon={Wallet}
          label="Revenue (collected)"
          value={formatPrice(stats.revenue)}
          hint="Paid orders only. COD counts once delivered."
          tone="green"
        />
        <StatCard
          icon={TrendingUp}
          label="Total sales"
          value={formatPrice(stats.sales)}
          hint="Value of all orders except cancelled"
          tone="brand"
        />
        <StatCard icon={Receipt} label="Average order value" value={formatPrice(stats.averageOrderValue)} tone="rose" />
      </div>

      <section className={`${card} mt-6`}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold">Sales overview</h2>
            <p className="text-xs text-gray-500">Last {days} days, cancelled orders excluded</p>
          </div>
          <p className="text-sm text-gray-600">
            <span className="font-bold text-gray-900">{formatPrice(stats.period.sales)}</span> from{' '}
            {stats.period.orders} order{stats.period.orders === 1 ? '' : 's'}
          </p>
        </div>
        <SalesChart data={salesOverview} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-4 font-semibold">Orders by status</h2>
          <ul className="space-y-3">
            {Object.entries(stats.ordersByStatus).map(([status, count]) => (
              <li key={status}>
                <Link to={`/admin/orders?status=${status}`} className="group block">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium group-hover:text-brand-600">{status}</span>
                    <span className="text-gray-600">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${STATUS_BAR[status]}`}
                      style={{ width: `${(count / maxStatus) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Inventory overview</h2>
            <Link to="/admin/inventory" className="text-sm font-semibold text-brand-600 hover:underline">
              Manage
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-green-50 p-3">
              <p className="text-2xl font-extrabold text-green-700">{stats.inventory.inStock}</p>
              <p className="text-xs font-medium text-green-700">In stock</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-2xl font-extrabold text-amber-700">{stats.inventory.lowStock}</p>
              <p className="text-xs font-medium text-amber-700">Low stock</p>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <p className="text-2xl font-extrabold text-red-700">{stats.inventory.outOfStock}</p>
              <p className="text-xs font-medium text-red-700">Out of stock</p>
            </div>
          </div>

          <h3 className="mb-2 mt-5 text-sm font-semibold">Low stock alerts</h3>
          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-gray-500">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {lowStockProducts.map((p) => (
                <li key={p._id} className="flex items-center gap-3 py-2">
                  <img src={imageUrl(p.images?.[0])} alt="" className="h-10 w-10 rounded-md bg-gray-100 object-cover" />
                  <Link
                    to={`/admin/products/${p._id}/edit`}
                    className="min-w-0 flex-1 truncate text-sm font-medium hover:text-brand-600"
                  >
                    {p.name}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      p.stock === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className={card}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-gray-500">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="text-xs uppercase text-gray-500">
                  <tr>
                    <th className="pb-2 font-semibold">Order</th>
                    <th className="pb-2 font-semibold">Customer</th>
                    <th className="pb-2 font-semibold">Total</th>
                    <th className="pb-2 font-semibold">Status</th>
                    <th className="pb-2 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td className="py-2.5 font-medium">
                        <Link to={`/admin/orders?q=${o.orderNumber}`} className="hover:text-brand-600">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="py-2.5 text-gray-600">{o.user?.name || 'Deleted user'}</td>
                      <td className="py-2.5 font-semibold">{formatPrice(o.pricing.total)}</td>
                      <td className="py-2.5">
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td className="py-2.5 text-gray-500">{formatDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-4 font-semibold">Top sellers</h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-gray-500">No sales yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {topProducts.map((p, i) => (
                <li key={p._id} className="flex items-center gap-3 py-2.5">
                  <span className="w-4 text-sm font-bold text-gray-400">{i + 1}</span>
                  <img src={imageUrl(p.images?.[0])} alt="" className="h-10 w-10 rounded-md bg-gray-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-gray-500">{formatPrice(p.price)}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-gray-600">{p.sold} sold</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}