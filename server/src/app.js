require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes    = require('./routes/auth');
const readingsRoutes = require('./routes/readings');
const reportsRoutes  = require('./routes/reports');
const doctorRoutes   = require('./routes/doctor');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'Sweety' }));

// Routes
app.use('/api/auth',     authRoutes);
app.use('/api/readings', readingsRoutes);
app.use('/api/reports',  reportsRoutes);
app.use('/api/doctor',   doctorRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

module.exports = app;

