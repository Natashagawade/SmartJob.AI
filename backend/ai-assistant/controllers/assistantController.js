/**
 * Assistant Controller
 *
 * Handles POST /api/assistant/chat
 * — simple JSON request/response endpoint (non-streaming).
 *
 * The existing /api/assistant/stream endpoint (real-time SSE) remains
 * untouched. This controller adds a second path for clients that prefer
 * a standard JSON response, and serves as the canonical entry point for
 * the /ai-assistant module structure.
 */

const { generateAssistantResponse } = require('../services/openaiService');
const { getMemory, addMessage }      = require('../utils/conversationMemory');
const AssistantHistory               = require('../../models/AssistantHistory');
const User                           = require('../../models/User');

const FALLBACK_REPLY = 'AI assistant temporarily unavailable. Please try again later.';

/**
 * POST /api/assistant/chat
 * Body: { message: string, conversationHistory?: [{role,content}] }
 */
async function chat(req, res) {
  const t0 = Date.now();
  try {
    const { message, conversationHistory } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ error: 'message is required' });
    }

    const userId = req.user._id.toString();

    // 1. Build conversation context:
    //    Priority → caller-supplied history → in-process memory → DB history
    let history = conversationHistory;
    if (!Array.isArray(history) || history.length === 0) {
      history = getMemory(userId);
    }
    if (history.length === 0) {
      const dbHistory = await AssistantHistory
        .find({ userId })
        .sort({ createdAt: 1 })
        .limit(10)
        .lean();
      history = dbHistory.map(h => ({ role: h.role, content: h.content }));
    }

    // 2. Fetch user context for personalised system prompt
    const user = await User.findById(userId).select('resumeKeywords resumeAnalysis displayName aiKeys').lean();
    const userContext = {
      resumeKeywords: user?.resumeKeywords || [],
      resumeAnalysis: user?.resumeAnalysis || null,
      userName:       user?.displayName    || '',
      savedJobs:      [],
      appliedJobs:    [],
      aiKeys:         user?.aiKeys         || {},
    };

    // 3. Generate response
    const { reply, model, latencyMs } = await generateAssistantResponse(
      message.trim(), history, userContext
    );

    // 4. Update in-process memory
    addMessage(userId, 'user',      message.trim());
    addMessage(userId, 'assistant', reply);

    // 5. Persist to DB (fire-and-forget)
    AssistantHistory.create([
      { userId, role: 'user',      content: message.trim() },
      { userId, role: 'assistant', content: reply },
    ]).catch(e => console.error('[AI-Assistant] DB persist error:', e.message));

    // 6. Log request metadata
    console.log(`[AI-Assistant] user=${userId} model=${model} latency=${latencyMs}ms query="${message.slice(0,60)}"`);

    res.json({ reply, model, latencyMs });
  } catch (err) {
    const latencyMs = Date.now() - t0;
    console.error(`[AI-Assistant] Error after ${latencyMs}ms:`, err.message);

    // Specific error messages
    if (err.message?.includes('OPENAI_API_KEY')) {
      return res.status(503).json({ reply: FALLBACK_REPLY, error: 'API key not configured' });
    }
    if (err.status === 429) {
      return res.status(429).json({ reply: FALLBACK_REPLY, error: 'Rate limit exceeded' });
    }
    res.status(500).json({ reply: FALLBACK_REPLY, error: err.message });
  }
}

module.exports = { chat };
