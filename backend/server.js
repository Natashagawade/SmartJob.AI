require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const cron = require('node-cron');

const app = express();

app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

// Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/jobs',      require('./routes/jobs'));
app.use('/api/saved',     require('./routes/savedJobs'));
app.use('/api/tracker',   require('./routes/tracker'));
app.use('/api/resume',    require('./routes/resume'));
app.use('/api/alerts',    require('./routes/alerts'));
app.use('/api/history',   require('./routes/history'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/assistant', require('./routes/assistant'));
app.use('/api/assistant', require('./ai-assistant/routes/assistantRoutes')); // /chat endpoint
app.use('/api/settings',  require('./routes/settings'));
app.use('/api/ai-keys',   require('./routes/aiKeys'));
app.use('/api/progress',  require('./progress-tracker/routes/progressRoutes'));
app.use('/api/ats',       require('./ai-ats-checker/routes/atsRoutes'));

app.get('/health', (_, res) => res.json({ status: 'OK', ts: new Date().toISOString() }));
app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' }));

const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smartjob');
  console.log('✅ MongoDB connected');
};

const startCron = () => {
  // Refresh analytics every 24h
  cron.schedule('0 2 * * *', async () => {
    try { await require('./services/analyticsService').refreshSnapshots(); } catch (e) { console.error('Analytics cron:', e.message); }
  });
  // Job alerts every day at 8 AM
  cron.schedule('0 8 * * *', async () => {
    try { await require('./services/alertService').processAlerts(); } catch (e) { console.error('Alert cron:', e.message); }
  });
  console.log('✅ Cron jobs scheduled');
};

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => { console.log(`🚀 SmartJob SaaS running on :${PORT}`); startCron(); });
});

module.exports = app;
