require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { closeDb } = require('./db/database');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const gamesRoutes = require('./routes/games');
const iapRoutes = require('./routes/iap');
const dailyRoutes = require('./routes/daily');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'NostalgiaBox API'
  });
});

// Routes
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/games', gamesRoutes);
app.use('/iap', iapRoutes);
app.use('/content', dailyRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  closeDb();
  process.exit(0);
});

process.on('SIGTERM', () => {
  closeDb();
  process.exit(0);
});

const server = app.listen(PORT, () => {
  console.log(`🚀 NostalgiaBox API running on http://localhost:${PORT}`);
  console.log(`📅 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server };
