const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');
const { isValidCoinId } = require('../services/coingecko');

const MAX_WATCHLIST_PER_USER = 100;

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT * FROM watchlist WHERE user_id=$1 ORDER BY added_at DESC', [req.user.id]);
  res.json(result.rows);
});

router.post('/add', protect, async (req, res) => {
  const { coin_id, coin_name, symbol, image } = req.body;
  if (!isValidCoinId(coin_id)) return res.status(400).json({ message: 'Invalid coin' });
  if (typeof coin_name !== 'string' || !coin_name.trim() || typeof symbol !== 'string' || !symbol.trim()) {
    return res.status(400).json({ message: 'Invalid coin details' });
  }

  const count = await pool.query('SELECT COUNT(*)::int AS n FROM watchlist WHERE user_id=$1', [req.user.id]);
  if (count.rows[0].n >= MAX_WATCHLIST_PER_USER) {
    return res.status(400).json({ message: `Watchlist is limited to ${MAX_WATCHLIST_PER_USER} coins` });
  }

  await pool.query(
    'INSERT INTO watchlist (user_id,coin_id,coin_name,symbol,image) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
    [req.user.id, coin_id, coin_name.trim().slice(0, 100), symbol.trim().slice(0, 20), typeof image === 'string' ? image : null]
  );
  res.json({ message: `${coin_name} added to watchlist` });
});

router.delete('/:coinId', protect, async (req, res) => {
  await pool.query('DELETE FROM watchlist WHERE user_id=$1 AND coin_id=$2', [req.user.id, req.params.coinId]);
  res.json({ message: 'Removed from watchlist' });
});

module.exports = router;
