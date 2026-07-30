const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT * FROM price_alerts WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id]);
  res.json(result.rows);
});

router.post('/create', protect, async (req, res) => {
  const { coin_id, coin_name, target_price, direction } = req.body;
  const result = await pool.query(
    'INSERT INTO price_alerts (user_id,coin_id,coin_name,target_price,direction) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [req.user.id, coin_id, coin_name, target_price, direction]
  );
  res.status(201).json(result.rows[0]);
});

router.delete('/:id', protect, async (req, res) => {
  await pool.query('DELETE FROM price_alerts WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ message: 'Alert deleted' });
});

module.exports = router;