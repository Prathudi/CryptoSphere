const express   = require('express');
const router    = express.Router();
const axios     = require('axios');
const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 60 });
const CG    = 'https://api.coingecko.com/api/v3';

router.get('/markets', async (req, res) => {
  if (cache.has('markets')) return res.json(cache.get('markets'));
  try {
    const { data } = await axios.get(`${CG}/coins/markets`, {
      params: { vs_currency: 'usd', order: 'market_cap_desc', per_page: 100, page: 1, sparkline: false }
    });
    cache.set('markets', data);
    res.json(data);
  } catch {
    res.status(500).json({ message: 'Failed to fetch market data' });
  }
});

router.get('/:id', async (req, res) => {
  const key = `coin_${req.params.id}`;
  if (cache.has(key)) return res.json(cache.get(key));
  try {
    const { data } = await axios.get(`${CG}/coins/${req.params.id}`, {
      params: { localization: false, tickers: false, community_data: false }
    });
    cache.set(key, data);
    res.json(data);
  } catch {
    res.status(500).json({ message: 'Failed to fetch coin data' });
  }
});

router.get('/:id/history', async (req, res) => {
  const key = `history_${req.params.id}_${req.query.days || 7}`;
  if (cache.has(key)) return res.json(cache.get(key));
  try {
    const { data } = await axios.get(`${CG}/coins/${req.params.id}/market_chart`, {
      params: { vs_currency: 'usd', days: req.query.days || 7 }
    });
    cache.set(key, data);
    res.json(data);
  } catch {
    res.status(500).json({ message: 'Failed to fetch history' });
  }
});

module.exports = router;