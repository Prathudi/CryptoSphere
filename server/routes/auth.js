const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool    = require('../config/db');

const generateTokens = (userId) => ({
  token:        jwt.sign({ id: userId }, process.env.JWT_SECRET,         { expiresIn: '15m' }),
  refreshToken: jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d'  }),
});

router.post('/register', [
  body('username').isString().trim().isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters'),
  body('email').isString().trim().toLowerCase().isEmail().withMessage('Enter a valid email'),
  body('password').isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // The client shows `message`, so give it the first problem in plain text.
    return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
  }

  const { username, email, password } = req.body;
  const client = await pool.connect();
  try {
    const exists = await client.query('SELECT id FROM users WHERE email=$1', [email]);
    if (exists.rows.length > 0) return res.status(400).json({ message: 'Email already registered' });

    const hash = await bcrypt.hash(password, 12);

    await client.query('BEGIN');
    const result = await client.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1,$2,$3) RETURNING id, username, email',
      [username, email, hash]
    );
    const user = result.rows[0];
    // Wallet starts at 10,000 (column default); log it as the first deposit.
    await client.query('INSERT INTO wallets (user_id) VALUES ($1)', [user.id]);
    await client.query(
      'INSERT INTO transactions (user_id, type, total) VALUES ($1, $2, $3)',
      [user.id, 'deposit', 10000.00]
    );
    await client.query('COMMIT');

    const tokens = generateTokens(user.id);
    res.status(201).json({ ...tokens, user });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') { // two sign-ups with the same email at the same moment
      return res.status(400).json({ message: 'Email already registered' });
    }
    console.error('Register failed:', err.message);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res) => {
  const email    = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  try {
    const result = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    if (result.rows.length === 0) return res.status(400).json({ message: 'Invalid email or password' });

    const user  = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(400).json({ message: 'Invalid email or password' });

    const tokens = generateTokens(user.id);
    res.json({ ...tokens, user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    console.error('Login failed:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken || typeof refreshToken !== 'string') {
    return res.status(401).json({ message: 'No refresh token provided' });
  }
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
    const token   = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
    res.json({ token });
  } catch {
    res.status(403).json({ message: 'Refresh token expired. Please log in again.' });
  }
});

module.exports = router;
