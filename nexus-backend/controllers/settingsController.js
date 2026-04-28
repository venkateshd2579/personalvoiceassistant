/**
 * Settings Controller — NEXUS Configuration Management
 */

const Settings = require("../models/Settings");
const { createError } = require("../utils/errorHandler");

/**
 * GET /api/settings
 */
const getSettings = async (req, res, next) => {
  try {
    const settings = await Settings.getOrCreate(req.userId);
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/settings
 * Deep merge update — only update provided fields
 */
const updateSettings = async (req, res, next) => {
  try {
    const updates = req.body;

    // Prevent userId from being overwritten
    delete updates.userId;
    delete updates._id;

    const settings = await Settings.findOneAndUpdate(
      { userId: req.userId },
      { $set: flattenObject(updates) },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/settings/reset
 * Reset settings to defaults
 */
const resetSettings = async (req, res, next) => {
  try {
    await Settings.deleteOne({ userId: req.userId });
    const settings = await Settings.create({ userId: req.userId });
    res.json({ success: true, settings, message: "Settings reset to defaults" });
  } catch (err) {
    next(err);
  }
};

// ─── Helper: Flatten nested object for $set ───────────────────────────────────
// Converts { ai: { model: "gpt-4o" } } → { "ai.model": "gpt-4o" }
const flattenObject = (obj, prefix = "") => {
  return Object.keys(obj).reduce((acc, key) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof obj[key] === "object" && obj[key] !== null && !Array.isArray(obj[key])) {
      Object.assign(acc, flattenObject(obj[key], fullKey));
    } else {
      acc[fullKey] = obj[key];
    }
    return acc;
  }, {});
};

module.exports = { getSettings, updateSettings, resetSettings };
