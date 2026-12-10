import api from './api';

const contactService = {
  send: (data) => api.post('/contact', data).then((r) => r.data),
};

export default contactService;