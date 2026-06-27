const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getWatchlists,
  createWatchlist,
  deleteWatchlist,
  getStocksInWatchlist,
  addStock,
  removeStock,
} = require('../controllers/watchlistController');

// All watchlist routes require authentication
router.use(auth);

router.get('/', getWatchlists);
router.post('/', createWatchlist);
router.delete('/:id', deleteWatchlist);

router.get('/:id/stocks', getStocksInWatchlist);
router.post('/:id/add-stock', addStock);
router.delete('/:id/remove-stock', removeStock);

module.exports = router;