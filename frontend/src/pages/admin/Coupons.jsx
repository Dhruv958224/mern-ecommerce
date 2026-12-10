import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, formatDate } from '../../utils/format';

const STATUS_STYLES = {
  active: 'bg-green-50 text-green-700',
  inactive: 'bg-gray-100 text-gray-600',
  expired: 'bg-amber-50 text-amber-700',
  exhausted: 'bg-red-50 text-red-700',
};

// The expiry is the end of the chosen day in India time
const endOfDayIST = (date) => `${date}T23:59:59+05:30`;
const toDateInput = (d) =>
  d
    ? new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(d))
    : '';

const isWhole = (v) => v === '' || /^\d+$/.test(v);
const isMoney = (v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0);

function CouponForm({ coupon, onSubmit, onCancel, submitting }) {
  const isEdit = Boolean(coupon);

  const [form, setForm] = useState({
    code: coupon?.code ?? '',
    description: coupon?.description ?? '',
    discountType: coupon?.discountType ?? 'percent',
    discountValue: coupon ? String(coupon.discountValue) : '',
    maxDiscount: coupon?.maxDiscount ? String(coupon.maxDiscount) : '',
    minOrderAmount: coupon?.minOrderAmount ? String(coupon.minOrderAmount) : '',
    usageLimit: coupon?.usageLimit ? String(coupon.usageLimit) : '',
    expiresAt: toDateInput(coupon?.expiresAt),
    isActive: coupon?.isActive ?? true,
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: name === 'code' ? value.toUpperCase() : value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const percent = form.discountType === 'percent';

  const handleSubmit = (e) => {
    e.preventDefault();
    const value = Number(form.discountValue);

    const newErrors = {
      code: isEdit || /^[A-Z0-9_-]{3,30}$/.test(form.code) ? '' : 'Code must be 3 to 30 characters: letters, numbers, - or _',
      discountValue:
        !(value > 0) ? 'Discount must be greater than 0' : percent && value > 100 ? 'A percentage cannot exceed 100' : '',
      maxDiscount: percent && !isMoney(form.maxDiscount) ? 'Enter 0 or more' : '',
      minOrderAmount: isMoney(form.minOrderAmount) ? '' : 'Enter 0 or more',
      usageLimit: isWhole(form.usageLimit) ? '' : 'Enter a whole number, 0 or more',
      expiresAt:
        !isEdit && form.expiresAt && new Date(endOfDayIST(form.expiresAt)) <= new Date()
          ? 'Expiry date must be in the future'
          : '',
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    const payload = {
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: value,
      maxDiscount: percent ? Number(form.maxDiscount || 0) : 0,
      minOrderAmount: Number(form.minOrderAmount || 0),
      usageLimit: Number(form.usageLimit || 0),
      isActive: form.isActive,
    };
    if (!isEdit) payload.code = form.code;
    if (form.expiresAt) payload.expiresAt = endOfDayIST(form.expiresAt);
    else if (isEdit) payload.expiresAt = ''; // clears an existing expiry

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {isEdit ? (
        <div>
          <p className="mb-1.5 text-sm font-medium text-gray-700">Code</p>
          <p className="rounded-lg bg-gray-100 px-3.5 py-2.5 text-sm font-bold">{coupon.code}</p>
          <p className="mt-1 text-xs text-gray-500">A code cannot be changed. Create a new coupon if you need a different one.</p>
        </div>
      ) : (
        <FormInput label="Code" name="code" value={form.code} onChange={handleChange} error={errors.code} placeholder="e.g. SUMMER15" />
      )}

      <FormInput label="Description (optional)" name="description" value={form.description} onChange={handleChange} placeholder="Shown to customers when applied" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="discountType" className="mb-1.5 block text-sm font-medium text-gray-700">Discount type</label>
          <select
            id="discountType"
            name="discountType"
            value={form.discountType}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed amount (₹)</option>
          </select>
        </div>
        <FormInput
          label={percent ? 'Discount (%)' : 'Discount (₹)'}
          name="discountValue"
          type="number"
          value={form.discountValue}
          onChange={handleChange}
          error={errors.discountValue}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {percent && (
          <FormInput label="Maximum discount (₹)" name="maxDiscount" type="number" value={form.maxDiscount} onChange={handleChange} error={errors.maxDiscount} placeholder="No cap" />
        )}
        <FormInput label="Minimum order (₹)" name="minOrderAmount" type="number" value={form.minOrderAmount} onChange={handleChange} error={errors.minOrderAmount} placeholder="No minimum" />
        <FormInput label="Total uses allowed" name="usageLimit" type="number" value={form.usageLimit} onChange={handleChange} error={errors.usageLimit} placeholder="Unlimited" />
        <div>
          <label htmlFor="expiresAt" className="mb-1.5 block text-sm font-medium text-gray-700">Expires on (optional)</label>
          <input
            id="expiresAt"
            name="expiresAt"
            type="date"
            value={form.expiresAt}
            onChange={handleChange}
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
              errors.expiresAt
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : 'border-gray-300 focus:border-brand-500 focus:ring-brand-100'
            }`}
          />
          {errors.expiresAt && <p className="mt-1 text-xs text-red-600">{errors.expiresAt}</p>}
        </div>
      </div>
      <p className="text-xs text-gray-500">Each customer can use a coupon once. It expires at the end of the chosen day (India time).</p>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
          className="h-4 w-4 rounded border-gray-300 accent-brand-600"
        />
        Active
      </label>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button type="submit" loading={submitting}>{isEdit ? 'Save changes' : 'Create coupon'}</Button>
      </div>
    </form>
  );
}

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, coupon: null });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const closeModal = useCallback(() => setModal({ open: false, coupon: null }), []);

  const load = useCallback(async () => {
    try {
      const res = await adminService.coupons();
      setCoupons(res.coupons);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Manage Coupons | ShopSphere';
    load();
  }, [load]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal.coupon) await adminService.updateCoupon(modal.coupon._id, payload);
      else await adminService.createCoupon(payload);
      toast.success(modal.coupon ? 'Coupon updated' : 'Coupon created');
      closeModal();
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    setBusyId(c._id);
    try {
      await adminService.updateCoupon(c._id, { isActive: !c.isActive });
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete the coupon ${c.code}?`)) return;
    setBusyId(c._id);
    try {
      await adminService.deleteCoupon(c._id);
      toast.success('Coupon deleted');
      await load();
    } catch (err) {
      toast.error(err.message); // e.g. "This coupon has been used in orders. Deactivate it instead..."
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Coupons"
        subtitle="Discount codes customers can apply at checkout."
        actions={
          <Button onClick={() => setModal({ open: true, coupon: null })}>
            <Plus size={16} /> Add coupon
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <EmptyState icon={Tag} title="No coupons yet" message="Create a coupon to offer your customers a discount." />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-gray-200">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Coupon</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Min order</th>
                <th className="px-4 py-3 font-semibold">Used</th>
                <th className="px-4 py-3 font-semibold">Expires</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">On</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td className="px-4 py-3">
                    <p className="font-bold">{c.code}</p>
                    {c.description && <p className="line-clamp-1 text-xs text-gray-500">{c.description}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {c.discountType === 'percent' ? `${c.discountValue}% off` : `${formatPrice(c.discountValue)} off`}
                    {c.discountType === 'percent' && c.maxDiscount > 0 && (
                      <p className="text-xs text-gray-500">up to {formatPrice(c.maxDiscount)}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.minOrderAmount > 0 ? formatPrice(c.minOrderAmount) : '-'}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {c.usedCount}
                    {c.usageLimit > 0 ? ` / ${c.usageLimit}` : ''}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.expiresAt ? formatDate(c.expiresAt) : 'Never'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[c.status]}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      role="switch"
                      aria-checked={c.isActive}
                      aria-label={c.isActive ? 'Deactivate coupon' : 'Activate coupon'}
                      onClick={() => toggleActive(c)}
                      disabled={busyId === c._id}
                      className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${c.isActive ? 'bg-brand-600' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${c.isActive ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setModal({ open: true, coupon: c })}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                        aria-label="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        disabled={busyId === c._id}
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
      )}

      <Modal open={modal.open} onClose={closeModal} title={modal.coupon ? 'Edit coupon' : 'Add coupon'}>
        <CouponForm coupon={modal.coupon} onSubmit={handleSave} onCancel={closeModal} submitting={saving} />
      </Modal>
    </div>
  );
}