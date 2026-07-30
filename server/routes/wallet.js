const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT balance FROM wallets WHERE user_id=$1', [req.user.id]);
  res.json(result.rows[0]);
});

router.post('/deposit', protect, async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ message: 'Enter a valid amount' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE wallets SET balance=balance+$1, updated_at=NOW() WHERE user_id=$2', [amount, req.user.id]);
    await client.query('INSERT INTO transactions (user_id,type,total) VALUES ($1,$2,$3)', [req.user.id, 'deposit', amount]);
    await client.query('COMMIT');
    const result = await pool.query('SELECT balance FROM wallets WHERE user_id=$1', [req.user.id]);
    res.json(result.rows[0]);
  } catch {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error' });
  } finally { client.release(); }
});

router.post('/withdraw', protect, async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ message: 'Enter a valid amount' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const w = await client.query('SELECT balance FROM wallets WHERE user_id=$1 FOR UPDATE', [req.user.id]);
    if (parseFloat(w.rows[0].balance) < amount) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Insufficient funds' });
    }
    await client.query('UPDATE wallets SET balance=balance-$1, updated_at=NOW() WHERE user_id=$2', [amount, req.user.id]);
    await client.query('INSERT INTO transactions (user_id,type,total) VALUES ($1,$2,$3)', [req.user.id, 'withdraw', amount]);
    await client.query('COMMIT');
    const result = await pool.query('SELECT balance FROM wallets WHERE user_id=$1', [req.user.id]);
    res.json(result.rows[0]);
  } catch {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error' });
  } finally { client.release(); }
});

module.exports = router;