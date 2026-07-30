import axios from 'axios';

// const API = axios.create({ baseURL: 'http://localhost:5000/api' });
const API = axios.create({ baseURL: 'http://localhost:5000/api' });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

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