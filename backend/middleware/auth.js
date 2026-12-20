const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function authenticate(req, res, next) {
  const match = (req.get('Authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ message: 'Authentication required.' });
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(503).json({ message: 'Authentication is not configured.' });
  }
  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);
    const userId = payload.userId || payload.user?.id;
    if (!userId) return res.status(401).json({ message: 'Invalid authentication token.' });
    const user = await User.findById(userId).select('_id name email phone role isVerified');
    if (!user || user.isVerified === false) return res.status(401).json({ message: 'Account is unavailable.' });
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
};
