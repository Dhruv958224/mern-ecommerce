import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import orderService from '../../services/orderService';
import OrderStatusBadge from '../../components/common/OrderStatusBadge';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, formatDate, imageUrl } from '../../utils/format';

export default function Orders() {
  const [data, setData] = useState({ orders: [], page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'My Orders | ShopSphere';
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    orderService
      .my({ page, limit: 8 })
      .then((res) => active && setData(res))
      .catch((err) => toast.error(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page]);

  const changePage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (data.total === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Package}
          title="No orders yet"
          message="When you place an order, it will show up here."
          actionLabel="Start shopping"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">
        My Orders <span className="text-base font-medium text-gray-500">({data.total})</span>
      </h1>

      <ul className="space-y-4">
        {data.orders.map((order) => (
          <li key={order._id}>
            <Link
              to={`/orders/${order._id}`}
              className="block rounded-2xl bg-white p-5 ring-1 ring-gray-200 transition hover:shadow-md hover:ring-gray-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">{order.orderNumber}</p>
                  <p className="text-xs text-gray-500">Placed on {formatDate(order.createdAt)}</p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {order.items.slice(0, 4).map((item, i) => (
                    <img
                      key={`${item.product}-${i}`}
                      src={imageUrl(item.image)}
                      alt={item.name}
                      className="h-14 w-14 rounded-lg bg-gray-100 object-cover"
                    />
                  ))}
                  {order.items.length > 4 && (
                    <span className="text-xs font-semibold text-gray-500">+{order.items.length - 4} more</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-right">
                  <div>
                    <p className="text-xs text-gray-500">Total</p>
                    <p className="font-bold">{formatPrice(order.pricing.total)}</p>
                  </div>
                  <ChevronRight size={18} className="text-gray-400" />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Pagination page={data.page} pages={data.pages} onChange={changePage} />
    </div>
  );
}