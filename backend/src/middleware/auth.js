const jwt = require('jsonwebtoken');

function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Login required. No token was provided.' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'development-secret');
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Session expired or token is invalid. Please login again.' });
  }
}

module.exports = { protect };
