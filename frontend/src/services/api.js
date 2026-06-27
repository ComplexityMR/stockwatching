import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally (token expired)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login:  (data) => api.post('/auth/login', data),
  me:     ()     => api.get('/auth/me'),
};

// ─── Watchlist ────────────────────────────────────────────────────────────
export const watchlistAPI = {
  getAll:       ()           => api.get('/watchlist'),
  create:       (name)       => api.post('/watchlist', { name }),
  delete:       (id)         => api.delete(`/watchlist/${id}`),
  getStocks:    (id)         => api.get(`/watchlist/${id}/stocks`),
  addStock:     (id, data)   => api.post(`/watchlist/${id}/add-stock`, data),
  removeStock:  (id, symbol) => api.delete(`/watchlist/${id}/remove-stock`, { data: { symbol } }),
};

// ─── Stocks ───────────────────────────────────────────────────────────────
export const stockAPI = {
  getPrice:  (symbol)  => api.get(`/stocks/price/${symbol}`),
  getPrices: (symbols) => api.post('/stocks/prices', { symbols }),
};

export default api;