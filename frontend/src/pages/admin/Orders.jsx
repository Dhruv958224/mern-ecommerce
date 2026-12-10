import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ClipboardList, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import Drawer from '../../components/admin/Drawer';
import OrderStatusBadge from '../../components/common/OrderStatusBadge';
import AddressBlock from '../../components/common/AddressBlock';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { ORDER_STATUSES, ORDER_TRANSITIONS } from '../../utils/constants';
import { formatPrice, formatDate, formatDateTime, imageUrl } from '../../utils/format';

const LIMIT = 15;
const TABS = ['all', ...ORDER_STATUSES];
const PAY_STYLES = {
  pending: 'bg-amber-50 text-amber-700',
  paid: 'bg-green-50 text-green-700',
  failed: 'bg-red-50 text-red-700',
  refunded: 'bg-gray-100 text-gray-700',
};
const control =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';
const card = 'rounded-2xl bg-white p-5 ring-1 ring-gray-200';

function PayBadge({ status }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${PAY_STYLES[status] || 'bg-gray-100'}`}>
      {status}
    </span>
  );
}

function OrderDrawerContent({ orderId, onChanged }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setOrder(null);
    setNote('');
    adminService
      .order(orderId)
      .then((res) => active && setOrder(res.order))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [orderId]);

  const changeStatus = async (next) => {
    if (
      next === 'Cancelled' &&
      !window.confirm('Cancel this order?\n\nThe items go back in stock and this cannot be undone.')
    ) {
      return;
    }
    setUpdating(true);
    try {
      const res = await adminService.updateOrderStatus(order._id, {
        status: next,
        note: note.trim() || undefined,
      });
      // The status endpoint does not return the customer, so keep the one we already have
      setOrder((o) => ({ ...res.order, user: o.user }));
      setNote('');
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </>
    );
  }
  if (error || !order) return <p className="text-sm text-red-600">{error || 'Order not found'}</p>;

  const next = ORDER_TRANSITIONS[order.status] || [];
  const { pricing, payment } = order;

  return (
    <>
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-bold">{order.orderNumber}</p>
            <p className="text-xs text-gray-500">Placed {formatDateTime(order.createdAt)}</p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="mt-4 border-t border-gray-100 pt-4">
          <p className="mb-2 text-sm font-semibold">Update status</p>
          {next.length === 0 ? (
            <p className="text-sm text-gray-500">This order is {order.status.toLowerCase()}. No further changes are possible.</p>
          ) : (
            <>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                placeholder="Optional note (shown in the order history)"
                className={`${control} w-full`}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {next.map((s) => (
                  <Button
                    key={s}
                    variant={s === 'Cancelled' ? 'danger' : 'primary'}
                    onClick={() => changeStatus(s)}
                    disabled={updating}
                    className="py-2"
                  >
                    {s === 'Cancelled' ? 'Cancel order' : `Mark as ${s}`}
                  </Button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <section className={card}>
        <h3 className="mb-2 text-sm font-semibold">Customer</h3>
        <p className="text-sm font-medium">{order.user?.name || 'Deleted user'}</p>
        <p className="text-sm text-gray-600">{order.user?.email}</p>
        {order.user?.phone && <p className="text-sm text-gray-600">{order.user.phone}</p>}
      </section>

      <section className={card}>
        <h3 className="mb-2 text-sm font-semibold">Delivery address</h3>
        <AddressBlock address={order.shippingAddress} />
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-semibold">Items ({order.items.length})</h3>
        <ul className="divide-y divide-gray-100">
          {order.items.map((item) => (
            <li key={item._id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <img src={imageUrl(item.image)} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-gray-100 object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="line-clamp-2 font-medium">{item.name}</p>
                {(item.size || item.color) && (
                  <p className="text-xs text-gray-500">
                    {[item.size && `Size: ${item.size}`, item.color && `Colour: ${item.color}`].filter(Boolean).join('  |  ')}
                  </p>
                )}
                <p className="text-xs text-gray-500">Qty {item.quantity} x {formatPrice(item.price)}</p>
              </div>
              <p className="text-sm font-semibold">{formatPrice(item.price * item.quantity)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-semibold">Payment and totals</h3>
        <div className="mb-3 flex items-center gap-2 text-sm">
          <span className="font-medium">{payment.method === 'COD' ? 'Cash on Delivery' : 'Online payment'}</span>
          <PayBadge status={payment.status} />
        </div>
        {payment.paidAt && <p className="mb-3 text-xs text-gray-500">Paid {formatDateTime(payment.paidAt)}</p>}
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-gray-600">Subtotal</dt><dd>{formatPrice(pricing.subtotal)}</dd></div>
          {pricing.discount > 0 && (
            <div className="flex justify-between text-green-600"><dt>Coupon ({order.coupon?.code})</dt><dd>- {formatPrice(pricing.discount)}</dd></div>
          )}
          <div className="flex justify-between"><dt className="text-gray-600">Delivery</dt><dd>{pricing.shipping === 0 ? 'Free' : formatPrice(pricing.shipping)}</dd></div>
          <div className="flex justify-between border-t border-gray-100 pt-2 font-bold"><dt>Total</dt><dd>{formatPrice(pricing.total)}</dd></div>
          <div className="flex justify-between text-xs text-gray-500"><dt>GST included</dt><dd>{formatPrice(pricing.tax)}</dd></div>
        </dl>
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-semibold">History</h3>
        <ol className="space-y-3 text-sm">
          {[...order.statusHistory].reverse().map((h, i) => (
            <li key={`${h.status}-${h.at}-${i}`}>
              <p className="font-medium">{h.status}</p>
              <p className="text-xs text-gray-500">{formatDateTime(h.at)}</p>
              {h.note && <p className="text-xs text-gray-600">{h.note}</p>}
            </li>
          ))}
        </ol>
        {order.cancelReason && <p className="mt-3 text-xs text-gray-600">Cancel reason: {order.cancelReason}</p>}
      </section>
    </>
  );
}

export default function Orders() {
  const [params] = useSearchParams();
  const startStatus = ORDER_STATUSES.includes(params.get('status')) ? params.get('status') : 'all';

  const [status, setStatus] = useState(startStatus);
  const [search, setSearch] = useState(params.get('q') || '');
  const [q, setQ] = useState(params.get('q') || '');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState({ orders: [], total: 0, pages: 1, page: 1, counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const closeDrawer = useCallback(() => setSelectedId(null), []);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const dateError = from && to && from > to ? 'The start date is after the end date' : '';

  useEffect(() => {
    document.title = 'Manage Orders | ShopSphere';
  }, []);

  // Wait until typing pauses before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (dateError) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    adminService
      .orders({
        status: status === 'all' ? undefined : status,
        paymentStatus: paymentStatus || undefined,
        paymentMethod: paymentMethod || undefined,
        q: q || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: LIMIT,
      })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [status, paymentStatus, paymentMethod, q, from, to, page, reloadKey, dateError]);

  const setFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const hasFilters = Boolean(q || paymentStatus || paymentMethod || from || to);
  const clearFilters = () => {
    setSearch('');
    setQ('');
    setPaymentStatus('');
    setPaymentMethod('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle={loading ? 'Loading...' : `${data.total} order${data.total === 1 ? '' : 's'} found`} />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 ring-1 ring-gray-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => {
              setStatus(t);
              setPage(1);
            }}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${
              status === t ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {t === 'all' ? 'All' : t}{' '}
            <span className={status === t ? 'text-brand-100' : 'text-gray-400'}>{data.counts[t] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order number, customer name, email or phone"
            className={`${control} w-full pl-9`}
          />
        </div>
        <select value={paymentMethod} onChange={setFilter(setPaymentMethod)} className={control} aria-label="Payment method">
          <option value="">Any method</option>
          <option value="COD">Cash on Delivery</option>
          <option value="ONLINE">Online</option>
        </select>
        <select value={paymentStatus} onChange={setFilter(setPaymentStatus)} className={control} aria-label="Payment status">
          <option value="">Any payment status</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <label className="text-xs text-gray-500">
          From
          <input type="date" value={from} onChange={setFilter(setFrom)} className={`${control} mt-1 block`} />
        </label>
        <label className="text-xs text-gray-500">
          To
          <input type="date" value={to} onChange={setFilter(setTo)} className={`${control} mt-1 block`} />
        </label>
        {hasFilters && (
          <button onClick={clearFilters} className="pb-2 text-sm font-semibold text-brand-600 hover:underline">
            Clear filters
          </button>
        )}
      </div>
      {dateError && <p className="mb-3 text-sm text-red-600">{dateError}</p>}

      {error ? (
        <EmptyState icon={ClipboardList} title="Could not load orders" message={error} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : data.orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders found"
          message={status !== 'all' || hasFilters ? 'Try another status tab or clear the filters.' : 'Orders will appear here once customers start buying.'}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-gray-200">
            <table className="w-full min-w-[50rem] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.orders.map((o) => (
                  <tr key={o._id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <button onClick={() => setSelectedId(o._id)} className="font-semibold hover:text-brand-600">
                        {o.orderNumber}
                      </button>
                      <p className="text-xs text-gray-500">{o.items.reduce((n, i) => n + i.quantity, 0)} item(s)</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.user?.name || 'Deleted user'}</p>
                      <p className="text-xs text-gray-500">{o.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold">{formatPrice(o.pricing.total)}</td>
                    <td className="px-4 py-3">
                      <p className="mb-1 text-xs text-gray-500">{o.payment.method}</p>
                      <PayBadge status={o.payment.status} />
                    </td>
                    <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedId(o._id)}
                        aria-label="View order"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={data.page}
            pages={data.pages}
            onChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}

      <Drawer open={Boolean(selectedId)} onClose={closeDrawer} title="Order details">
        {selectedId && <OrderDrawerContent orderId={selectedId} onChanged={reload} />}
      </Drawer>
    </div>
  );
}