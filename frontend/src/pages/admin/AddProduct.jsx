import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import ProductForm from '../../components/admin/ProductForm';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

export default function AddProduct() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Add Product | ShopSphere';
    adminService
      .categories()
      .then((res) => setCategories(res.categories))
      .catch((err) => {
        toast.error(err.message);
        setCategories([]);
      });
  }, []);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await adminService.createProduct(formData);
      toast.success('Product created');
      navigate('/admin/products');
    } catch (err) {
      toast.error(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <nav className="mb-3 text-xs text-gray-500">
        <Link to="/admin/products" className="hover:text-brand-600">Products</Link> /{' '}
        <span className="text-gray-800">Add new</span>
      </nav>
      <PageHeader title="Add new product" />

      {categories === null ? (
        <Skeleton className="h-96 w-full" />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Create a category first"
          message="Products need a category."
          actionLabel="Go to categories"
          actionTo="/admin/categories"
        />
      ) : (
        <ProductForm
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Create product"
        />
      )}
    </div>
  );
}