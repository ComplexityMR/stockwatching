
CREATE DATABASE stock_watchlist;

\c stock_watchlist;

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name        VARCHAR(100),
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS watchlists (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL DEFAULT 'My Watchlist',
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stocks (
  id          SERIAL PRIMARY KEY,
  symbol      VARCHAR(20) UNIQUE NOT NULL,   
  name        VARCHAR(255),                
  exchange    VARCHAR(50),                
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS watchlist_stocks (
  watchlist_id INTEGER NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
  stock_id     INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
  added_at     TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (watchlist_id, stock_id)
);

CREATE INDEX IF NOT EXISTS idx_watchlists_user_id ON watchlists(user_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_stocks_watchlist_id ON watchlist_stocks(watchlist_id);