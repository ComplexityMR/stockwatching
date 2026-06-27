import { io } from 'socket.io-client';

let socket = null;

export function connectSocket(token) {
  if (socket?.connected) return socket;
  socket = io('http://localhost:5000', {
    auth: { token },
    transports: ['websocket'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });
  socket.on('connect', () => console.log('WebSocket connected'));
  socket.on('disconnect', (reason) => console.log('WebSocket disconnected:', reason));
  socket.on('connect_error', (err) => console.error('WebSocket error:', err.message));
  return socket;
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null; }
}

export function subscribeToSymbols(symbols) {
  if (socket?.connected) socket.emit('subscribe', symbols);
}

export function onPriceUpdate(callback) {
  if (socket) socket.on('price-update', callback);
}

export function offPriceUpdate(callback) {
  if (socket) socket.off('price-update', callback);
}
export function getSocket() { return socket; }