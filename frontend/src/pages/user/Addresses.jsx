import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import addressService from '../../services/addressService';
import Modal from '../../components/common/Modal';
import AddressForm from '../../components/common/AddressForm';
import AddressBlock from '../../components/common/AddressBlock';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import { Skeleton } from '../../components/common/Skeleton';

export default function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, address: null });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    document.title = 'My Addresses | ShopSphere';
    let active = true;
    addressService
      .list()
      .then((data) => active && setAddresses(data.addresses))
      .catch((err) => toast.error(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const closeModal = useCallback(() => setModal({ open: false, address: null }), []);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const data = modal.address
        ? await addressService.update(modal.address._id, payload)
        : await addressService.add(payload);
      setAddresses(data.addresses);
      closeModal();
      toast.success(modal.address ? 'Address updated' : 'Address added');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const run = async (id, action, successMessage) => {
    setBusyId(id);
    try {
      const data = await action();
      setAddresses(data.addresses);
      toast.success(successMessage);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (address) => {
    if (!window.confirm('Delete this address?')) return;
    run(address._id, () => addressService.remove(address._id), 'Address deleted');
  };

  const sorted = [...addresses].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <nav className="mb-3 text-xs text-gray-500">
        <Link to="/account" className="hover:text-brand-600">My Account</Link> /{' '}
        <span className="text-gray-800">Addresses</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">My Addresses</h1>
        {addresses.length > 0 && (
          <Button onClick={() => setModal({ open: true, address: null })}>
            <Plus size={16} /> Add new address
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : addresses.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={MapPin}
            title="No saved addresses"
            message="Add a delivery address to check out faster."
          />
          <div className="text-center">
            <Button onClick={() => setModal({ open: true, address: null })}>
              <Plus size={16} /> Add address
            </Button>
          </div>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {sorted.map((a) => (
            <li key={a._id} className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-gray-200">
              <AddressBlock address={a} />
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-3 text-xs font-semibold">
                <button
                  onClick={() => setModal({ open: true, address: a })}
                  className="flex items-center gap-1 text-brand-600 hover:underline"
                >
                  <Pencil size={13} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(a)}
                  disabled={busyId === a._id}
                  className="flex items-center gap-1 text-red-600 hover:underline disabled:opacity-50"
                >
                  <Trash2 size={13} /> Delete
                </button>
                {!a.isDefault && (
                  <button
                    onClick={() =>
                      run(a._id, () => addressService.setDefault(a._id), 'Default address updated')
                    }
                    disabled={busyId === a._id}
                    className="text-gray-600 hover:underline disabled:opacity-50"
                  >
                    Set as default
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={modal.open}
        onClose={closeModal}
        title={modal.address ? 'Edit address' : 'Add new address'}
      >
        <AddressForm
          initial={modal.address}
          onSubmit={handleSave}
          onCancel={closeModal}
          submitting={saving}
        />
      </Modal>
    </div>
  );
}