const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: String, location: String, resultsCount: Number,
  searchedAt: { type: Date, default: Date.now },
});
module.exports = mongoose.model('SearchHistory', s);
