const express = require('express');
const router  = express.Router();
const auth    = require('../../middleware/auth');
const { analyze, getHistory } = require('../controllers/atsController');

router.use(auth);
router.post('/analyze',  analyze);
router.get('/history',   getHistory);

module.exports = router;
