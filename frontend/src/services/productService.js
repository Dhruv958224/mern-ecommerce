import api from './api';

const productService = {
  list: (params) => api.get('/products', { params }).then((r) => r.data),
  get: (idOrSlug) => api.get(`/products/${idOrSlug}`).then((r) => r.data),
  related: (idOrSlug) => api.get(`/products/${idOrSlug}/related`).then((r) => r.data),
  brands: (params) => api.get('/products/brands', { params }).then((r) => r.data),

  reviews: (idOrSlug, params) =>
    api.get(`/products/${idOrSlug}/reviews`, { params }).then((r) => r.data),
  addReview: (idOrSlug, data) =>
    api.post(`/products/${idOrSlug}/reviews`, data).then((r) => r.data),
  updateReview: (idOrSlug, reviewId, data) =>
    api.put(`/products/${idOrSlug}/reviews/${reviewId}`, data).then((r) => r.data),
  deleteReview: (idOrSlug, reviewId) =>
    api.delete(`/products/${idOrSlug}/reviews/${reviewId}`).then((r) => r.data),
};

export default productService;