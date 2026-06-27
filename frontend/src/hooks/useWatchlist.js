import { useState, useEffect, useCallback } from 'react';
import { watchlistAPI, stockAPI } from '../services/api';
import { subscribeToSymbols, onPriceUpdate, offPriceUpdate } from '../services/socket';

export function useWatchlist(watchlistId) {
  const [stocks, setStocks]   = useState([]);
  const [prices, setPrices]   = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  // Load stocks in watchlist
  const loadStocks = useCallback(async () => {
    if (!watchlistId) return;
    setLoading(true);
    try {
      const res = await watchlistAPI.getStocks(watchlistId);
      setStocks(res.data);

      // Initial price fetch for all symbols
      if (res.data.length > 0) {
        const symbols = res.data.map(s => s.symbol);
        const priceRes = await stockAPI.getPrices(symbols);
        const priceMap = {};
        priceRes.data.forEach(p => { priceMap[p.symbol] = p; });
        setPrices(priceMap);

        // Subscribe to WebSocket updates
        subscribeToSymbols(symbols);
      }
    } catch (err) {
      setError('Failed to load stocks');
    } finally {
      setLoading(false);
    }
  }, [watchlistId]);

  useEffect(() => {
    loadStocks();
  }, [loadStocks]);

  // Listen to real-time price updates from WebSocket
  useEffect(() => {
    const handler = (updates) => {
      setPrices(prev => {
        const next = { ...prev };
        updates.forEach(p => { next[p.symbol] = p; });
        return next;
      });
    };
    onPriceUpdate(handler);
    return () => offPriceUpdate(handler);
  }, []);

  async function addStock(symbol, name, exchange) {
    try {
      await watchlistAPI.addStock(watchlistId, { symbol, name, exchange });
      await loadStocks(); // reload list + subscribe to new symbol
    } catch (err) {
      throw err.response?.data?.error || 'Failed to add stock';
    }
  }

  async function removeStock(symbol) {
    try {
      await watchlistAPI.removeStock(watchlistId, symbol);
      setStocks(prev => prev.filter(s => s.symbol !== symbol));
      setPrices(prev => {
        const next = { ...prev };
        delete next[symbol];
        return next;
      });
    } catch (err) {
      throw err.response?.data?.error || 'Failed to remove stock';
    }
  }

  return { stocks, prices, loading, error, addStock, removeStock, refresh: loadStocks };
}