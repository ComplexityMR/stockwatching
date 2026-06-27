const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getPrice, getPrices } = require('../services/stockService');

// GET /stocks/price/:symbol — get single stock price
router.get('/price/:symbol', auth, async (req, res) => {
  try {
    const data = await getPrice(req.params.symbol.toUpperCase());
    res.json({ symbol: req.params.symbol.toUpperCase(), ...data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch price' });
  }
});

// POST /stocks/prices — get prices for multiple symbols at once
// Body: { symbols: ["AAPL", "TSLA"] }
router.post('/prices', auth, async (req, res) => {
  const { symbols } = req.body;
  if (!Array.isArray(symbols) || symbols.length === 0) {
    return res.status(400).json({ error: 'symbols array is required' });
  }
  if (symbols.length > 50) {
    return res.status(400).json({ error: 'Max 50 symbols per request' });
  }
  try {
    const prices = await getPrices(symbols.map(s => s.toUpperCase()));
    res.json(prices);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch prices' });
  }
});

module.exports = router;