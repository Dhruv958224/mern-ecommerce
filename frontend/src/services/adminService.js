import api from './api';

// Axios would turn FormData into JSON with our default header, so uploads set this explicitly.
// The browser then adds the correct multipart boundary.
const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

const adminService = {
  // Dashboard
  dashboard: (days) => api.get('/admin/dashboard', { params: { days } }).then((r) => r.data),

  // Products
  products: (params) => api.get('/products/admin/all', { params }).then((r) => r.data),
  product: (id) => api.get(`/products/admin/${id}`).then((r) => r.data),
  createProduct: (formData) => api.post('/products', formData, multipart).then((r) => r.data),
  updateProduct: (id, data) =>
    api
      .put(`/products/${id}`, data, data instanceof FormData ? multipart : undefined)
      .then((r) => r.data),
  deleteProduct: (id) => api.delete(`/products/${id}`).then((r) => r.data),

  // Categories
  categories: () => api.get('/categories/admin/all').then((r) => r.data),
  createCategory: (formData) => api.post('/categories', formData, multipart).then((r) => r.data),
  updateCategory: (id, formData) =>
    api.put(`/categories/${id}`, formData, multipart).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/categories/${id}`).then((r) => r.data),

  // Orders (Part 2)
  orders: (params) => api.get('/admin/orders', { params }).then((r) => r.data),
  order: (id) => api.get(`/admin/orders/${id}`).then((r) => r.data),
  updateOrderStatus: (id, data) => api.patch(`/orders/${id}/status`, data).then((r) => r.data),

  // Users (Part 2)
  users: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  user: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  setUserStatus: (id, isActive) =>
    api.patch(`/admin/users/${id}/status`, { isActive }).then((r) => r.data),
  setUserRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data),

  // Inventory (Part 2)
  inventorySummary: () => api.get('/admin/inventory/summary').then((r) => r.data),
  bulkStock: (updates) => api.patch('/admin/inventory/bulk', { updates }).then((r) => r.data),

  // Coupons (Part 2)
  coupons: () => api.get('/admin/coupons').then((r) => r.data),
  createCoupon: (data) => api.post('/admin/coupons', data).then((r) => r.data),
  updateCoupon: (id, data) => api.put(`/admin/coupons/${id}`, data).then((r) => r.data),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`).then((r) => r.data),
};

export default adminService;