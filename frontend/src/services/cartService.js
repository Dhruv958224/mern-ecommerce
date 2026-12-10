import api from './api';

const cartService = {
  get: () => api.get('/cart').then((r) => r.data),
  add: (data) => api.post('/cart/items', data).then((r) => r.data),
  update: (itemId, quantity) =>
    api.put(`/cart/items/${itemId}`, { quantity }).then((r) => r.data),
  remove: (itemId) => api.delete(`/cart/items/${itemId}`).then((r) => r.data),
  clear: () => api.delete('/cart').then((r) => r.data),
};

export default cartService;