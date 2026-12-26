const { Pool } = require('pg');
require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';

// Production (Neon/Render): a single DATABASE_URL, e.g.
//   postgresql://user:pass@ep-xxxx.neon.tech/neondb?sslmode=require
// Local development: either DATABASE_URL or the separate DB_* variables below.
const config = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      // Hosted databases require SSL. A "sslmode=" in the URL overrides this.
      ssl: isProd ? { rejectUnauthorized: false } : undefined,
    }
  : {
      user:     process.env.DB_USER,
      host:     process.env.DB_HOST,
      database: process.env.DB_NAME,
      password: process.env.DB_PASSWORD,
      port:     process.env.DB_PORT,
    };

const pool = new Pool({
  ...config,
  max: 10,
  idleTimeoutMillis: 30000,
  // Neon's free database can take a few seconds to wake up after being idle.
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => console.error('PostgreSQL pool error:', err.message));

module.exports = pool;
