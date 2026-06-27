import React, { useState, useRef, useEffect } from 'react';

const POPULAR = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'TSLA', name: 'Tesla Inc.' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corp.' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.' },
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services' },
  { symbol: 'INFY.NS', name: 'Infosys Ltd.' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank Ltd.' },
];

export default function AddStockModal({ onAdd, onClose }) {
  const [symbol, setSymbol]   = useState('');
  const [name, setName]       = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  async function handleAdd() {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return setError('Symbol is required');

    setLoading(true);
    setError('');
    try {
      await onAdd(sym, name.trim() || undefined);
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Failed to add stock');
    } finally {
      setLoading(false);
    }
  }

  function pickPopular(s) {
    setSymbol(s.symbol);
    setName(s.name);
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div
        className="bg-surface border border-border rounded-2xl p-6 w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-white font-semibold text-lg mb-4">Add Stock</h3>

        <div className="space-y-3 mb-4">
          <div>
            <label className="text-xs text-muted mb-1 block">Symbol</label>
            <input
              ref={inputRef}
              value={symbol}
              onChange={e => setSymbol(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
              placeholder="e.g. AAPL, TSLA, RELIANCE.NS"
              className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div>
            <label className="text-xs text-muted mb-1 block">Company name (optional)</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Apple Inc."
              className="w-full bg-bg border border-border rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>

        {/* Popular picks */}
        <div className="mb-4">
          <p className="text-xs text-muted mb-2">Popular</p>
          <div className="flex flex-wrap gap-2">
            {POPULAR.map(s => (
              <button
                key={s.symbol}
                onClick={() => pickPopular(s)}
                className="px-3 py-1 bg-bg border border-border rounded-full text-xs font-mono text-muted hover:text-white hover:border-white/20 transition-all"
              >
                {s.symbol}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-danger text-xs mb-3">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 border border-border rounded-lg text-muted hover:text-white transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={loading || !symbol}
            className="flex-1 py-2 bg-accent text-bg rounded-lg font-semibold text-sm hover:bg-accent-dim transition-colors disabled:opacity-50"
          >
            {loading ? '...' : 'Add Stock'}
          </button>
        </div>
      </div>
    </div>
  );
}