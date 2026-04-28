/**
 * Auth Middleware — JWT Verification
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { createError } = require("../utils/errorHandler");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(createError(401, "Access denied. No token provided."));
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return next(createError(401, "Token expired. Please log in again."));
      }
      return next(createError(401, "Invalid token."));
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user || !user.isActive) {
      return next(createError(401, "User not found or deactivated."));
    }

    req.user = user;
    req.userId = user._id.toString();
    next();
  } catch (err) {
    next(createError(500, "Authentication error."));
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return next(createError(403, "Admin access required."));
  }
  next();
};

module.exports = { authenticate, requireAdmin };
