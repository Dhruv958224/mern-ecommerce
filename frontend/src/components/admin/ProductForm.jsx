import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormInput from '../common/FormInput';
import Button from '../common/Button';
import ImageUploader from './ImageUploader';
import { hasErrors } from '../../utils/validators';

const MAX_IMAGES = 5;

const toForm = (p) => ({
  name: p?.name ?? '',
  description: p?.description ?? '',
  category: p?.category?._id ?? '',
  brand: p?.brand ?? '',
  price: p ? String(p.price) : '',
  mrp: p ? String(p.mrp) : '',
  stock: p ? String(p.stock) : '',
  lowStockThreshold: p ? String(p.lowStockThreshold) : '5',
  sizes: p ? p.sizes.join(', ') : '',
  colors: p ? p.colors.join(', ') : '',
  tags: p ? p.tags.join(', ') : '',
  isFeatured: p?.isFeatured ?? false,
  isActive: p?.isActive ?? true,
});

export default function ProductForm({ product, categories, onSubmit, submitting, submitLabel }) {
  const navigate = useNavigate();

  const [form, setForm] = useState(() => toForm(product));
  const [errors, setErrors] = useState({});
  const [existing, setExisting] = useState(product?.images ?? []);
  const [removed, setRemoved] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const validate = () => {
    const price = Number(form.price);
    const mrp = form.mrp === '' ? null : Number(form.mrp);
    const totalImages = existing.length + newFiles.length;

    return {
      name: !form.name.trim()
        ? 'Product name is required'
        : form.name.trim().length > 150
          ? 'Name cannot exceed 150 characters'
          : '',
      description: !form.description.trim()
        ? 'Description is required'
        : form.description.trim().length > 3000
          ? 'Description cannot exceed 3000 characters'
          : '',
      category: form.category ? '' : 'Please select a category',
      price: !(price > 0) ? 'Price must be greater than 0' : '',
      mrp: mrp !== null && (!(mrp > 0) || mrp < price) ? 'MRP cannot be lower than the price' : '',
      stock: !/^\d+$/.test(form.stock) ? 'Stock must be a whole number, 0 or more' : '',
      lowStockThreshold:
        form.lowStockThreshold !== '' && !/^\d+$/.test(form.lowStockThreshold)
          ? 'Must be a whole number, 0 or more'
          : '',
      images:
        totalImages === 0
          ? 'At least one image is required'
          : totalImages > MAX_IMAGES
            ? `At most ${MAX_IMAGES} images`
            : '',
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (hasErrors(newErrors)) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('description', form.description.trim());
    fd.append('category', form.category);
    fd.append('brand', form.brand.trim());
    fd.append('price', form.price);
    if (form.mrp !== '') fd.append('mrp', form.mrp);
    fd.append('stock', form.stock);
    if (form.lowStockThreshold !== '') fd.append('lowStockThreshold', form.lowStockThreshold);
    // Always sent, so clearing the field also clears the list on the server
    fd.append('sizes', form.sizes);
    fd.append('colors', form.colors);
    fd.append('tags', form.tags);
    fd.append('isFeatured', String(form.isFeatured));
    fd.append('isActive', String(form.isActive));
    newFiles.forEach((file) => fd.append('images', file));
    if (removed.length) fd.append('removeImages', JSON.stringify(removed));

    onSubmit(fd);
  };

  const card = 'rounded-2xl bg-white p-5 ring-1 ring-gray-200';
  const label = 'mb-1.5 block text-sm font-medium text-gray-700';
  const field = (err) =>
    `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
      err
        ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
        : 'border-gray-300 focus:border-brand-500 focus:ring-brand-100'
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <section className={`${card} space-y-4`}>
        <h2 className="font-semibold">Basic information</h2>
        <FormInput label="Product name" name="name" value={form.name} onChange={handleChange} error={errors.name} />

        <div>
          <label htmlFor="description" className={label}>Description</label>
          <textarea
            id="description"
            name="description"
            rows={5}
            maxLength={3000}
            value={form.description}
            onChange={handleChange}
            className={field(errors.description)}
          />
          {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className={label}>Category</label>
            <select id="category" name="category" value={form.category} onChange={handleChange} className={field(errors.category)}>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                  {c.isActive ? '' : ' (inactive)'}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category}</p>}
          </div>
          <FormInput label="Brand (optional)" name="brand" value={form.brand} onChange={handleChange} />
        </div>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className="font-semibold">Pricing and stock</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormInput label="Selling price (₹)" name="price" type="number" value={form.price} onChange={handleChange} error={errors.price} />
          <FormInput label="MRP (₹)" name="mrp" type="number" value={form.mrp} onChange={handleChange} error={errors.mrp} placeholder="Same as price" />
          <FormInput label="Stock" name="stock" type="number" value={form.stock} onChange={handleChange} error={errors.stock} />
          <FormInput label="Low stock alert at" name="lowStockThreshold" type="number" value={form.lowStockThreshold} onChange={handleChange} error={errors.lowStockThreshold} />
        </div>
        <p className="text-xs text-gray-500">
          The discount is calculated from MRP and price. To remove a discount, make the MRP equal to the price.
        </p>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className="font-semibold">Options and search</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput label="Sizes (comma separated)" name="sizes" value={form.sizes} onChange={handleChange} placeholder="S, M, L, XL" />
          <FormInput label="Colours (comma separated)" name="colors" value={form.colors} onChange={handleChange} placeholder="Black, Navy" />
        </div>
        <FormInput label="Search tags (comma separated)" name="tags" value={form.tags} onChange={handleChange} placeholder="cotton, summer, casual" />
        <p className="text-xs text-gray-500">
          If you add sizes or colours, customers must choose one before adding the product to their cart.
        </p>
      </section>

      <section className={card}>
        <h2 className="mb-4 font-semibold">Images</h2>
        <ImageUploader
          existing={existing}
          newFiles={newFiles}
          error={errors.images}
          max={MAX_IMAGES}
          onRemoveExisting={(url) => {
            setExisting((list) => list.filter((u) => u !== url));
            setRemoved((list) => [...list, url]);
            setErrors((er) => ({ ...er, images: '' }));
          }}
          onAddFiles={(files) => {
            setNewFiles((list) => [...list, ...files]);
            setErrors((er) => ({ ...er, images: '' }));
          }}
          onRemoveNew={(i) => setNewFiles((list) => list.filter((_, idx) => idx !== i))}
        />
      </section>

      <section className={`${card} flex flex-wrap gap-x-8 gap-y-3`}>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            className="h-4 w-4 rounded border-gray-300 accent-brand-600"
          />
          Active (visible in the store)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isFeatured}
            onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
            className="h-4 w-4 rounded border-gray-300 accent-brand-600"
          />
          Featured on the home page
        </label>
      </section>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate('/admin/products')} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}