const authenticate = require('./auth');

module.exports = function requireAdmin(req, res, next) {
  return authenticate(req, res, () => {
    const role = String(req.user.role || '').toLowerCase();
    if (!['admin', 'superadmin', 'super admin'].includes(role)) {
      return res.status(403).json({ message: 'Administrator access required.' });
    }
    return next();
  });
};
