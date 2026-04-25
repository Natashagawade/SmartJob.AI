const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: String, location: String, email: String,
  isActive: { type: Boolean, default: true },
  lastTriggered: Date,
}, { timestamps: true });
module.exports = mongoose.model('JobAlert', s);
