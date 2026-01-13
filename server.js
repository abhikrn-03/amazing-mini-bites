require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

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

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('⚠️  Server will continue without database connection');
  });

// Routes
app.use('/customers', require('./routes/customers'));
app.use('/orders', require('./routes/orders'));
app.use('/calendar', require('./routes/calendar'));
app.use('/reports', require('./routes/reports'));
app.use('/api', require('./routes/api'));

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
const shutdown = async () => {
  console.log('\n👋 Shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
  });
  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
  } catch (err) {
    console.error('Error closing MongoDB:', err);
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
