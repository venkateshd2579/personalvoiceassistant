/**
 * Voice Routes
 */
const express = require("express");
const router = express.Router();
const { transcribe } = require("../controllers/voiceController");
const { authenticate } = require("../middlewares/auth");
const { aiRateLimiter } = require("../middlewares/rateLimiter");

router.post("/transcribe", authenticate, aiRateLimiter, transcribe);

module.exports = router;
