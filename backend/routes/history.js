const r = require('express').Router();
const auth = require('../middleware/auth');
const SearchHistory = require('../models/SearchHistory');

// Get search history (most recent 20)
r.get('/', auth, async (req, res) => {
  try {
    const history = await SearchHistory.find({ userId: req.user._id })
      .sort({ searchedAt: -1 })
      .limit(20);
    res.json(history);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Delete a single history entry
r.delete('/:id', auth, async (req, res) => {
  try {
    await SearchHistory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Clear all history
r.delete('/', auth, async (req, res) => {
  try {
    await SearchHistory.deleteMany({ userId: req.user._id });
    res.json({ success: true, message: 'History cleared' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = r;
