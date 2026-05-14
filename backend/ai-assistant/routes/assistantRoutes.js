/**
 * AI Assistant Routes — /api/assistant/chat
 *
 * Adds one new endpoint without touching the existing
 * /api/assistant/stream or /api/assistant/message routes.
 *
 * The existing assistant.js route file continues to own
 * /stream, /message, /history, and DELETE /history.
 * This module only adds /chat.
 */

const express = require('express');
const router  = express.Router();
const auth    = require('../../middleware/auth');
const { chat } = require('../controllers/assistantController');

// POST /api/assistant/chat  — JSON request/response (non-streaming)
router.post('/chat', auth, chat);

module.exports = router;
