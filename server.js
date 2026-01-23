const express = require('express');
const path = require('path');
const { BackupManager, closeConnections } = require('./models/database');
const DatabaseHealth = require('./models/DatabaseHealth');

// Unhandled rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Uncaught exception handler
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

// Amazing Mini Bites - Bakery Management System
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// Disable view caching in development
if (process.env.NODE_ENV !== 'production') {
  app.set('view cache', false);
}

// Database startup health check
console.log('🔍 Performing database startup check...');
const startupCheck = BackupManager.performStartupCheck();
if (!startupCheck.success) {
  console.error('❌ Database startup check failed:', startupCheck.error);
  console.log('⚠️  Please check your database files');
}

// Routes
app.use('/customers', require('./routes/customers'));
app.use('/orders', require('./routes/orders'));
app.use('/calendar', require('./routes/calendar'));
app.use('/reports', require('./routes/reports'));
app.use('/api', require('./routes/api'));

// Database health endpoint
app.get('/api/health/db', (req, res) => {
  const health = DatabaseHealth.getHealth();
  res.json(health);
});

// Backup endpoint
app.post('/api/health/backup', (req, res) => {
  const result = DatabaseHealth.performBackup();
  res.json(result);
});

// Home route
app.get('/', (req, res) => {
  res.render('home', { title: 'Amazing Mini Bites' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404', { title: '404 - Not Found' });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 Mobile access: http://<your-local-ip>:${PORT}`);
  console.log(`✨ Server is ready to accept connections`);
});

// Keep server alive
server.on('error', (error) => {
  console.error('❌ Server error:', error);
  process.exit(1);
});

// Handle graceful shutdown
const shutdown = () => {
  console.log('\n👋 Shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
  });
  try {
    closeConnections();
    console.log('✅ Database connections closed');
  } catch (err) {
    console.error('Error closing database:', err);
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
