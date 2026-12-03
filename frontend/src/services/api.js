import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says the login is no longer valid, send the user to the login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');

    // A 401 on the login form just means "wrong password", so leave that alone
    if (status === 401 && !isAuthForm && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      window.location.href = '/login?expired=1';
    }
    return Promise.reject(error);
  }
);

// Turns any error into a readable message
export const getErrorMessage = (error) => {
  if (!error.response) {
    return 'Cannot reach the server. Make sure the backend is running.';
  }
  return error.response.data?.message || 'Something went wrong. Please try again.';
};

export default api;