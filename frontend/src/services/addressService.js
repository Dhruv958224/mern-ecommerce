import api from './api';

const addressService = {
  list: () => api.get('/users/addresses').then((r) => r.data),
  add: (data) => api.post('/users/addresses', data).then((r) => r.data),
  update: (id, data) => api.put(`/users/addresses/${id}`, data).then((r) => r.data),
  setDefault: (id) => api.patch(`/users/addresses/${id}/default`).then((r) => r.data),
  remove: (id) => api.delete(`/users/addresses/${id}`).then((r) => r.data),
};

export default addressService;