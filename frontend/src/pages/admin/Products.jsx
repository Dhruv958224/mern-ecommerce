import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, imageUrl } from '../../utils/format';

const LIMIT = 10;
const select =
  'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500';

function StockBadge({ product }) {
  if (product.stock === 0) {
    return <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Out of stock</span>;
  }
  if (product.isLowStock) {
    return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">{product.stock} (low)</span>;
  }
  return <span className="text-sm text-gray-700">{product.stock}</span>;
}

export default function Products() {
  const [data, setData] = useState({ products: [], total: 0, pages: 1, page: 1 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    document.title = 'Manage Products | ShopSphere';
    adminService
      .categories()
      .then((res) => setCategories(res.categories))
      .catch(() => setCategories([]));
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
    let active = true;
    setLoading(true);
    setError('');
    adminService
      .products({
        q: q || undefined,
        category: category || undefined,
        status: status || undefined,
        stockStatus: stockStatus || undefined,
        page,
        limit: LIMIT,
      })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, category, status, stockStatus, page, reloadKey]);

  const setFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const toggleActive = async (product) => {
    setBusyId(product._id);
    try {
      const res = await adminService.updateProduct(product._id, { isActive: !product.isActive });
      setData((d) => ({ ...d, products: d.products.map((p) => (p._id === product._id ? res.product : p)) }));
      toast.success(res.product.isActive ? 'Product is now active' : 'Product hidden from the store');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?\n\nIts images and reviews will be removed too. Past orders keep their details.`)) return;
    setBusyId(product._id);
    try {
      await adminService.deleteProduct(product._id);
      toast.success('Product deleted');
      if (data.products.length === 1 && page > 1) setPage((p) => p - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = Boolean(q || category || status || stockStatus);

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={loading ? 'Loading...' : `${data.total} product${data.total === 1 ? '' : 's'}`}
        actions={
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <Plus size={16} /> Add product
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand or tag"
            className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <select value={category} onChange={setFilter(setCategory)} className={select} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select value={status} onChange={setFilter(setStatus)} className={select} aria-label="Status">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select value={stockStatus} onChange={setFilter(setStockStatus)} className={select} aria-label="Stock">
          <option value="">Any stock</option>
          <option value="in">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      {error ? (
        <EmptyState icon={Package} title="Could not load products" message={error} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : data.products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          message={hasFilters ? 'Try changing or clearing the filters.' : 'Add your first product to get started.'}
          actionLabel={hasFilters ? undefined : 'Add product'}
          actionTo="/admin/products/new"
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-gray-200">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold">Active</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.products.map((p) => (
                  <tr key={p._id} className={p.isActive ? '' : 'bg-gray-50/60'}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={imageUrl(p.images?.[0])} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-gray-100 object-cover" />
                        <div className="min-w-0">
                          <Link to={`/admin/products/${p._id}/edit`} className="line-clamp-1 font-medium hover:text-brand-600">
                            {p.name}
                          </Link>
                          <p className="text-xs text-gray-500">
                            {p.brand || 'No brand'}
                            {p.isFeatured && <span className="ml-2 font-semibold text-brand-600">Featured</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.category?.name || '-'}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{formatPrice(p.price)}</p>
                      {p.mrp > p.price && <p className="text-xs text-gray-400 line-through">{formatPrice(p.mrp)}</p>}
                    </td>
                    <td className="px-4 py-3"><StockBadge product={p} /></td>
                    <td className="px-4 py-3">
                      <button
                        role="switch"
                        aria-checked={p.isActive}
                        aria-label={p.isActive ? 'Hide product' : 'Show product'}
                        onClick={() => toggleActive(p)}
                        disabled={busyId === p._id}
                        className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${p.isActive ? 'bg-brand-600' : 'bg-gray-300'}`}
                      >
                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${p.isActive ? 'left-[22px]' : 'left-0.5'}`} />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/admin/products/${p._id}/edit`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                          aria-label="Edit"
                        >
                          <Pencil size={16} />
                        </Link>
                        <button
                          onClick={() => handleDelete(p)}
                          disabled={busyId === p._id}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                          aria-label="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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
    </div>
  );
}