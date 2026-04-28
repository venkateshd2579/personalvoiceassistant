/**
 * Summary Controller — NEXUS Intelligence Synthesis
 */

const { generateSummary } = require("../services/aiService");
const { emitSummary, emitStatus } = require("../services/socketService");
const Conversation = require("../models/Conversation");
const { createError } = require("../utils/errorHandler");
const logger = require("../utils/logger");

/**
 * POST /api/summary
 * Generate and store a summary for a conversation
 */
const createSummary = async (req, res, next) => {
  const io = req.app.get("io");
  const userId = req.userId;
  const { conversationId } = req.body;

  if (!conversationId) return next(createError(400, "conversationId required"));

  try {
    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId,
    });

    if (!conversation) return next(createError(404, "Conversation not found"));

    const userMessages = conversation.messages.filter((m) => m.role !== "system");
    if (userMessages.length < 2) {
      return next(createError(400, "Not enough messages to summarize"));
    }

    emitStatus(io, userId, "summarizing", "Generating intelligence summary...");

    const summaryData = await generateSummary(conversation);

    // Store summary in conversation
    conversation.summary = {
      short: summaryData.short,
      keyInsights: summaryData.keyInsights,
      actionItems: summaryData.actionItems,
      sentiment: summaryData.sentiment,
    };

    if (summaryData.title && conversation.title === "New Conversation") {
      conversation.title = summaryData.title;
    }

    if (summaryData.tags?.length) {
      const existingTags = new Set(conversation.tags);
      summaryData.tags.forEach((t) => existingTags.add(t));
      conversation.tags = [...existingTags];
    }

    await conversation.save();

    // Emit summary to client via WebSocket
    emitSummary(io, userId, conversation.summary);
    emitStatus(io, userId, "idle", "Summary ready");

    logger.info(`Summary generated for conversation ${conversationId}`);

    res.json({
      success: true,
      summary: conversation.summary,
      title: conversation.title,
      tags: conversation.tags,
    });
  } catch (err) {
    emitStatus(io, userId, "error", "Summary failed");
    next(err);
  }
};

/**
 * GET /api/summary/:conversationId
 * Get existing summary for a conversation
 */
const getSummary = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      userId: req.userId,
    }).select("summary title tags");

    if (!conversation) return next(createError(404, "Conversation not found"));

    res.json({
      success: true,
      summary: conversation.summary,
      title: conversation.title,
      tags: conversation.tags,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createSummary, getSummary };
