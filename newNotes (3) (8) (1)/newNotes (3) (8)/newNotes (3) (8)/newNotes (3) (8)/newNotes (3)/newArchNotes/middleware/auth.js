const jwt = require("jsonwebtoken"); // Import jsonwebtoken package
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret'; // Use environment variable or fallback
// Middleware to authenticate JWT tokens
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "Unauthorized" });

  jwt.verify(token, JWT_SECRET, (err, decodedToken) => {
    if (err) return res.status(403).json({ msg: "Forbidden" });

    req.user = decodedToken;
    next();
  });
};
// Export the middleware function
module.exports = authenticateToken;


