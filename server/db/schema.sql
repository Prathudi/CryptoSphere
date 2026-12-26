-- CryptoSphere database schema
-- Safe to run more than once (uses IF NOT EXISTS).
-- Run this in the Neon SQL Editor (or: psql "$DATABASE_URL" -f server/db/schema.sql)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallets (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  balance    DECIMAL(15,2)  NOT NULL DEFAULT 10000.00 CHECK (balance >= 0),
  updated_at TIMESTAMP      DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolios (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coin_id       VARCHAR(100) NOT NULL,
  coin_name     VARCHAR(100) NOT NULL,
  symbol        VARCHAR(20)  NOT NULL,
  image         TEXT,
  quantity      DECIMAL(20,8) NOT NULL CHECK (quantity >= 0),
  avg_buy_price DECIMAL(20,8) NOT NULL CHECK (avg_buy_price >= 0),
  UNIQUE (user_id, coin_id)
);

-- realized_pnl is only filled for 'sell' rows: (sell price - avg buy price) * quantity.
-- The Behavioral Coach uses it to detect revenge trading after a losing sell.
CREATE TABLE IF NOT EXISTS transactions (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type         VARCHAR(20) NOT NULL CHECK (type IN ('buy', 'sell', 'deposit', 'withdraw')),
  coin_id      VARCHAR(100),
  coin_name    VARCHAR(100),
  symbol       VARCHAR(20),
  quantity     DECIMAL(20,8),
  price        DECIMAL(20,8),
  total        DECIMAL(15,2) NOT NULL,
  realized_pnl DECIMAL(20,8),
  created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions (user_id, created_at DESC);

-- Upgrade path if you created `transactions` earlier without this column:
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS realized_pnl DECIMAL(20,8);

CREATE TABLE IF NOT EXISTS watchlist (
  id        SERIAL PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coin_id   VARCHAR(100) NOT NULL,
  coin_name VARCHAR(100) NOT NULL,
  symbol    VARCHAR(20)  NOT NULL,
  image     TEXT,
  added_at  TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, coin_id)
);

CREATE TABLE IF NOT EXISTS price_alerts (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coin_id      VARCHAR(100) NOT NULL,
  coin_name    VARCHAR(100) NOT NULL,
  target_price DECIMAL(20,8) NOT NULL CHECK (target_price > 0),
  direction    VARCHAR(10)   NOT NULL CHECK (direction IN ('above', 'below')),
  triggered    BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMP     NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_price_alerts_user ON price_alerts (user_id);
