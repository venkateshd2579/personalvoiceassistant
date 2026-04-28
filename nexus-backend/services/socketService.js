/**
 * NEXUS Real-Time Engine — Socket.io Service
 * Powers: live transcripts, AI streaming, status updates
 */

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const logger = require("../utils/logger");

// Track active sessions: userId → Set<socketId>
const activeSessions = new Map();

const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      credentials: true,
      methods: ["GET", "POST"],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ["websocket", "polling"],
  });

  // ─── JWT Authentication for WebSockets ─────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error("Authentication required"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userEmail = decoded.email;
      next();
    } catch (err) {
      logger.warn(`Socket auth failed: ${err.message}`);
      next(new Error("Invalid token"));
    }
  });

  // ─── Connection Handler ─────────────────────────────────────────────────────
  io.on("connection", (socket) => {
    const { userId } = socket;
    logger.info(`Socket connected: ${socket.id} | User: ${userId}`);

    // Track session
    if (!activeSessions.has(userId)) activeSessions.set(userId, new Set());
    activeSessions.get(userId).add(socket.id);

    // Join user's private room
    socket.join(`user:${userId}`);

    // Emit connection confirmation
    socket.emit("system:connected", {
      socketId: socket.id,
      message: "NEXUS real-time engine online",
      timestamp: new Date().toISOString(),
    });

    // ─── Voice Events ─────────────────────────────────────────────────────────

    socket.on("voice:start", (data) => {
      logger.debug(`Voice started: ${userId}`);
      // Broadcast to all user's tabs
      io.to(`user:${userId}`).emit("status:update", {
        status: "listening",
        message: "Listening...",
        timestamp: Date.now(),
      });
    });

    socket.on("voice:stop", (data) => {
      io.to(`user:${userId}`).emit("status:update", {
        status: "processing",
        message: "Processing audio...",
        timestamp: Date.now(),
      });
    });

    // ─── Disconnect Handler ───────────────────────────────────────────────────
    socket.on("disconnect", (reason) => {
      logger.info(`Socket disconnected: ${socket.id} | Reason: ${reason}`);
      const sessions = activeSessions.get(userId);
      if (sessions) {
        sessions.delete(socket.id);
        if (sessions.size === 0) activeSessions.delete(userId);
      }
    });

    socket.on("error", (err) => {
      logger.error(`Socket error [${socket.id}]: ${err.message}`);
    });
  });

  return io;
};

// ─── Emit helpers used by controllers ────────────────────────────────────────

/**
 * Emit a transcript update to a user
 */
const emitTranscript = (io, userId, data) => {
  io.to(`user:${userId}`).emit("voice:transcript", {
    text: data.text,
    isFinal: data.isFinal || false,
    timestamp: Date.now(),
  });
};

/**
 * Stream AI response chunk-by-chunk (token streaming)
 */
const emitAIChunk = (io, userId, data) => {
  io.to(`user:${userId}`).emit("ai:response_chunk", {
    chunk: data.chunk,
    conversationId: data.conversationId,
    timestamp: Date.now(),
  });
};

/**
 * Emit AI completion signal
 */
const emitAIComplete = (io, userId, data) => {
  io.to(`user:${userId}`).emit("ai:complete", {
    conversationId: data.conversationId,
    fullResponse: data.fullResponse,
    tokenCount: data.tokenCount || 0,
    timestamp: Date.now(),
  });
};

/**
 * Emit status update
 */
const emitStatus = (io, userId, status, message) => {
  io.to(`user:${userId}`).emit("status:update", { status, message, timestamp: Date.now() });
};

/**
 * Emit summary complete
 */
const emitSummary = (io, userId, summary) => {
  io.to(`user:${userId}`).emit("summary:complete", { summary, timestamp: Date.now() });
};

/**
 * Get active session count for a user
 */
const getActiveSessionCount = (userId) => {
  return activeSessions.get(userId)?.size || 0;
};

module.exports = {
  initializeSocket,
  emitTranscript,
  emitAIChunk,
  emitAIComplete,
  emitStatus,
  emitSummary,
  getActiveSessionCount,
};
