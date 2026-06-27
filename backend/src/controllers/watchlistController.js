const pool = require('../config/db');

// GET /watchlist — get all watchlists for logged-in user
async function getWatchlists(req, res) {
  try {
    const result = await pool.query(
      'SELECT id, name, created_at FROM watchlists WHERE user_id = $1 ORDER BY created_at ASC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('getWatchlists error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /watchlist — create a new watchlist
async function createWatchlist(req, res) {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Watchlist name is required' });

  try {
    const result = await pool.query(
      'INSERT INTO watchlists (user_id, name) VALUES ($1, $2) RETURNING id, name, created_at',
      [req.user.id, name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('createWatchlist error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// DELETE /watchlist/:id — delete a watchlist
async function deleteWatchlist(req, res) {
  const { id } = req.params;
  try {
    const check = await pool.query(
      'SELECT id FROM watchlists WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist not found' });
    }
    await pool.query('DELETE FROM watchlists WHERE id = $1', [id]);
    res.json({ message: 'Watchlist deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /watchlist/:id/stocks — get all stocks in a watchlist
async function getStocksInWatchlist(req, res) {
  const { id } = req.params;
  try {
    // Verify ownership
    const check = await pool.query(
      'SELECT id FROM watchlists WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist not found' });
    }

    const result = await pool.query(
      `SELECT s.id, s.symbol, s.name, s.exchange, ws.added_at
       FROM stocks s
       JOIN watchlist_stocks ws ON ws.stock_id = s.id
       WHERE ws.watchlist_id = $1
       ORDER BY ws.added_at ASC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('getStocksInWatchlist error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /watchlist/:id/add-stock — add a stock symbol to a watchlist
async function addStock(req, res) {
  const { id } = req.params;
  const { symbol, name, exchange } = req.body;

  if (!symbol) return res.status(400).json({ error: 'Symbol is required' });

  const normalizedSymbol = symbol.toUpperCase().trim();

  try {
    // Verify watchlist ownership
    const check = await pool.query(
      'SELECT id FROM watchlists WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist not found' });
    }

    // Upsert stock into global stocks table
    const stockResult = await pool.query(
      `INSERT INTO stocks (symbol, name, exchange)
       VALUES ($1, $2, $3)
       ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name
       RETURNING id, symbol, name, exchange`,
      [normalizedSymbol, name || null, exchange || null]
    );
    const stock = stockResult.rows[0];

    // Add to watchlist (ignore duplicate)
    await pool.query(
      `INSERT INTO watchlist_stocks (watchlist_id, stock_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [id, stock.id]
    );

    res.status(201).json(stock);
  } catch (err) {
    console.error('addStock error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// DELETE /watchlist/:id/remove-stock — remove a stock from a watchlist
async function removeStock(req, res) {
  const { id } = req.params;
  const { symbol } = req.body;

  if (!symbol) return res.status(400).json({ error: 'Symbol is required' });

  try {
    // Verify watchlist ownership
    const check = await pool.query(
      'SELECT id FROM watchlists WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist not found' });
    }

    const stockResult = await pool.query(
      'SELECT id FROM stocks WHERE symbol = $1',
      [symbol.toUpperCase()]
    );
    if (stockResult.rows.length === 0) {
      return res.status(404).json({ error: 'Stock not found' });
    }

    await pool.query(
      'DELETE FROM watchlist_stocks WHERE watchlist_id = $1 AND stock_id = $2',
      [id, stockResult.rows[0].id]
    );

    res.json({ message: 'Stock removed from watchlist' });
  } catch (err) {
    console.error('removeStock error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  getWatchlists,
  createWatchlist,
  deleteWatchlist,
  getStocksInWatchlist,
  addStock,
  removeStock,
};