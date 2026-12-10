import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PackageX } from 'lucide-react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import PageHeader from '../../components/admin/PageHeader';
import ProductForm from '../../components/admin/ProductForm';
import EmptyState from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Edit Product | ShopSphere';
    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.all([adminService.product(id), adminService.categories()])
      .then(([p, c]) => {
        if (!active) return;
        setProduct(p.product);
        setCategories(c.categories);
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await adminService.updateProduct(id, formData);
      toast.success('Product updated');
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
        <span className="text-gray-800">{product?.name || 'Edit'}</span>
      </nav>
      <PageHeader title="Edit product" />

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : notFound ? (
        <EmptyState
          icon={PackageX}
          title="Product not found"
          actionLabel="Back to products"
          actionTo="/admin/products"
        />
      ) : (
        <ProductForm
          key={product._id}
          product={product}
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Save changes"
        />
      )}
    </div>
  );
}