CREATE TABLE IF NOT EXISTS wallets (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  balance    DECIMAL(15,2) DEFAULT 10000.00,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolios (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coin_id       VARCHAR(100) NOT NULL,
  coin_name     VARCHAR(100) NOT NULL,
  symbol        VARCHAR(20)  NOT NULL,
  image         TEXT,
  quantity      DECIMAL(20,8) NOT NULL,
  avg_buy_price DECIMAL(20,8) NOT NULL,
  UNIQUE(user_id, coin_id)
);

