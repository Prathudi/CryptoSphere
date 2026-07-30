const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT * FROM watchlist WHERE user_id=$1 ORDER BY added_at DESC', [req.user.id]);
  res.json(result.rows);
});

router.post('/add', protect, async (req, res) => {
  const { coin_id, coin_name, symbol, image } = req.body;
  await pool.query(
    'INSERT INTO watchlist (user_id,coin_id,coin_name,symbol,image) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
    [req.user.id, coin_id, coin_name, symbol, image]
  );
  res.json({ message: `${coin_name} added to watchlist` });
});

router.delete('/:coinId', protect, async (req, res) => {
  await pool.query('DELETE FROM watchlist WHERE user_id=$1 AND coin_id=$2', [req.user.id, req.params.coinId]);
  res.json({ message: 'Removed from watchlist' });
});

module.exports = router;