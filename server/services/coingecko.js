const axios     = require('axios');
const NodeCache = require('node-cache');

const CG = 'https://api.coingecko.com/api/v3';

// Fresh data is reused for 60s. A second, longer-lived copy is kept as a fallback
// so a CoinGecko rate-limit (429) does not take the whole site down.
const fresh = new NodeCache({ stdTTL: 60,  maxKeys: 500, useClones: false });
const stale = new NodeCache({ stdTTL: 300, maxKeys: 500, useClones: false });

const COIN_ID_RE   = /^[a-z0-9-]{1,100}$/;
const VALID_DAYS   = ['1', '7', '14', '30', '90', '180', '365'];

const isValidCoinId = (id) => typeof id === 'string' && COIN_ID_RE.test(id);

const http = axios.create({
  baseURL: CG,
  timeout: 10000,
  headers: process.env.COINGECKO_API_KEY
    ? { 'x-cg-demo-api-key': process.env.COINGECKO_API_KEY }
    : {},
});

async function cached(key, fetcher) {
  const hit = fresh.get(key);
  if (hit !== undefined) return hit;
  try {
    const data = await fetcher();
    fresh.set(key, data);
    stale.set(key, data);
    return data;
  } catch (err) {
    const old = stale.get(key);
    if (old !== undefined) return old;
    throw err;
  }
}

const getMarkets = () =>
  cached('markets', async () => {
    const { data } = await http.get('/coins/markets', {
      params: { vs_currency: 'usd', order: 'market_cap_desc', per_page: 100, page: 1, sparkline: false },
    });
    return data;
  });

const getCoin = (id) =>
  cached(`coin_${id}`, async () => {
    const { data } = await http.get(`/coins/${id}`, {
      params: { localization: false, tickers: false, community_data: false },
    });
    return data;
  });

const getHistory = (id, days) =>
  cached(`history_${id}_${days}`, async () => {
    const { data } = await http.get(`/coins/${id}/market_chart`, {
      params: { vs_currency: 'usd', days },
    });
    return data;
  });

/**
 * Trusted price lookup used by buy/sell. Returns { price, name, symbol, image }
 * or throws an error with .status = 400 (unknown coin) / 503 (price unavailable).
 */
async function getTradeInfo(coinId) {
  if (!isValidCoinId(coinId)) {
    const e = new Error('Invalid coin'); e.status = 400; throw e;
  }
  let coin;
  try {
    coin = await getCoin(coinId);
  } catch (err) {
    if (err.response && err.response.status === 404) {
      const e = new Error('Unknown coin'); e.status = 400; throw e;
    }
    const e = new Error('Price service is busy. Please try again in a minute.'); e.status = 503; throw e;
  }
  const price = Number(coin?.market_data?.current_price?.usd);
  if (!Number.isFinite(price) || price <= 0) {
    const e = new Error('Price not available for this coin'); e.status = 503; throw e;
  }
  return { price, name: coin.name, symbol: coin.symbol, image: coin.image?.small || null };
}

module.exports = { getMarkets, getCoin, getHistory, getTradeInfo, isValidCoinId, VALID_DAYS };
