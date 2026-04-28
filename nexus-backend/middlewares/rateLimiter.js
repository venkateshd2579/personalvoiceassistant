/**
 * Rate Limiter — NEXUS API Protection
 */

const rateLimit = require("express-rate-limit");
const logger = require("../utils/logger");

const rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded: ${req.ip} → ${req.originalUrl}`);
    res.status(429).json({
      success: false,
      message: "Too many requests. Please slow down.",
      retryAfter: Math.ceil(req.rateLimit.resetTime / 1000),
    });
  },
});

// Stricter limit for auth routes
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  handler: (req, res) => {
    logger.warn(`Auth rate limit exceeded: ${req.ip}`);
    res.status(429).json({
      success: false,
      message: "Too many login attempts. Try again later.",
    });
  },
});

// Stricter limit for voice/AI routes (resource-intensive)
const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "AI rate limit reached. Please wait before sending more requests.",
    });
  },
});

module.exports = { rateLimiter, authRateLimiter, aiRateLimiter };
