import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { watchlistAPI } from '../services/api';
import { useWatchlist } from '../hooks/useWatchlist';
import  {getSocket} from '../services/socket';
import StockRow from '../components/StockRow';
import AddStockModal from '../components/AddStockModal';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [watchlists, setWatchlists]     = useState([]);
  const [activeId, setActiveId]         = useState(null);
  const [showAddStock, setShowAddStock] = useState(false);
  const [newListName, setNewListName]   = useState('');
  const [showNewList, setShowNewList]   = useState(false);
  const [wsStatus, setWsStatus]         = useState('connecting');

  const { stocks, prices, loading, addStock, removeStock } = useWatchlist(activeId);

  useEffect(() => {
    watchlistAPI.getAll().then(res => {
      setWatchlists(res.data);
      if (res.data.length > 0) setActiveId(res.data[0].id);
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const socket = getSocket();
      if (socket?.connected) setWsStatus('live');
      else if (socket) setWsStatus('reconnecting');
      else setWsStatus('disconnected');
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  async function handleCreateList() {
    if (!newListName.trim()) return;
    const res = await watchlistAPI.create(newListName.trim());
    setWatchlists(prev => [...prev, res.data]);
    setActiveId(res.data.id);
    setNewListName(''); setShowNewList(false);
  }

  async function handleDeleteList(id) {
    if (!window.confirm('Delete this watchlist?')) return;
    await watchlistAPI.delete(id);
    const remaining = watchlists.filter(w => w.id !== id);
    setWatchlists(remaining);
    setActiveId(remaining[0]?.id || null);
  }

  const wsColor = wsStatus === 'live' ? 'bg-accent' : wsStatus === 'reconnecting' ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="min-h-screen bg-bg text-white">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-mono font-bold text-accent text-xl">stock<span className="text-white">watch</span></h1>
          <div className="flex items-center gap-1.5">
            <div className={'w-2 h-2 rounded-full ' + wsColor + (wsStatus === 'live' ? ' animate-pulse' : '')} />
            <span className="text-xs text-muted font-mono">{wsStatus}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-muted text-sm hidden sm:block">{user?.email}</span>
          <button onClick={() => { logout(); navigate('/login'); }} className="text-sm text-muted hover:text-white transition-colors">Sign out</button>
        </div>
      </header>
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          {watchlists.map(w => (
            <div key={w.id} className="flex items-center">
              <button onClick={() => setActiveId(w.id)}
                className={'px-4 py-1.5 rounded-full text-sm font-medium transition-all ' + (activeId === w.id ? 'bg-accent text-bg' : 'bg-surface border border-border text-muted hover:text-white')}>
                {w.name}
              </button>
              {watchlists.length > 1 && activeId === w.id && (
                <button onClick={() => handleDeleteList(w.id)} className="ml-1 text-muted hover:text-danger text-xs transition-colors">x</button>
              )}
            </div>
          ))}
          {showNewList ? (
            <div className="flex items-center gap-2">
              <input autoFocus value={newListName} onChange={e => setNewListName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleCreateList(); if (e.key === 'Escape') setShowNewList(false); }}
                placeholder="Watchlist name..."
                className="bg-surface border border-accent rounded-full px-4 py-1.5 text-sm text-white focus:outline-none w-40" />
              <button onClick={handleCreateList} className="text-accent text-sm">✓</button>
              <button onClick={() => setShowNewList(false)} className="text-muted text-sm">✕</button>
            </div>
          ) : (
            <button onClick={() => setShowNewList(true)}
              className="px-3 py-1.5 border border-dashed border-border rounded-full text-xs text-muted hover:text-white hover:border-white/20 transition-all">
              + New List
            </button>
          )}
        </div>
        {activeId ? (
          <div className="bg-surface border border-border rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted">{stocks.length} stocks</span>
                {loading && <span className="text-xs text-muted animate-pulse">refreshing...</span>}
              </div>
              <button onClick={() => setShowAddStock(true)}
                className="px-4 py-1.5 bg-accent text-bg rounded-lg text-sm font-semibold hover:bg-accent-dim transition-colors">
                + Add Stock
              </button>
            </div>
            <div className="divide-y divide-border/30">
              {loading && stocks.length === 0 ? (
                <div className="px-4 py-8 text-center text-muted text-sm">Loading...</div>
              ) : stocks.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <p className="text-muted text-sm mb-2">No stocks yet</p>
                  <p className="text-muted/50 text-xs">Add some stocks to start tracking</p>
                </div>
              ) : (
                stocks.map(stock => (
                  <StockRow key={stock.id} stock={stock} priceData={prices[stock.symbol]} onRemove={removeStock} />
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-20 text-muted"><p>Create a watchlist to get started</p></div>
        )}
        {stocks.length > 0 && (
          <p className="text-xs text-muted mt-3 text-center">Prices update every 5 seconds via WebSocket</p>
        )}
      </div>
      {showAddStock && <AddStockModal onAdd={addStock} onClose={() => setShowAddStock(false)} />}
    </div>
  );
}