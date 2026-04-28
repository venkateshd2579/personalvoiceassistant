/**
 * Summary Routes
 */
const express = require("express");
const router = express.Router();
const { createSummary, getSummary } = require("../controllers/summaryController");
const { authenticate } = require("../middlewares/auth");

router.post("/", authenticate, createSummary);
router.get("/:conversationId", authenticate, getSummary);

module.exports = router;
