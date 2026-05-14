const express = require('express');
const router  = express.Router();
const auth    = require('../../middleware/auth');
const {
  getProfile,
  saveProfile,
  analyze,
  getHistory,
  updateCertifications,
} = require('../controllers/progressController');

// All routes require authentication (same middleware as existing SmartJob routes)
router.use(auth);

// Profile (usernames + LinkedIn + certs)
router.get('/profile',          getProfile);
router.put('/profile',          saveProfile);

// Run full analysis across all platforms
router.get('/analyze',          analyze);

// Snapshot history for chart data
router.get('/history',          getHistory);

// Granular cert update
router.put('/certifications',   updateCertifications);

module.exports = router;
