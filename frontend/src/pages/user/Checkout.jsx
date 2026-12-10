import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Tag, X, Banknote, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import addressService from '../../services/addressService';
import orderService from '../../services/orderService';
import useCart from '../../hooks/useCart';
import Modal from '../../components/common/Modal';
import AddressForm from '../../components/common/AddressForm';
import AddressBlock from '../../components/common/AddressBlock';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';
import { formatPrice, imageUrl } from '../../utils/format';

function Section({ number, title, children, action }) {
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {number}
          </span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const { refreshCart } = useCart();

  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState('');
  const [summary, setSummary] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const closeModal = useCallback(() => setModalOpen(false), []);

  const loadSummary = useCallback(async (code) => {
    const data = await orderService.preview(code ? { couponCode: code } : {});
    setSummary(data);
    return data;
  }, []);

  useEffect(() => {
    document.title = 'Checkout | ShopSphere';
    let active = true;

    Promise.all([addressService.list(), orderService.preview({})])
      .then(([addrRes, sum]) => {
        if (!active) return;
        setAddresses(addrRes.addresses);
        const preferred = addrRes.addresses.find((a) => a.isDefault) || addrRes.addresses[0];
        setAddressId(preferred?._id || '');
        setSummary(sum);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, []);

  const handleAddAddress = async (payload) => {
    setSavingAddress(true);
    try {
      const data = await addressService.add(payload);
      setAddresses(data.addresses);
      setAddressId(data.address._id);
      setModalOpen(false);
      toast.success('Address added');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAddress(false);
    }
  };

  const applyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return toast.error('Enter a coupon code');

    setApplying(true);
    try {
      const data = await loadSummary(code);
      setAppliedCode(data.coupon.code);
      setCouponInput('');
      toast.success(`Coupon applied. You save ${formatPrice(data.coupon.discount)}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setApplying(false);
    }
  };

  const removeCoupon = async () => {
    try {
      await loadSummary('');
      setAppliedCode('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Reload the summary after a failed order so the person sees the latest prices and stock
  const resync = async () => {
    try {
      await loadSummary(appliedCode);
    } catch {
      try {
        await loadSummary('');
        setAppliedCode('');
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handlePlaceOrder = async () => {
    if (!addressId) return toast.error('Please select a delivery address');

    setPlacing(true);
    try {
      const data = await orderService.place({
        addressId,
        paymentMethod: 'COD',
        couponCode: appliedCode || undefined,
        expectedTotal: summary.pricing.total,
      });
      await refreshCart();
      navigate(`/order-success/${data.order._id}`, { replace: true });
    } catch (err) {
      toast.error(err.message);
      await resync();
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={ShoppingCart}
          title="We can't check out yet"
          message={error || 'Something went wrong.'}
          actionLabel="Back to cart"
          actionTo="/cart"
        />
      </div>
    );
  }

  const { pricing, items, coupon } = summary;
  const totalSavings = pricing.productSavings + pricing.discount;
  const toFreeShipping = pricing.freeShippingThreshold - pricing.subtotal;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Checkout</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <Section
            number={1}
            title="Delivery address"
            action={
              addresses.length > 0 && (
                <button
                  onClick={() => setModalOpen(true)}
                  className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"
                >
                  <Plus size={15} /> Add new
                </button>
              )
            }
          >
            {addresses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
                <p className="text-sm text-gray-600">You have no saved address yet.</p>
                <Button onClick={() => setModalOpen(true)} className="mt-3">
                  <Plus size={16} /> Add delivery address
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {addresses.map((a) => (
                  <li key={a._id}>
                    <label
                      className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                        addressId === a._id
                          ? 'border-brand-600 bg-brand-50/40 ring-1 ring-brand-600'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={addressId === a._id}
                        onChange={() => setAddressId(a._id)}
                        className="mt-1 h-4 w-4 accent-brand-600"
                      />
                      <AddressBlock address={a} />
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section number={2} title="Payment method">
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-brand-600 bg-brand-50/40 p-4 ring-1 ring-brand-600">
                <input type="radio" checked readOnly className="h-4 w-4 accent-brand-600" />
                <Banknote size={22} className="text-brand-600" />
                <div className="text-sm">
                  <p className="font-semibold">Cash on Delivery</p>
                  <p className="text-gray-600">Pay in cash when your order arrives</p>
                </div>
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 opacity-60">
                <input type="radio" disabled className="h-4 w-4" />
                <div className="text-sm">
                  <p className="font-semibold">Online payment (UPI, cards, netbanking)</p>
                  <p className="text-gray-600">Coming soon</p>
                </div>
              </div>
            </div>
          </Section>

          <Section
            number={3}
            title={`Review items (${items.length})`}
            action={
              <Link to="/cart" className="text-sm font-semibold text-brand-600 hover:underline">
                Edit cart
              </Link>
            }
          >
            <ul className="divide-y divide-gray-100">
              {items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <img
                    src={imageUrl(item.image)}
                    alt={item.name}
                    className="h-16 w-16 shrink-0 rounded-lg bg-gray-100 object-cover"
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="line-clamp-2 font-medium">{item.name}</p>
                    {(item.size || item.color) && (
                      <p className="text-xs text-gray-500">
                        {[item.size && `Size: ${item.size}`, item.color && `Colour: ${item.color}`]
                          .filter(Boolean)
                          .join('  |  ')}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      Qty {item.quantity} x {formatPrice(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <aside className="h-fit rounded-2xl bg-white p-5 ring-1 ring-gray-200 lg:sticky lg:top-36">
          <h2 className="font-semibold">Order summary</h2>

          {/* Coupon */}
          <div className="mt-4">
            {coupon ? (
              <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2 text-green-700">
                  <Tag size={16} />
                  <div>
                    <p className="font-semibold">{coupon.code} applied</p>
                    {coupon.description && <p className="text-xs">{coupon.description}</p>}
                  </div>
                </div>
                <button onClick={removeCoupon} aria-label="Remove coupon" className="text-green-700 hover:text-green-900">
                  <X size={16} />
                </button>
              </div>
            ) : (
              <form onSubmit={applyCoupon} className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  maxLength={30}
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  aria-label="Coupon code"
                />
                <Button type="submit" variant="outline" loading={applying} className="py-2">
                  Apply
                </Button>
              </form>
            )}
          </div>

          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Price ({items.reduce((n, i) => n + i.quantity, 0)} items)</dt>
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
                <dt>Coupon ({coupon?.code})</dt>
                <dd>- {formatPrice(pricing.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-gray-600">Delivery</dt>
              <dd className={pricing.shipping === 0 ? 'font-medium text-green-600' : ''}>
                {pricing.shipping === 0 ? 'Free' : formatPrice(pricing.shipping)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-bold">
              <dt>Total amount</dt>
              <dd>{formatPrice(pricing.total)}</dd>
            </div>
          </dl>

          <p className="mt-2 text-xs text-gray-500">Includes GST of {formatPrice(pricing.tax)}</p>

          {pricing.shipping > 0 && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              Add {formatPrice(toFreeShipping)} more to get free delivery.
            </p>
          )}
          {totalSavings > 0 && (
            <p className="mt-3 text-sm font-semibold text-green-600">
              You will save {formatPrice(totalSavings)} on this order
            </p>
          )}

          <Button
            onClick={handlePlaceOrder}
            loading={placing}
            disabled={!addressId}
            className="mt-5 w-full py-3"
          >
            Place Order
          </Button>
          {!addressId && (
            <p className="mt-2 text-center text-xs text-gray-500">Add a delivery address to continue.</p>
          )}
          <p className="mt-3 text-center text-xs text-gray-500">
            You will pay {formatPrice(pricing.total)} in cash on delivery.
          </p>
        </aside>
      </div>

      <Modal open={modalOpen} onClose={closeModal} title="Add delivery address">
        <AddressForm
          onSubmit={handleAddAddress}
          onCancel={closeModal}
          submitting={savingAddress}
          submitLabel="Save and deliver here"
        />
      </Modal>
    </div>
  );
}