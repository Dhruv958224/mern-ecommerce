import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, PackageX } from 'lucide-react';
import orderService from '../../services/orderService';
import EmptyState from '../../components/common/EmptyState';
import AddressBlock from '../../components/common/AddressBlock';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice } from '../../utils/format';

export default function OrderSuccess() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    document.title = 'Order placed | ShopSphere';
    let active = true;
    orderService
      .get(id)
      .then((data) => active && setOrder(data.order))
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <Skeleton className="mx-auto h-16 w-16 rounded-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={PackageX}
          title="Order not found"
          actionLabel="View my orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
          <CheckCircle2 size={36} />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Order placed successfully!</h1>
        <p className="mt-1 text-sm text-gray-600">
          Thank you for shopping with us. We will confirm your order shortly.
        </p>
      </div>

      <div className="mt-8 divide-y divide-gray-100 rounded-2xl bg-white ring-1 ring-gray-200">
        <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-gray-500">Order number</dt>
            <dd className="mt-0.5 font-bold">{order.orderNumber}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Items</dt>
            <dd className="mt-0.5 font-semibold">{itemCount}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Payment</dt>
            <dd className="mt-0.5 font-semibold">
              Cash on Delivery: pay {formatPrice(order.pricing.total)} when it arrives
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Expected delivery</dt>
            <dd className="mt-0.5 font-semibold">3 to 5 business days</dd>
          </div>
        </dl>

        <div className="p-5">
          <p className="mb-2 text-sm font-semibold">Delivering to</p>
          <AddressBlock address={order.shippingAddress} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to={`/orders/${order._id}`}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          View order details
        </Link>
        <Link
          to="/shop"
          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold hover:bg-gray-50"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}