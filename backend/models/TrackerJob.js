const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  jobId: String, title: String, company: String,
  location: String, salaryINR: Number, score: Number,
  status: { type: String, enum: ['applied','accepted','rejected'], default: 'applied' },
  appliedAt: { type: Date, default: Date.now },
  notes: { type: String, default: '' },
}, { timestamps: true });
module.exports = mongoose.model('TrackerJob', s);
