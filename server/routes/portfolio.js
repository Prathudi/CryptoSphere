const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');
const { getTradeInfo } = require('../services/coingecko');

const MAX_QUANTITY = 1e12;

// Parse and validate a quantity from the request body. Returns a number or null.
const parseQuantity = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_QUANTITY) return null;
  const rounded = Number(n.toFixed(8)); // DB column holds 8 decimals
  return rounded > 0 ? rounded : null;
};

const round2 = (n) => Math.round(n * 100) / 100;

router.get('/', protect, async (req, res) => {
  const result = await pool.query('SELECT * FROM portfolios WHERE user_id=$1', [req.user.id]);
  res.json(result.rows);
});

// NOTE: the price, coin name, symbol and image are looked up on the SERVER.
// Any "price" sent by the browser is ignored, so it cannot be tampered with.
router.post('/buy', protect, async (req, res) => {
  const quantity = parseQuantity(req.body.quantity);
  if (quantity === null) return res.status(400).json({ message: 'Enter a valid quantity' });

  let info;
  try {
    info = await getTradeInfo(req.body.coin_id);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const coinId = req.body.coin_id;
  const total  = round2(quantity * info.price);
  if (total < 0.01) return res.status(400).json({ message: 'Trade value must be at least $0.01' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Deduct only if the balance is sufficient. The UPDATE locks the wallet row,
    // so two simultaneous buys cannot both spend the same money.
    const paid = await client.query(
      'UPDATE wallets SET balance = balance - $1, updated_at = NOW() WHERE user_id = $2 AND balance >= $1',
      [total, req.user.id]
    );
    if (paid.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Insufficient funds' });
    }

    await client.query(`
      INSERT INTO portfolios (user_id, coin_id, coin_name, symbol, image, quantity, avg_buy_price)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (user_id, coin_id) DO UPDATE SET
        avg_buy_price = (portfolios.avg_buy_price * portfolios.quantity + EXCLUDED.avg_buy_price * EXCLUDED.quantity)
                        / (portfolios.quantity + EXCLUDED.quantity),
        quantity      = portfolios.quantity + EXCLUDED.quantity,
        image         = EXCLUDED.image
    `, [req.user.id, coinId, info.name, info.symbol, info.image, quantity, info.price]);

    await client.query(
      `INSERT INTO transactions (user_id, type, coin_id, coin_name, symbol, quantity, price, total)
       VALUES ($1,'buy',$2,$3,$4,$5,$6,$7)`,
      [req.user.id, coinId, info.name, info.symbol, quantity, info.price, total]
    );

    await client.query('COMMIT');
    res.json({ message: `Bought ${quantity} ${info.symbol}`, price: info.price, total });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Buy failed:', err.message);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
});

router.post('/sell', protect, async (req, res) => {
  const quantity = parseQuantity(req.body.quantity);
  if (quantity === null) return res.status(400).json({ message: 'Enter a valid quantity' });

  let info;
  try {
    info = await getTradeInfo(req.body.coin_id);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const coinId = req.body.coin_id;
  const total  = round2(quantity * info.price);
  if (total < 0.01) return res.status(400).json({ message: 'Trade value must be at least $0.01' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock this holding row, and let Postgres do the "enough coins?" comparison.
    const h = await client.query(
      `SELECT avg_buy_price, (quantity >= $3) AS enough
         FROM portfolios WHERE user_id = $1 AND coin_id = $2 FOR UPDATE`,
      [req.user.id, coinId, quantity]
    );
    if (h.rows.length === 0 || !h.rows[0].enough) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Not enough holdings' });
    }

    const avgBuy      = parseFloat(h.rows[0].avg_buy_price);
    const realizedPnl = Number(((info.price - avgBuy) * quantity).toFixed(8));

    await client.query(
      'UPDATE portfolios SET quantity = quantity - $1 WHERE user_id = $2 AND coin_id = $3',
      [quantity, req.user.id, coinId]
    );
    await client.query('DELETE FROM portfolios WHERE user_id = $1 AND coin_id = $2 AND quantity <= 0', [req.user.id, coinId]);

    await client.query(
      'UPDATE wallets SET balance = balance + $1, updated_at = NOW() WHERE user_id = $2',
      [total, req.user.id]
    );
    await client.query(
      `INSERT INTO transactions (user_id, type, coin_id, coin_name, symbol, quantity, price, total, realized_pnl)
       VALUES ($1,'sell',$2,$3,$4,$5,$6,$7,$8)`,
      [req.user.id, coinId, info.name, info.symbol, quantity, info.price, total, realizedPnl]
    );

    await client.query('COMMIT');
    res.json({ message: `Sold ${quantity} ${info.symbol}`, price: info.price, total });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Sell failed:', err.message);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
