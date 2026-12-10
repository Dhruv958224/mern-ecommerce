import api from './api';

const userService = {
  updateProfile: (data) => api.put('/users/profile', data).then((r) => r.data),
};

export default userService;