import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Layers, ImagePlus } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';
import { imageUrl } from '../../utils/format';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

function CategoryForm({ category, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState({
    name: category?.name ?? '',
    description: category?.description ?? '',
    group: category?.group ?? 'fashion',
    sortOrder: String(category?.sortOrder ?? 0),
    isActive: category?.isActive ?? true,
  });
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleFile = (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    if (!ALLOWED.includes(chosen.type)) return toast.error('Only JPG, PNG and WEBP images are allowed');
    if (chosen.size > 5 * 1024 * 1024) return toast.error('The image must be 5MB or smaller');
    setFile(chosen);
    setRemoveImage(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {
      name: !form.name.trim()
        ? 'Category name is required'
        : form.name.trim().length > 60
          ? 'Name cannot exceed 60 characters'
          : '',
      sortOrder: /^\d{1,3}$/.test(form.sortOrder) ? '' : 'Enter a number from 0 to 999',
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('description', form.description.trim());
    fd.append('group', form.group);
    fd.append('sortOrder', form.sortOrder);
    fd.append('isActive', String(form.isActive));
    if (file) fd.append('image', file);
    else if (removeImage) fd.append('removeImage', 'true');
    onSubmit(fd);
  };

  const currentImage = preview || (!removeImage && category?.image ? imageUrl(category.image) : '');

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormInput label="Name" name="name" value={form.name} onChange={handleChange} error={errors.name} />

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-gray-700">
          Description (optional)
        </label>
        <textarea
          id="description"
          name="description"
          rows={2}
          maxLength={300}
          value={form.description}
          onChange={handleChange}
          className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="group" className="mb-1.5 block text-sm font-medium text-gray-700">Group</label>
          <select
            id="group"
            name="group"
            value={form.group}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="fashion">Fashion</option>
            <option value="electronics">Electronics</option>
          </select>
        </div>
        <FormInput label="Sort order" name="sortOrder" type="number" value={form.sortOrder} onChange={handleChange} error={errors.sortOrder} />
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-gray-700">Image (optional)</p>
        <div className="flex items-center gap-3">
          <div className="flex h-20 w-28 items-center justify-center overflow-hidden rounded-lg bg-gray-100 ring-1 ring-gray-200">
            {currentImage ? (
              <img src={currentImage} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus size={22} className="text-gray-400" />
            )}
          </div>
          <div className="flex flex-col items-start gap-1.5 text-sm font-semibold">
            <button type="button" onClick={() => inputRef.current?.click()} className="text-brand-600 hover:underline">
              {currentImage ? 'Change image' : 'Upload image'}
            </button>
            {currentImage && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setRemoveImage(true);
                }}
                className="text-red-600 hover:underline"
              >
                Remove image
              </button>
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} className="hidden" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
          className="h-4 w-4 rounded border-gray-300 accent-brand-600"
        />
        Active (visible in the store)
      </label>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button type="submit" loading={submitting}>{category ? 'Save changes' : 'Create category'}</Button>
      </div>
    </form>
  );
}

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, category: null });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const closeModal = useCallback(() => setModal({ open: false, category: null }), []);

  const load = useCallback(async () => {
    try {
      const res = await adminService.categories();
      setCategories(res.categories);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Manage Categories | ShopSphere';
    load();
  }, [load]);

  const handleSave = async (formData) => {
    setSaving(true);
    try {
      if (modal.category) await adminService.updateCategory(modal.category._id, formData);
      else await adminService.createCategory(formData);
      toast.success(modal.category ? 'Category updated' : 'Category created');
      closeModal();
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    if (!window.confirm(`Delete the category "${category.name}"?`)) return;
    setBusyId(category._id);
    try {
      await adminService.deleteCategory(category._id);
      toast.success('Category deleted');
      await load();
    } catch (err) {
      toast.error(err.message); // e.g. "Cannot delete: 3 product(s) use this category"
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organise your products. Categories with products cannot be deleted."
        actions={
          <Button onClick={() => setModal({ open: true, category: null })}>
            <Plus size={16} /> Add category
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState icon={Layers} title="No categories yet" message="Create your first category to start adding products." />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-gray-200">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Group</th>
                <th className="px-4 py-3 font-semibold">Active products</th>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map((c) => (
                <tr key={c._id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={imageUrl(c.image)} alt="" className="h-11 w-14 shrink-0 rounded-md bg-gray-100 object-cover" />
                      <div className="min-w-0">
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-gray-500">/{c.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize text-gray-600">{c.group}</td>
                  <td className="px-4 py-3 text-gray-600">{c.productCount}</td>
                  <td className="px-4 py-3 text-gray-600">{c.sortOrder}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        c.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setModal({ open: true, category: c })}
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

      <Modal
        open={modal.open}
        onClose={closeModal}
        title={modal.category ? 'Edit category' : 'Add category'}
      >
        <CategoryForm
          category={modal.category}
          onSubmit={handleSave}
          onCancel={closeModal}
          submitting={saving}
        />
      </Modal>
    </div>
  );
}