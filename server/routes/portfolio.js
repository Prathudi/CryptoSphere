const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT * FROM portfolios WHERE user_id=$1', [req.user.id]);
  res.json(result.rows);
});

router.post('/buy', protect, async (req, res) => {
  const { coin_id, coin_name, symbol, image, quantity, price } = req.body;
  const total  = quantity * price;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const w = await client.query('SELECT balance FROM wallets WHERE user_id=$1 FOR UPDATE', [req.user.id]);
    if (parseFloat(w.rows[0].balance) < total) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Insufficient funds' });
    }
    await client.query('UPDATE wallets SET balance=balance-$1, updated_at=NOW() WHERE user_id=$2', [total, req.user.id]);
    await client.query(`
      INSERT INTO portfolios (user_id,coin_id,coin_name,symbol,image,quantity,avg_buy_price)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (user_id,coin_id) DO UPDATE SET
        quantity      = portfolios.quantity + EXCLUDED.quantity,
        avg_buy_price = (portfolios.avg_buy_price * portfolios.quantity + EXCLUDED.avg_buy_price * EXCLUDED.quantity)
                        / (portfolios.quantity + EXCLUDED.quantity),
        image         = EXCLUDED.image
    `, [req.user.id, coin_id, coin_name, symbol, image, quantity, price]);
    await client.query(
      'INSERT INTO transactions (user_id,type,coin_id,coin_name,symbol,quantity,price,total) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [req.user.id, 'buy', coin_id, coin_name, symbol, quantity, price, total]
    );
    await client.query('COMMIT');
    res.json({ message: `Bought ${quantity} ${symbol}` });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error' });
  } finally { client.release(); }
});

router.post('/sell', protect, async (req, res) => {
  const { coin_id, coin_name, symbol, quantity, price } = req.body;
  const total  = quantity * price;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const h = await client.query('SELECT quantity FROM portfolios WHERE user_id=$1 AND coin_id=$2 FOR UPDATE', [req.user.id, coin_id]);
    if (h.rows.length === 0 || parseFloat(h.rows[0].quantity) < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Not enough holdings' });
    }
    const newQty = parseFloat(h.rows[0].quantity) - quantity;
    if (newQty === 0) {
      await client.query('DELETE FROM portfolios WHERE user_id=$1 AND coin_id=$2', [req.user.id, coin_id]);
    } else {
      await client.query('UPDATE portfolios SET quantity=$1 WHERE user_id=$2 AND coin_id=$3', [newQty, req.user.id, coin_id]);
    }
    await client.query('UPDATE wallets SET balance=balance+$1, updated_at=NOW() WHERE user_id=$2', [total, req.user.id]);
    await client.query(
      'INSERT INTO transactions (user_id,type,coin_id,coin_name,symbol,quantity,price,total) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [req.user.id, 'sell', coin_id, coin_name, symbol, quantity, price, total]
    );
    await client.query('COMMIT');
    res.json({ message: `Sold ${quantity} ${symbol}` });
  } catch {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error' });
  } finally { client.release(); }
});

module.exports = router;