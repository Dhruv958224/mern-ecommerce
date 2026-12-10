import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Normalize errors so components can just use error.message and error.status
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const err = new Error(
      error.response?.data?.message || error.message || 'Something went wrong'
    );
    err.status = error.response?.status;
    err.errors = error.response?.data?.errors;
    return Promise.reject(err);
  }
);

export default api;