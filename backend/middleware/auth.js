const { verifyToken } = require('../utils/firebase');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split('Bearer ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    const decoded = await verifyToken(token);
    let user = await User.findOne({ firebaseUid: decoded.uid });
    if (!user) user = await User.create({
      firebaseUid: decoded.uid, email: decoded.email,
      displayName: decoded.name || decoded.email?.split('@')[0],
      photoURL: decoded.picture || '',
    });
    req.user = user;
    next();
  } catch { res.status(401).json({ error: 'Unauthorized' }); }
};
