const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true },
  jobsSaved: { type: Number, default: 0 },
  jobsApplied: { type: Number, default: 0 },
  avgMatchScore: { type: Number, default: 0 },
  profileStrength: { type: Number, default: 0 },
  remoteJobsAvailable: { type: Number, default: 0 },
  marketDemandIndex: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});
module.exports = mongoose.model('Analytics', s);
