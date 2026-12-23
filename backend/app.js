
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDatabase = require('./config/db');

const authRoutes = require('./routes/auth');
const resourceRoutes = require('./routes/resources');
const bookingRoutes = require('./routes/bookings');
const emergencyRoutes = require('./routes/emergencies');
const maintenanceRoutes = require('./routes/maintenance');
const dashboardRoutes = require('./routes/dashboard');

const app = express();

if (
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 32
) {
  throw new Error('JWT_SECRET is missing or too short.');
}

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173'
}));

app.use(express.json({ limit: '1mb' }));

// Reuse the MongoDB connection across serverless requests.
let connectionPromise;

app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      if (!connectionPromise) {
        connectionPromise = connectDatabase().catch(error => {
          connectionPromise = null;
          throw error;
        });
      }

      await connectionPromise;
    }

    next();
  } catch (error) {
    console.error('[DATABASE ERROR]', error.message);
    res.status(503).json({
      status: 'error',
      message: 'Database connection failed.'
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    database: 'connected'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/emergencies', emergencyRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

app.use((error, _req, res, _next) => {
  console.error('[API ERROR]', error.message);

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: Object.values(error.errors)
        .map(item => item.message)
        .join(' ')
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'A record with this value already exists.'
    });
  }

  res.status(500).json({
    message: 'Server error.'
  });
});

module.exports = app;
