const r = require('express').Router();
const auth = require('../middleware/auth');
const { chat: openaiChat, chatStream: openaiStream, buildSystemMessage } = require('../services/openaiService');
const gemini = require('../services/geminiService');
const AssistantHistory = require('../models/AssistantHistory');
const SavedJob = require('../models/SavedJob');
const TrackerJob = require('../models/TrackerJob');
const User = require('../models/User');

// Build user profile context
async function buildContext(userId) {
  const [saved, applied, user] = await Promise.all([
    SavedJob.find({ userId }).limit(15).sort({ createdAt: -1 }),
    TrackerJob.find({ userId }).limit(15).sort({ appliedAt: -1 }),
    User.findById(userId).select('resumeKeywords resumeAnalysis displayName aiKeys'),
  ]);
  return {
    resumeKeywords:  user?.resumeKeywords || [],
    resumeAnalysis:  user?.resumeAnalysis || null,
    userName:        user?.displayName || '',
    savedJobs:       saved.map(j => ({ title: j.title, company: j.company, score: j.score })),
    appliedJobs:     applied.map(j => ({ title: j.title, company: j.company, status: j.status })),
    aiKeys:          user?.aiKeys || { activeModel: 'platform' },
  };
}

// Prune old messages (keep last N)
async function pruneHistory(userId, limit = 80) {
  const count = await AssistantHistory.countDocuments({ userId });
  if (count > limit) {
    const excess = await AssistantHistory
      .find({ userId }).sort({ createdAt: 1 }).limit(count - limit).select('_id');
    await AssistantHistory.deleteMany({ _id: { $in: excess.map(o => o._id) } });
  }
}

// Decide which model/key to use and stream the response
async function dispatchStream(messages, ctx, res) {
  const { aiKeys } = ctx;
  let model = aiKeys?.activeModel || 'platform';

  // If user has 'platform' selected but they actually saved a key, auto-use it
  if (model === 'platform') {
    if (aiKeys?.geminiKey) model = 'gemini';
    else if (aiKeys?.openaiKey) model = 'openai';
  }

  // Build system prompt (from openaiService)
  const { buildSystemMessage: bsm } = require('../services/openaiService');
  const systemPrompt = bsm(ctx);

  // 1️⃣ User's Gemini key
  if (model === 'gemini' && aiKeys?.geminiKey) {
    const gemini = require('../services/geminiService');
    return gemini.chatStream(messages, systemPrompt, aiKeys.geminiKey, res);
  }

  // 2️⃣ User's OpenAI key
  if (model === 'openai' && aiKeys?.openaiKey) {
    const OpenAI = require('openai');
    const oai = new OpenAI({ apiKey: aiKeys.openaiKey });
    return streamWithClient(oai, messages, systemPrompt, res);
  }

  // 3️⃣ Platform key (default)
  return openaiStream(messages, ctx, res);
}

// Generic streaming with a pre-built OpenAI client
async function streamWithClient(oai, messages, systemPrompt, res) {
  const { smartFallback } = require('../services/openaiService');
  try {
    const stream = await oai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: 3000,
      temperature: 0.3,
      stream: true,
    });
    let fullText = '';
    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || '';
      if (token) {
        fullText += token;
        res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
    res.end();
    return fullText;
  } catch (e) {
    // If user's key fails, fall back to platform
    console.warn('User OpenAI key failed, falling back:', e.message);
    const { chatStream } = require('../services/openaiService');
    return chatStream(messages, {}, res);
  }
}

// ── GET /history ──────────────────────────────────────────────────
r.get('/history', auth, async (req, res) => {
  try {
    const history = await AssistantHistory.find({ userId: req.user._id })
      .sort({ createdAt: 1 }).limit(80);
    res.json(history);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── POST /stream — real-time SSE ─────────────────────────────────
r.post('/stream', auth, async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: 'message required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  try {
    const [ctx, rawHistory] = await Promise.all([
      buildContext(req.user._id),
      AssistantHistory.find({ userId: req.user._id }).sort({ createdAt: 1 }).limit(30),
    ]);

    // Send which model is being used as first event
    const model = ctx.aiKeys?.activeModel || 'platform';
    res.write(`data: ${JSON.stringify({ type: 'model', model })}\n\n`);

    const msgs = [
      ...rawHistory.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: message },
    ];

    await AssistantHistory.create({ userId: req.user._id, role: 'user', content: message });

    const fullText = await dispatchStream(msgs, ctx, res);

    await AssistantHistory.create({
      userId: req.user._id, role: 'assistant', content: fullText,
    });

    pruneHistory(req.user._id).catch(() => {});
  } catch (e) {
    console.error('Assistant stream error:', e);
    try {
      res.write(`data: ${JSON.stringify({ type: 'error', token: '\n\n⚠️ Something went wrong. Please try again.' })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done', full: '' })}\n\n`);
      res.end();
    } catch {}
  }
});

// ── POST /message — non-streaming fallback ────────────────────────
r.post('/message', auth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: 'message required' });

    const [ctx, rawHistory] = await Promise.all([
      buildContext(req.user._id),
      AssistantHistory.find({ userId: req.user._id }).sort({ createdAt: 1 }).limit(30),
    ]);
    const msgs = [
      ...rawHistory.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: message },
    ];
    
    const { aiKeys } = ctx;
    let response;
    let usedModel = aiKeys?.activeModel || 'platform';
    if (usedModel === 'platform') {
      if (aiKeys?.geminiKey) usedModel = 'gemini';
      else if (aiKeys?.openaiKey) usedModel = 'openai';
    }

    if (usedModel === 'gemini' && aiKeys?.geminiKey) {
      const { chat: geminiChatNonStream } = require('../services/geminiService');
      const systemPrompt = buildSystemMessage(ctx);
      response = await geminiChatNonStream(msgs, systemPrompt, aiKeys.geminiKey);
    } else if (usedModel === 'openai' && aiKeys?.openaiKey) {
      const OpenAI = require('openai');
      const oai = new OpenAI({ apiKey: aiKeys.openaiKey });
      const systemPrompt = buildSystemMessage(ctx);
      try {
        const resObj = await oai.chat.completions.create({
          model: 'gpt-4o',
          messages: [{ role: 'system', content: systemPrompt }, ...msgs],
          max_tokens: 3000,
          temperature: 0.3,
        });
        response = { message: resObj.choices[0]?.message?.content || '', model: 'gpt-4o' };
      } catch (e) {
        response = await openaiChat(msgs, ctx);
      }
    } else {
      response = await openaiChat(msgs, ctx);
    }

    await AssistantHistory.create([
      { userId: req.user._id, role: 'user', content: message },
      { userId: req.user._id, role: 'assistant', content: response.message || '' },
    ]);
    pruneHistory(req.user._id).catch(() => {});
    res.json(response);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── DELETE /history ───────────────────────────────────────────────
r.delete('/history', auth, async (req, res) => {
  await AssistantHistory.deleteMany({ userId: req.user._id });
  res.json({ ok: true });
});

module.exports = r;
