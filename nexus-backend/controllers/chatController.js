/**
 * Chat Controller — NEXUS AI Engine
 * Handles message routing, streaming, and conversation management
 */

const { streamChatCompletion } = require("../services/aiService");
const { emitAIChunk, emitAIComplete, emitStatus } = require("../services/socketService");
const Conversation = require("../models/Conversation");
const Settings = require("../models/Settings");
const logger = require("../utils/logger");
const { createError } = require("../utils/errorHandler");
const { v4: uuidv4 } = require("uuid");

/**
 * POST /api/chat/message
 * Main AI chat endpoint with streaming via WebSocket + REST response
 */
const sendMessage = async (req, res, next) => {
  const io = req.app.get("io");
  const userId = req.userId;
  const { message, conversationId, sessionId } = req.body;

  try {
    // Load user settings for AI config
    const settings = await Settings.getOrCreate(userId);
    const aiConfig = settings.ai;

    // Get or create conversation
    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId, userId });
      if (!conversation) return next(createError(404, "Conversation not found"));
    } else {
      conversation = await Conversation.create({
        userId,
        sessionId: sessionId || uuidv4(),
        modelUsed: aiConfig.model,
        messages: [],
      });
    }

    // Add user message to conversation
    conversation.addMessage("user", message);
    await conversation.save();

    // Emit status: AI is thinking
    emitStatus(io, userId, "responding", "NEXUS is responding...");

    // Build context window from conversation history
    const contextMessages = conversation.getContextWindow(aiConfig.contextWindowSize || 20);

    let fullResponse = "";
    let tokenCount = 0;

    // Stream AI response via WebSocket
    await streamChatCompletion(
      contextMessages,
      {
        model: aiConfig.model,
        temperature: aiConfig.temperature,
        maxTokens: aiConfig.maxTokens,
        systemPrompt: aiConfig.systemPrompt,
      },
      // onChunk: emit each token via WS
      (chunk) => {
        fullResponse += chunk;
        emitAIChunk(io, userId, {
          chunk,
          conversationId: conversation._id.toString(),
        });
      },
      // onComplete
      ({ totalTokens }) => {
        tokenCount = totalTokens;
      }
    );

    // Save AI response to conversation
    conversation.addMessage("assistant", fullResponse);
    conversation.totalTokens += tokenCount;

    // Auto-generate title for new conversations
    if (conversation.messages.length <= 3 && conversation.title === "New Conversation") {
      conversation.title = message.slice(0, 60) + (message.length > 60 ? "..." : "");
    }

    await conversation.save();

    // Emit completion signal
    emitAIComplete(io, userId, {
      conversationId: conversation._id.toString(),
      fullResponse,
      tokenCount,
    });

    emitStatus(io, userId, "idle", "Ready");

    logger.info(`Chat message processed | User: ${userId} | Conv: ${conversation._id} | Tokens: ${tokenCount}`);

    res.json({
      success: true,
      response: fullResponse,
      conversationId: conversation._id,
      tokenCount,
      model: aiConfig.model,
    });
  } catch (err) {
    emitStatus(io, userId, "error", "Error processing message");
    next(err);
  }
};

/**
 * POST /api/chat/conversation
 * Create a new conversation
 */
const createConversation = async (req, res, next) => {
  try {
    const { title, sessionId } = req.body;
    const conversation = await Conversation.create({
      userId: req.userId,
      title: title || "New Conversation",
      sessionId: sessionId || uuidv4(),
    });

    res.status(201).json({ success: true, conversation });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/chat/conversation/:id
 * Get a single conversation with all messages
 */
const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!conversation) return next(createError(404, "Conversation not found"));

    res.json({ success: true, conversation });
  } catch (err) {
    next(err);
  }
};

module.exports = { sendMessage, createConversation, getConversation };
