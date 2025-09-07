const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  // Get token from request headers
  const token =
    req.headers.authorization && req.headers.authorization.split(" ")[1];

  console.log("token " + token);

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Access token is missing" });
  }

  // Verify token
  jwt.verify(token, "mediflow-jwt-secret-key", (err, decoded) => {
    if (err) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid access token" });
    }

    // If token is valid, save decoded data to request object for later use
    req.user = decoded;
    next();
  });
};

const conditionalAuth = (req, res, next) => {
  const skipPaths = ["/login", "/forgot-password"];
  const isResetRoute = req.path.startsWith("/reset/") && req.method === "POST";

  if (skipPaths.includes(req.path) || isResetRoute) {
    next(); // Skip the middleware for these routes
  } else {
    verifyToken(req, res, next); // Apply the middleware to other routes
  }
};

module.exports = { verifyToken, conditionalAuth };