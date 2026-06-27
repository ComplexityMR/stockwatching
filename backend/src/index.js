require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const watchlistRoutes = require('./routes/watchlist');
const stockRoutes = require('./routes/stocks');
const { getPrices } = require('./services/stockService');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);

// ─── Socket.io Setup (Phase 2: Real-Time) ─────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// ─── Middleware ────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ─── Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/stocks', stockRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── WebSocket: Authenticated connections ─────────────────────────────────
// Client connects and subscribes to a list of symbols.
// Server broadcasts price updates every 5 seconds.

const subscribedSymbols = new Map(); // socketId -> Set of symbols

io.use((socket, next) => {
  // Authenticate the WebSocket connection using JWT
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id} (user: ${socket.user.email})`);

  // Client tells server which symbols to watch
  socket.on('subscribe', (symbols) => {
    if (!Array.isArray(symbols)) return;
    const normalized = symbols.map(s => s.toUpperCase()).slice(0, 50);
    subscribedSymbols.set(socket.id, new Set(normalized));
    console.log(`📈 ${socket.id} subscribed to: ${normalized.join(', ')}`);
  });

  socket.on('unsubscribe', () => {
    subscribedSymbols.delete(socket.id);
  });

  socket.on('disconnect', () => {
    subscribedSymbols.delete(socket.id);
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// ─── Price Broadcast Loop ─────────────────────────────────────────────────
// Collect all unique symbols across all connected clients,
// fetch prices once, then broadcast to subscribers.

setInterval(async () => {
  if (io.engine.clientsCount === 0) return;

  // Gather all unique symbols
  const allSymbols = new Set();
  subscribedSymbols.forEach((symbols) => {
    symbols.forEach(s => allSymbols.add(s));
  });

  if (allSymbols.size === 0) return;

  try {
    const prices = await getPrices(Array.from(allSymbols));
    const priceMap = {};
    prices.forEach(p => { priceMap[p.symbol] = p; });

    // Send each client only their subscribed symbols
    subscribedSymbols.forEach((symbols, socketId) => {
      const socket = io.sockets.sockets.get(socketId);
      if (!socket) return;

      const update = Array.from(symbols)
        .filter(s => priceMap[s])
        .map(s => priceMap[s]);

      if (update.length > 0) {
        socket.emit('price-update', update);
      }
    });
  } catch (err) {
    console.error('Price broadcast error:', err.message);
  }
}, 5000); // every 5 seconds

// ─── Start Server ─────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket ready`);
});