const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Intercept background errors so the server never crashes on transient socket issues
process.on('uncaughtException', (err) => {
  console.warn('⚠️ Intercepted Uncaught Exception:', err.message || err);
});

process.on('unhandledRejection', (reason) => {
  console.warn('⚠️ Intercepted Unhandled Rejection:', reason?.message || reason);
});

const client = require('./whatsapp/client');
const broadcaster = require('./whatsapp/broadcaster');

const authRoutes = require('./routes/authRoutes');
const contactsRoutes = require('./routes/contactsRoutes');
const broadcastRoutes = require('./routes/broadcastRoutes');
const templateRoutes = require('./routes/templateRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

// Enable CORS & Body Parsers
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, '../data/uploads')));

// Attach Socket.IO to WhatsApp and Broadcaster engine
client.setSocketIO(io);
broadcaster.setSocketIO(io);

// Socket.io Connection events
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Send current status immediately on connection
  socket.emit('wa:status', client.getStatus());
  socket.emit('wa:broadcast_state', broadcaster.getState());

  socket.on('disconnect', () => {
    // Client disconnected
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactsRoutes);
app.use('/api/broadcast', broadcastRoutes);
app.use('/api', templateRoutes);

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

// Start HTTP & Socket.IO server
server.listen(PORT, async () => {
  console.log(`====================================================`);
  console.log(`⚡ WhatsApp Broadcast App Running at http://localhost:${PORT}`);
  console.log(`====================================================`);

  // Initialize WhatsApp connection automatically
  await client.initialize();
});

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down WhatsApp Broadcast server...');
  process.exit(0);
});

module.exports = { app, server };
