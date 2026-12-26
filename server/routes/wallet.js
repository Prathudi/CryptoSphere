const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

const MAX_AMOUNT = 1_000_000; // per deposit/withdrawal (virtual money)

// Returns a positive number rounded to cents, or null if invalid.
const parseAmount = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_AMOUNT) return null;
  const cents = Math.round(n * 100) / 100;
  return cents >= 0.01 ? cents : null;
};

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT balance FROM wallets WHERE user_id=$1', [req.user.id]);
  if (result.rows.length === 0) return res.status(404).json({ message: 'Wallet not found' });
  res.json(result.rows[0]);
});

router.post('/deposit', protect, async (req, res) => {
  const amount = parseAmount(req.body.amount);
  if (amount === null) return res.status(400).json({ message: `Enter an amount between $0.01 and $${MAX_AMOUNT.toLocaleString('en-US')}` });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const upd = await client.query(
      'UPDATE wallets SET balance = balance + $1, updated_at = NOW() WHERE user_id = $2 RETURNING balance',
      [amount, req.user.id]
    );
    if (upd.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Wallet not found' });
    }
    await client.query('INSERT INTO transactions (user_id,type,total) VALUES ($1,$2,$3)', [req.user.id, 'deposit', amount]);
    await client.query('COMMIT');
    res.json({ balance: upd.rows[0].balance });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Deposit failed:', err.message);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
});

router.post('/withdraw', protect, async (req, res) => {
  const amount = parseAmount(req.body.amount);
  if (amount === null) return res.status(400).json({ message: `Enter an amount between $0.01 and $${MAX_AMOUNT.toLocaleString('en-US')}` });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const upd = await client.query(
      'UPDATE wallets SET balance = balance - $1, updated_at = NOW() WHERE user_id = $2 AND balance >= $1 RETURNING balance',
      [amount, req.user.id]
    );
    if (upd.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Insufficient funds' });
    }
    await client.query('INSERT INTO transactions (user_id,type,total) VALUES ($1,$2,$3)', [req.user.id, 'withdraw', amount]);
    await client.query('COMMIT');
    res.json({ balance: upd.rows[0].balance });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Withdraw failed:', err.message);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
