/**
 * Settings Routes
 */
const express = require("express");
const router = express.Router();
const { getSettings, updateSettings, resetSettings } = require("../controllers/settingsController");
const { authenticate } = require("../middlewares/auth");
const { settingsValidator } = require("../middlewares/validators");

router.get("/", authenticate, getSettings);
router.put("/", authenticate, settingsValidator, updateSettings);
router.delete("/reset", authenticate, resetSettings);

module.exports = router;
