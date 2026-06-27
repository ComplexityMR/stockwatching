import React, { useState, useEffect } from 'react';

function formatPrice(price) {
  if (price == null) return '—';
  return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function StockRow({ stock, priceData, onRemove }) {
  const [flash, setFlash] = useState(null); // 'up' | 'down' | null

  // Flash animation when price changes
  useEffect(() => {
    if (!priceData) return;
    setFlash(priceData.change >= 0 ? 'up' : 'down');
    const t = setTimeout(() => setFlash(null), 800);
    return () => clearTimeout(t);
  }, [priceData?.price]);

  const isUp = priceData?.change >= 0;
  const changeColor = isUp ? 'text-accent' : 'text-danger';
  const flashBg = flash === 'up'
    ? 'bg-accent/10'
    : flash === 'down'
    ? 'bg-danger/10'
    : '';

  return (
    <div className={`flex items-center justify-between px-4 py-3 rounded-xl border border-transparent hover:border-purple-600 hover:rounded-md p-1 transition-all ${flashBg}`}>
      {/* Symbol + Name */}
      <div className="flex-1 min-w-0 ">        
        <span className="font-mono font-bold text-white text-sm">{stock.symbol}</span>
        {stock.name && (
          <p className="text-muted text-xs truncate mt-0.5">{stock.name}</p>
        )}
      </div>

      {/* Price */}
      <div className="text-right mx-4">
        <p className="font-mono font-semibold text-white text-sm">
          {priceData ? `$${formatPrice(priceData.price)}` : <span className="text-muted text-xs">Loading...</span>}
        </p>
        {priceData?.isMock && (
          <span className="text-[10px] text-muted">simulated</span>
        )}
      </div>

      {/* Change */}
      <div className={`text-right w-24 ${changeColor}`}>
        {priceData ? (
          <div>
            <p className="font-mono text-xs">
              {isUp ? '+' : ''}{formatPrice(priceData.change)}
            </p>
            <p className="font-mono text-xs opacity-75">
              {isUp ? '+' : ''}{priceData.changePercent?.toFixed(2)}%
            </p>
          </div>
        ) : null}
      </div>

      {/* Remove button */}
      <button
        onClick={() => onRemove(stock.symbol)}
        className="ml-3 text-muted hover:text-danger transition-colors text-lg leading-none"
        title="Remove"
      >
        ×
      </button>
    </div>
  );
}