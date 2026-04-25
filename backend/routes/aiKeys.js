/**
 * routes/aiKeys.js
 * Manage user-owned AI API keys (OpenAI + Gemini)
 */
const r = require('express').Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const OpenAI = require('openai');
const { testGeminiKey } = require('../services/geminiService');

// Mask key for display: sk-proj-ABc...XYZ
function maskKey(key) {
  if (!key || key.length < 12) return '';
  return key.slice(0, 8) + '•'.repeat(Math.min(key.length - 12, 20)) + key.slice(-4);
}

// GET — return masked keys + active model (never return raw keys to frontend)
r.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('aiKeys');
    const aiKeys = user?.aiKeys || {};
    res.json({
      openaiConnected:  !!(aiKeys.openaiKey),
      geminiConnected:  !!(aiKeys.geminiKey),
      openaiKeyMasked:  maskKey(aiKeys.openaiKey),
      geminiKeyMasked:  maskKey(aiKeys.geminiKey),
      activeModel:      aiKeys.activeModel || 'platform',
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /test-openai — validate an OpenAI key without saving it
r.post('/test-openai', auth, async (req, res) => {
  const { key } = req.body;
  if (!key?.trim()) return res.status(400).json({ error: 'key required' });
  try {
    const oai = new OpenAI({ apiKey: key.trim() });
    const resp = await oai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Say "ok"' }],
      max_tokens: 5,
    });
    const reply = resp.choices[0]?.message?.content || '';
    res.json({ valid: true, model: 'gpt-4o-mini', preview: reply });
  } catch (e) {
    const status = e.status || e.response?.status || 500;
    const msg = status === 401 ? 'Invalid API key — check key and try again'
              : status === 429 ? 'Key is valid but has no credits/quota'
              : e.message;
    res.json({ valid: status === 429, quotaExhausted: status === 429, error: msg });
  }
});

// POST /test-gemini — validate a Gemini key without saving it
r.post('/test-gemini', auth, async (req, res) => {
  const { key } = req.body;
  if (!key?.trim()) return res.status(400).json({ error: 'key required' });
  const result = await testGeminiKey(key.trim());
  res.json(result);
});

// POST /save — save one or both keys + active model preference
r.post('/save', auth, async (req, res) => {
  try {
    const { openaiKey, geminiKey, activeModel } = req.body;
    const update = {};
    if (openaiKey !== undefined) update['aiKeys.openaiKey'] = openaiKey.trim();
    if (geminiKey !== undefined) update['aiKeys.geminiKey'] = geminiKey.trim();
    if (activeModel) update['aiKeys.activeModel'] = activeModel;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true, select: 'aiKeys' }
    );
    const aiKeys = user.aiKeys;
    res.json({
      ok: true,
      openaiConnected: !!(aiKeys.openaiKey),
      geminiConnected: !!(aiKeys.geminiKey),
      openaiKeyMasked: maskKey(aiKeys.openaiKey),
      geminiKeyMasked: maskKey(aiKeys.geminiKey),
      activeModel: aiKeys.activeModel,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /openai — remove OpenAI key
r.delete('/openai', auth, async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $set: { 'aiKeys.openaiKey': '', 'aiKeys.activeModel': 'platform' },
  });
  res.json({ ok: true });
});

// DELETE /gemini — remove Gemini key
r.delete('/gemini', auth, async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $set: { 'aiKeys.geminiKey': '', 'aiKeys.activeModel': 'platform' },
  });
  res.json({ ok: true });
});

module.exports = r;
