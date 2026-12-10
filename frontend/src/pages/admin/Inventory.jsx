import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Boxes, Save, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, imageUrl } from '../../utils/format';

const LIMIT = 20;
const BATCH = 50; // the backend accepts up to 50 updates per request
const MAX_STOCK = 1000000;

const isValid = (v) => /^\d+$/.test(v) && Number(v) <= MAX_STOCK;

const control =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

function SummaryCard({ label, value, tone = 'text-gray-900', onClick, active }) {
  const body = (
    <>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>{value}</p>
    </>
  );
  const base = 'rounded-2xl bg-white p-4 text-left ring-1';
  if (!onClick) return <div className={`${base} ring-gray-200`}>{body}</div>;
  return (
    <button onClick={onClick} className={`${base} transition hover:shadow-md ${active ? 'ring-2 ring-brand-600' : 'ring-gray-200'}`}>
      {body}
    </button>
  );
}

export default function Inventory() {
  const [summary, setSummary] = useState(null);
  const [data, setData] = useState({ products: [], total: 0, pages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // { [productId]: "new stock as typed" }. Only products whose value differs from the saved one.
  const [edits, setEdits] = useState({});
  const [saving, setSaving] = useState(false);

  const editCount = Object.keys(edits).length;
  const hasInvalid = Object.values(edits).some((v) => !isValid(v));

  useEffect(() => {
    document.title = 'Manage Inventory | ShopSphere';
  }, []);

  // Warn before closing the tab with unsaved edits
  useEffect(() => {
    if (editCount === 0) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [editCount]);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    adminService
      .inventorySummary()
      .then((res) => active && setSummary(res.summary))
      .catch(() => active && setSummary(null));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminService
      .products({ q: q || undefined, stockStatus: stockStatus || undefined, page, limit: LIMIT })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, stockStatus, page, reloadKey]);

  const setEdit = (product, value) =>
    setEdits((prev) => {
      const next = { ...prev };
      if (value === String(product.stock)) delete next[product._id];
      else next[product._id] = value;
      return next;
    });

  const applyFilter = (value) => {
    setStockStatus((cur) => (cur === value ? '' : value));
    setPage(1);
  };

  const handleSave = async () => {
    if (hasInvalid) return toast.error('Fix the highlighted stock values first');

    const entries = Object.entries(edits);
    setSaving(true);
    let saved = 0;
    try {
      for (let i = 0; i < entries.length; i += BATCH) {
        const chunk = entries.slice(i, i + BATCH);
        await adminService.bulkStock(chunk.map(([productId, v]) => ({ productId, stock: Number(v) })));
        saved += chunk.length;
        // Drop the saved ones right away so a later failure doesn't re-send them
        setEdits((prev) => {
          const next = { ...prev };
          chunk.forEach(([id]) => delete next[id]);
          return next;
        });
      }
      toast.success(`Stock updated for ${saved} product${saved === 1 ? '' : 's'}`);
    } catch (err) {
      toast.error(saved ? `${saved} saved, then it failed: ${err.message}` : err.message);
    } finally {
      setSaving(false);
      setReloadKey((k) => k + 1);
    }
  };

  const hasFilters = Boolean(q || stockStatus);

  return (
    <div className={editCount > 0 ? 'pb-24' : ''}>
      <PageHeader title="Inventory" subtitle="Edit stock levels directly in the table, then save all changes at once." />

      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          <SummaryCard label="Active products" value={summary.activeProducts} />
          <SummaryCard label="Units in stock" value={summary.totalUnits.toLocaleString('en-IN')} />
          <SummaryCard label="Stock value" value={formatPrice(summary.stockValue)} />
          <SummaryCard
            label="Low stock"
            value={summary.lowStock}
            tone="text-amber-600"
            onClick={() => applyFilter('low')}
            active={stockStatus === 'low'}
          />
          <SummaryCard
            label="Out of stock"
            value={summary.outOfStock}
            tone="text-red-600"
            onClick={() => applyFilter('out')}
            active={stockStatus === 'out'}
          />
          <SummaryCard label="Inactive products" value={summary.inactiveProducts} />
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand or tag"
            className={`${control} w-full pl-9`}
          />
        </div>
        <select
          value={stockStatus}
          onChange={(e) => {
            setStockStatus(e.target.value);
            setPage(1);
          }}
          className={control}
          aria-label="Stock level"
        >
          <option value="">Any stock level</option>
          <option value="in">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      {error ? (
        <EmptyState icon={Boxes} title="Could not load products" message={error} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : data.products.length === 0 ? (
        <EmptyState icon={Boxes} title="No products found" message={hasFilters ? 'Try changing or clearing the filters.' : 'Add products to manage their stock.'} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-gray-200">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Alert at</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.products.map((p) => {
                  const edited = edits[p._id];
                  const value = edited ?? String(p.stock);
                  const invalid = edited !== undefined && !isValid(edited);
                  const effective = edited !== undefined && !invalid ? Number(edited) : p.stock;

                  let badge = ['In stock', 'bg-green-50 text-green-700'];
                  if (effective === 0) badge = ['Out of stock', 'bg-red-50 text-red-700'];
                  else if (effective <= p.lowStockThreshold) badge = ['Low stock', 'bg-amber-50 text-amber-700'];

                  return (
                    <tr key={p._id} className={edited !== undefined ? 'bg-brand-50/40' : p.isActive ? '' : 'bg-gray-50/60'}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img src={imageUrl(p.images?.[0])} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-gray-100 object-cover" />
                          <div className="min-w-0">
                            <Link to={`/admin/products/${p._id}/edit`} className="line-clamp-1 font-medium hover:text-brand-600">
                              {p.name}
                            </Link>
                            <p className="text-xs text-gray-500">
                              {p.category?.name || '-'}
                              {!p.isActive && <span className="ml-2 font-semibold text-gray-600">Inactive</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">{formatPrice(p.price)}</td>
                      <td className="px-4 py-3 text-gray-600">{p.lowStockThreshold}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge[1]}`}>{badge[0]}</span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          value={value}
                          onChange={(e) => setEdit(p, e.target.value.trim())}
                          inputMode="numeric"
                          aria-label={`Stock for ${p.name}`}
                          aria-invalid={invalid}
                          className={`w-24 rounded-lg border px-2.5 py-1.5 text-sm outline-none focus:ring-2 ${
                            invalid
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                              : 'border-gray-300 focus:border-brand-500 focus:ring-brand-100'
                          }`}
                        />
                        {invalid && <p className="mt-1 text-xs text-red-600">Whole number, 0 or more</p>}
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

      {editCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium">
              {editCount} unsaved change{editCount === 1 ? '' : 's'}
              {hasInvalid && <span className="ml-2 text-red-600">Some values are invalid</span>}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEdits({})} disabled={saving} className="py-2">
                <Undo2 size={16} /> Discard
              </Button>
              <Button onClick={handleSave} loading={saving} disabled={hasInvalid} className="py-2">
                <Save size={16} /> Save changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}