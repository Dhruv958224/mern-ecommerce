import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users as UsersIcon, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/admin/PageHeader';
import Drawer from '../../components/admin/Drawer';
import OrderStatusBadge from '../../components/common/OrderStatusBadge';
import AddressBlock from '../../components/common/AddressBlock';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, formatDate, formatDateTime } from '../../utils/format';

const LIMIT = 15;
const control =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';
const card = 'rounded-2xl bg-white p-5 ring-1 ring-gray-200';

function UserDrawerContent({ userId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    adminService
      .user(userId)
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [userId]);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) {
    return (
      <>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </>
    );
  }

  const { user, stats, recentOrders } = data;

  return (
    <>
      <section className={card}>
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-bold">{user.name}</p>
            <p className="truncate text-sm text-gray-600">{user.email}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-gray-500">Phone</dt><dd className="font-medium">{user.phone || '-'}</dd></div>
          <div><dt className="text-gray-500">Role</dt><dd className="font-medium capitalize">{user.role}</dd></div>
          <div><dt className="text-gray-500">Status</dt><dd className="font-medium">{user.isActive ? 'Active' : 'Deactivated'}</dd></div>
          <div><dt className="text-gray-500">Joined</dt><dd className="font-medium">{formatDateTime(user.createdAt)}</dd></div>
        </dl>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className={card}>
          <p className="text-sm text-gray-500">Orders</p>
          <p className="text-2xl font-extrabold">{stats.orders}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-gray-500">Total spent</p>
          <p className="text-2xl font-extrabold">{formatPrice(stats.spent)}</p>
        </div>
      </section>
      <p className="-mt-2 text-xs text-gray-500">Cancelled orders are not counted.</p>

      <section className={card}>
        <h3 className="mb-3 text-sm font-semibold">Recent orders</h3>
        {recentOrders.length === 0 ? (
          <p className="text-sm text-gray-500">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentOrders.map((o) => (
              <li key={o._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <Link to={`/admin/orders?q=${o.orderNumber}`} className="font-medium hover:text-brand-600">
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs text-gray-500">{formatDate(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatPrice(o.pricing.total)}</span>
                  <OrderStatusBadge status={o.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <h3 className="mb-3 text-sm font-semibold">Saved addresses ({user.addresses.length})</h3>
        {user.addresses.length === 0 ? (
          <p className="text-sm text-gray-500">No saved addresses.</p>
        ) : (
          <ul className="space-y-4 divide-y divide-gray-100">
            {user.addresses.map((a) => (
              <li key={a._id} className="pt-4 first:pt-0">
                <AddressBlock address={a} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function Users() {
  const { user: me } = useAuth();

  const [data, setData] = useState({ users: [], total: 0, pages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const closeDrawer = useCallback(() => setSelectedId(null), []);

  useEffect(() => {
    document.title = 'Manage Users | ShopSphere';
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminService
      .users({ q: q || undefined, role: role || undefined, status: status || undefined, page, limit: LIMIT })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, role, status, page]);

  const setFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  // The update endpoints return the user without order stats, so merge into the existing row
  const mergeUser = (updated) =>
    setData((d) => ({ ...d, users: d.users.map((u) => (u._id === updated._id ? { ...u, ...updated } : u)) }));

  const toggleActive = async (u) => {
    const next = !u.isActive;
    if (!next && !window.confirm(`Deactivate ${u.name}?\n\nThey will be signed out and cannot log in until you reactivate the account.`)) return;
    setBusyId(u._id);
    try {
      const res = await adminService.setUserStatus(u._id, next);
      mergeUser(res.user);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const changeRole = async (u, nextRole) => {
    if (nextRole === u.role) return;
    const message =
      nextRole === 'admin'
        ? `Make ${u.name} an admin?\n\nThey will get full access to this admin panel.`
        : `Remove admin access from ${u.name}?`;
    if (!window.confirm(message)) return;
    setBusyId(u._id);
    try {
      const res = await adminService.setUserRole(u._id, nextRole);
      mergeUser(res.user);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = Boolean(q || role || status);

  return (
    <div>
      <PageHeader title="Users" subtitle={loading ? 'Loading...' : `${data.total} user${data.total === 1 ? '' : 's'}`} />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone"
            className={`${control} w-full pl-9`}
          />
        </div>
        <select value={role} onChange={setFilter(setRole)} className={control} aria-label="Role">
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
        <select value={status} onChange={setFilter(setStatus)} className={control} aria-label="Status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      {error ? (
        <EmptyState icon={UsersIcon} title="Could not load users" message={error} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : data.users.length === 0 ? (
        <EmptyState icon={UsersIcon} title="No users found" message={hasFilters ? 'Try changing or clearing the filters.' : 'No users yet.'} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-gray-200">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Orders</th>
                  <th className="px-4 py-3 font-semibold">Spent</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">Active</th>
                  <th className="px-4 py-3 text-right font-semibold">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.users.map((u) => {
                  const isMe = u._id === me._id;
                  return (
                    <tr key={u._id} className={u.isActive ? '' : 'bg-gray-50/60'}>
                      <td className="px-4 py-3">
                        <p className="font-medium">
                          {u.name}
                          {isMe && <span className="ml-2 text-xs font-semibold text-brand-600">(You)</span>}
                        </p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={(e) => changeRole(u, e.target.value)}
                          disabled={isMe || busyId === u._id}
                          aria-label={`Role for ${u.name}`}
                          className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm disabled:opacity-50"
                        >
                          <option value="customer">Customer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{u.orders}</td>
                      <td className="px-4 py-3 font-medium">{formatPrice(u.spent)}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <button
                          role="switch"
                          aria-checked={u.isActive}
                          aria-label={u.isActive ? 'Deactivate account' : 'Activate account'}
                          onClick={() => toggleActive(u)}
                          disabled={isMe || busyId === u._id}
                          className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${u.isActive ? 'bg-brand-600' : 'bg-gray-300'}`}
                        >
                          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${u.isActive ? 'left-[22px]' : 'left-0.5'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelectedId(u._id)}
                          aria-label="View user"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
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

      <Drawer open={Boolean(selectedId)} onClose={closeDrawer} title="User details">
        {selectedId && <UserDrawerContent userId={selectedId} />}
      </Drawer>
    </div>
  );
}