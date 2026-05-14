const mongoose = require('mongoose');

const atsSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  resumeFilename: { type: String, default: '' },
  jobDescriptionSnippet: { type: String, default: '' }, // first 300 chars
  atsScore: { type: Number, default: 0 },
  keywordMatchPercentage: { type: Number, default: 0 },
  matchedKeywords: [String],
  missingKeywords: [String],
  missingSections: [String],
  suggestions: [String],
  analyzedAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('ATSAnalysis', atsSchema);
