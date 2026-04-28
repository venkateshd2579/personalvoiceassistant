/**
 * Chat Routes
 */
const express = require("express");
const router = express.Router();
const { sendMessage, createConversation, getConversation } = require("../controllers/chatController");
const { authenticate } = require("../middlewares/auth");
const { aiRateLimiter } = require("../middlewares/rateLimiter");
const { chatValidator } = require("../middlewares/validators");

router.post("/message", authenticate, aiRateLimiter, chatValidator, sendMessage);
router.post("/conversation", authenticate, createConversation);
router.get("/conversation/:id", authenticate, getConversation);

module.exports = router;
