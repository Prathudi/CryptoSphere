require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');

// ─── Fail fast if the server is misconfigured ────────────────────────────────
const isProd = process.env.NODE_ENV === 'production';
const missing = ['JWT_SECRET', 'JWT_REFRESH_SECRET'].filter((k) => !process.env[k]);
if (!process.env.DATABASE_URL && !process.env.DB_HOST) missing.push('DATABASE_URL');
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET) {
  console.error('JWT_SECRET and JWT_REFRESH_SECRET must be two different values.');
  process.exit(1);
}
if (isProd && (process.env.JWT_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32)) {
  console.error('In production, both JWT secrets must be at least 32 characters long.');
  process.exit(1);
}

const app = express();

// Render (and most hosts) put a proxy in front of the app. Without this, every
// visitor looks like the same IP and shares one rate-limit bucket.
app.set('trust proxy', 1);

app.use(helmet());

// Only the configured frontend(s) may call the API from a browser.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // No Origin header = curl, server-to-server, health checks: allow.
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
}));

app.use(express.json({ limit: '10kb' }));

// Health check for Render (does not touch the database).
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// General limit for the whole API (market data is cached, so this is generous).
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

// Strict limit on login/register to slow down password guessing.
// Successful requests are not counted, so normal users are never blocked.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
});
app.use('/api/auth/login',    authLimiter);
app.use('/api/auth/register', authLimiter);

app.use('/api/auth',         require('./routes/auth'));
app.use('/api/coins',        require('./routes/coins'));
app.use('/api/wallet',       require('./routes/wallet'));
app.use('/api/portfolio',    require('./routes/portfolio'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/watchlist',    require('./routes/watchlist'));
app.use('/api/alerts',       require('./routes/alerts'));
app.use('/api/behavior',     require('./routes/behaviorCheck'));

// Unknown routes -> JSON 404
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// Last-resort error handler (Express 5 forwards errors from async routes here).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
  if (err.type === 'entity.too.large')    return res.status(413).json({ message: 'Request too large' });
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} (${isProd ? 'production' : 'development'})`));
