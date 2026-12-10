import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, X, PackageX } from 'lucide-react';
import toast from 'react-hot-toast';
import orderService from '../../services/orderService';
import Modal from '../../components/common/Modal';
import OrderStatusBadge from '../../components/common/OrderStatusBadge';
import AddressBlock from '../../components/common/AddressBlock';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, formatDateTime, imageUrl } from '../../utils/format';

const FLOW = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
const LABELS = {
  Pending: 'Order placed',
  Confirmed: 'Confirmed',
  Processing: 'Being prepared',
  Shipped: 'Shipped',
  Delivered: 'Delivered',
};

function Timeline({ order }) {
  const cancelled = order.status === 'Cancelled';

  const steps = cancelled
    ? order.statusHistory.map((h) => ({
        key: `${h.status}-${h.at}`,
        label: h.status === 'Cancelled' ? 'Cancelled' : LABELS[h.status] || h.status,
        at: h.at,
        note: h.status === 'Cancelled' ? order.cancelReason : '',
        state: h.status === 'Cancelled' ? 'cancelled' : 'done',
      }))
    : FLOW.map((s, i) => ({
        key: s,
        label: LABELS[s],
        at: order.statusHistory.find((h) => h.status === s)?.at,
        note: '',
        state: i <= FLOW.indexOf(order.status) ? 'done' : 'todo',
      }));

  return (
    <ol>
      {steps.map((s, i) => {
        const next = steps[i + 1];
        const lineDone = s.state === 'done' && next && next.state !== 'todo';
        return (
          <li key={s.key} className="relative flex gap-3 pb-6 last:pb-0">
            {next && (
              <span
                className={`absolute left-[13px] top-7 h-full w-0.5 ${lineDone ? 'bg-green-500' : 'bg-gray-200'}`}
              />
            )}
            <span
              className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                s.state === 'done'
                  ? 'bg-green-500 text-white'
                  : s.state === 'cancelled'
                    ? 'bg-red-500 text-white'
                    : 'bg-gray-200 text-gray-400'
              }`}
            >
              {s.state === 'done' && <Check size={15} />}
              {s.state === 'cancelled' && <X size={15} />}
            </span>
            <div className="pt-0.5 text-sm">
              <p className={`font-semibold ${s.state === 'todo' ? 'text-gray-400' : ''}`}>{s.label}</p>
              {s.at && <p className="text-xs text-gray-500">{formatDateTime(s.at)}</p>}
              {s.note && <p className="mt-0.5 text-xs text-gray-600">Reason: {s.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const closeCancel = useCallback(() => setCancelOpen(false), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    orderService
      .get(id)
      .then((data) => {
        if (!active) return;
        setOrder(data.order);
        document.title = `Order ${data.order.orderNumber} | ShopSphere`;
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const data = await orderService.cancel(order._id, { reason: reason.trim() });
      setOrder(data.order);
      setCancelOpen(false);
      setReason('');
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={PackageX}
          title="Order not found"
          message="This order does not exist or belongs to another account."
          actionLabel="View my orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  const { pricing, payment } = order;
  const paymentLabel = payment.method === 'COD' ? 'Cash on Delivery' : 'Online payment';
  const paymentState =
    payment.status === 'paid'
      ? 'Paid'
      : order.status === 'Cancelled'
        ? 'Not charged'
        : payment.method === 'COD'
          ? `Pay ${formatPrice(pricing.total)} on delivery`
          : payment.status;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav className="mb-3 text-xs text-gray-500">
        <Link to="/orders" className="hover:text-brand-600">My Orders</Link> /{' '}
        <span className="text-gray-800">{order.orderNumber}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Order {order.orderNumber}</h1>
          <p className="mt-1 text-sm text-gray-500">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-3">
          <OrderStatusBadge status={order.status} />
          {order.canCancel && (
            <Button variant="danger" onClick={() => setCancelOpen(true)} className="py-2">
              Cancel order
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="mb-4 font-semibold">Order tracking</h2>
            <Timeline order={order} />
          </section>

          <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="mb-4 font-semibold">Items ({order.items.length})</h2>
            <ul className="divide-y divide-gray-100">
              {order.items.map((item) => (
                <li key={item._id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <Link to={`/product/${item.slug}`} className="shrink-0">
                    <img
                      src={imageUrl(item.image)}
                      alt={item.name}
                      className="h-20 w-20 rounded-lg bg-gray-100 object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 text-sm">
                    <Link to={`/product/${item.slug}`} className="line-clamp-2 font-medium hover:text-brand-600">
                      {item.name}
                    </Link>
                    {(item.size || item.color) && (
                      <p className="text-xs text-gray-500">
                        {[item.size && `Size: ${item.size}`, item.color && `Colour: ${item.color}`]
                          .filter(Boolean)
                          .join('  |  ')}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      Qty {item.quantity} x {formatPrice(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="mb-3 font-semibold">Delivery address</h2>
            <AddressBlock address={order.shippingAddress} />
          </section>

          <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="mb-3 font-semibold">Payment</h2>
            <p className="text-sm font-medium">{paymentLabel}</p>
            <p className="text-sm capitalize text-gray-600">{paymentState}</p>
          </section>

          <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
            <h2 className="mb-3 font-semibold">Price details</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-600">Price</dt>
                <dd>{formatPrice(pricing.mrpTotal)}</dd>
              </div>
              {pricing.productSavings > 0 && (
                <div className="flex justify-between text-green-600">
                  <dt>Discount</dt>
                  <dd>- {formatPrice(pricing.productSavings)}</dd>
                </div>
              )}
              {pricing.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <dt>Coupon ({order.coupon?.code})</dt>
                  <dd>- {formatPrice(pricing.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-gray-600">Delivery</dt>
                <dd>{pricing.shipping === 0 ? 'Free' : formatPrice(pricing.shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-bold">
                <dt>Total</dt>
                <dd>{formatPrice(pricing.total)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-gray-500">Includes GST of {formatPrice(pricing.tax)}</p>
          </section>
        </div>
      </div>

      <Modal open={cancelOpen} onClose={closeCancel} title="Cancel this order?">
        <p className="text-sm text-gray-600">
          The items will go back in stock and the order cannot be restored. You can place a new order
          any time.
        </p>
        <label htmlFor="reason" className="mt-4 block text-sm font-medium text-gray-700">
          Reason (optional)
        </label>
        <textarea
          id="reason"
          rows={3}
          maxLength={200}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" onClick={closeCancel} disabled={cancelling}>
            Keep order
          </Button>
          <Button variant="danger" onClick={handleCancel} loading={cancelling}>
            Yes, cancel order
          </Button>
        </div>
      </Modal>
    </div>
  );
}