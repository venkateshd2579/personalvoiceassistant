/**
 * Auth Controller — NEXUS Identity Management
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Settings = require("../models/Settings");
const logger = require("../utils/logger");
const { createError } = require("../utils/errorHandler");

const signToken = (userId, email) => {
  return jwt.sign({ id: userId, email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(createError(409, "Email already registered"));
    }

    const user = await User.create({ email, password, name });

    // Initialize default settings for new user
    await Settings.create({ userId: user._id });

    const token = signToken(user._id, user.email);

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return next(createError(401, "Invalid credentials"));
    }

    if (!user.isActive) {
      return next(createError(403, "Account deactivated. Contact support."));
    }

    // Update login metadata
    user.lastLogin = new Date();
    user.loginCount += 1;
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id, user.email);

    logger.info(`User logged in: ${email}`);

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return next(createError(404, "User not found"));

    res.json({ success: true, user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/auth/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId).select("+password");

    if (!(await user.comparePassword(currentPassword))) {
      return next(createError(400, "Current password is incorrect"));
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, changePassword };
