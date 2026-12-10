import api from './api';

const orderService = {
  preview: (data) => api.post('/orders/preview', data).then((r) => r.data),
  place: (data) => api.post('/orders', data).then((r) => r.data),
  my: (params) => api.get('/orders/my', { params }).then((r) => r.data),
  get: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  cancel: (id, data) => api.put(`/orders/${id}/cancel`, data).then((r) => r.data),
};

export default orderService;