const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  jobId: { type: String, required: true },
  title: String, company: String, location: String,
  salaryRaw: String, salaryINR: Number,
  description: String, applyUrl: String,
  source: { type: String, enum: ['adzuna','jsearch'] },
  score: { type: Number, default: 0 },
}, { timestamps: true });
s.index({ userId: 1, jobId: 1 }, { unique: true });
module.exports = mongoose.model('SavedJob', s);
