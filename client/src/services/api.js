import axios from 'axios';

// Set REACT_APP_API_URL in client/.env (local) or in Vercel (production).
// It must end with /api, e.g. https://your-api.onrender.com/api
export const API_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const API = axios.create({ baseURL: API_URL });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Silent token refresh ────────────────────────────────────────────────────
// If a request fails with 401 (access token expired, e.g. the tab was asleep),
// get a new access token with the refresh token and retry the request once.
let refreshPromise = null;

const refreshAccessToken = () => {
  if (!refreshPromise) {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) return Promise.reject(new Error('No refresh token'));
    refreshPromise = axios
      .post(`${API_URL}/auth/refresh`, { refreshToken })
      .then((res) => {
        localStorage.setItem('token', res.data.token);
        return res.data.token;
      })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
};

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retried && localStorage.getItem('refreshToken')) {
      original._retried = true;
      try {
        const newToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newToken}`;
        return API(original);
      } catch {
        ['token', 'refreshToken', 'user'].forEach((k) => localStorage.removeItem(k));
        if (window.location.pathname !== '/login') window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const registerUser        = (data)       => API.post('/auth/register', data);
export const loginUser           = (data)       => API.post('/auth/login', data);

export const getMarkets          = ()           => API.get('/coins/markets');
export const getCoin             = (id)         => API.get(`/coins/${id}`);
export const getCoinHistory      = (id, days)   => API.get(`/coins/${id}/history?days=${days}`);

export const getWallet           = ()           => API.get('/wallet');
export const deposit             = (amount)     => API.post('/wallet/deposit',  { amount });
export const withdraw            = (amount)     => API.post('/wallet/withdraw', { amount });

export const getPortfolio        = ()           => API.get('/portfolio');
export const buyCoin             = (data)       => API.post('/portfolio/buy',  data);
export const sellCoin            = (data)       => API.post('/portfolio/sell', data);

export const getTransactions     = ()           => API.get('/transactions');

export const getWatchlist        = ()           => API.get('/watchlist');
export const addToWatchlist      = (data)       => API.post('/watchlist/add', data);
export const removeFromWatchlist = (coinId)     => API.delete(`/watchlist/${coinId}`);

export const getAlerts           = ()           => API.get('/alerts');
export const createAlert         = (data)       => API.post('/alerts/create', data);
export const deleteAlert         = (id)         => API.delete(`/alerts/${id}`);

export const checkBehavior    = (data) => API.post('/behavior/check', data);
export const getBehaviorScore = ()     => API.get('/behavior/score');
