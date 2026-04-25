const mongoose = require('mongoose');
const s = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true, index: true },
  email: String,
  displayName: String,
  photoURL: String,
  resumeText: { type: String, default: '' },
  resumeKeywords: [String],
  resumeAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
  resumeUploadedAt: { type: Date, default: null },
  preferences: {
    roles: [String],
    locations: [String],
    language: { type: String, default: 'en' },
    darkMode: { type: Boolean, default: true },
    notifications: { type: Boolean, default: true },
  },
  // ── User-provided AI API keys (stored in plaintext — keys are non-secret per OpenAI ToS) ──
  aiKeys: {
    openaiKey:   { type: String, default: '' },   // sk-...
    geminiKey:   { type: String, default: '' },   // AI...
    activeModel: { type: String, enum: ['platform', 'openai', 'gemini'], default: 'platform' },
  },
}, { timestamps: true });

module.exports = mongoose.model('User', s);
