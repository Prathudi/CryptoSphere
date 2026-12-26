const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');
const { isValidCoinId } = require('../services/coingecko');

const MAX_ALERTS_PER_USER = 50;

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT * FROM price_alerts WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id]);
  res.json(result.rows);
});

router.post('/create', protect, async (req, res) => {
  const { coin_id, coin_name, direction } = req.body;
  const target = Number(req.body.target_price);

  if (!isValidCoinId(coin_id))                           return res.status(400).json({ message: 'Invalid coin' });
  if (typeof coin_name !== 'string' || !coin_name.trim()) return res.status(400).json({ message: 'Invalid coin name' });
  if (!['above', 'below'].includes(direction))           return res.status(400).json({ message: 'Direction must be above or below' });
  if (!Number.isFinite(target) || target <= 0 || target > 1e12) {
    return res.status(400).json({ message: 'Enter a valid target price' });
  }

  const count = await pool.query('SELECT COUNT(*)::int AS n FROM price_alerts WHERE user_id=$1', [req.user.id]);
  if (count.rows[0].n >= MAX_ALERTS_PER_USER) {
    return res.status(400).json({ message: `You can have at most ${MAX_ALERTS_PER_USER} alerts` });
  }

  const result = await pool.query(
    'INSERT INTO price_alerts (user_id,coin_id,coin_name,target_price,direction) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [req.user.id, coin_id, coin_name.trim().slice(0, 100), target, direction]
  );
  res.status(201).json(result.rows[0]);
});

router.delete('/:id', protect, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid alert id' });
  await pool.query('DELETE FROM price_alerts WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  res.json({ message: 'Alert deleted' });
});

module.exports = router;
