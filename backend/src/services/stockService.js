const axios = require('axios');

const priceCache = new Map();

async function fetchFromFinnhub(symbol) {
  const apiKey = process.env.STOCK_API_KEY;
  try {
    const { data } = await axios.get(`https://finnhub.io/api/v1/quote`, {
      params: { symbol, token: apiKey },
      timeout: 5000,
    });

    if (data.c === 0 && data.pc === 0) return null; 

    return {
      price: data.c,              
      change: data.d,            
      changePercent: data.dp,  
      high: data.h,
      low: data.l,
      open: data.o,
      prevClose: data.pc,
      timestamp: Date.now(),
    };
  } catch (err) {
    console.error(`Finnhub fetch failed for ${symbol}:`, err.message);
    return null;
  }
}

async function getPrice(symbol) {
  let data = await fetchFromFinnhub(symbol);
  priceCache.set(symbol, data);
  return data;
}

async function getPrices(symbols) {
  const results = await Promise.all(
    symbols.map(async (symbol) => ({
      symbol,
      ...(await getPrice(symbol)),
    }))
  );
  return results;
}

function getCachedPrice(symbol) {
  return priceCache.get(symbol) || null;
}

module.exports = { getPrice, getPrices, getCachedPrice };