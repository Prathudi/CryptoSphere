const express = require('express');
const router  = express.Router();
const cg      = require('../services/coingecko');

const upstreamError = (res, err, fallbackMessage) => {
  if (err.response && err.response.status === 404) {
    return res.status(404).json({ message: 'Coin not found' });
  }
  if (err.response && err.response.status === 429) {
    return res.status(429).json({ message: 'Market data is rate-limited. Please try again in a minute.' });
  }
  return res.status(502).json({ message: fallbackMessage });
};

router.get('/markets', async (req, res) => {
  try {
    res.json(await cg.getMarkets());
  } catch (err) {
    upstreamError(res, err, 'Failed to fetch market data');
  }
});

router.get('/:id', async (req, res) => {
  if (!cg.isValidCoinId(req.params.id)) return res.status(400).json({ message: 'Invalid coin id' });
  try {
    res.json(await cg.getCoin(req.params.id));
  } catch (err) {
    upstreamError(res, err, 'Failed to fetch coin data');
  }
});

router.get('/:id/history', async (req, res) => {
  if (!cg.isValidCoinId(req.params.id)) return res.status(400).json({ message: 'Invalid coin id' });
  const days = String(req.query.days || '7');
  if (!cg.VALID_DAYS.includes(days)) return res.status(400).json({ message: 'Invalid days value' });
  try {
    res.json(await cg.getHistory(req.params.id, days));
  } catch (err) {
    upstreamError(res, err, 'Failed to fetch history');
  }
});

module.exports = router;
