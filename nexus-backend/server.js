/**
 * NEXUS — Executive Intelligence System
 * Main Server Entry Point
 */

require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");

const connectDB = require("./config/database");
const { initializeSocket } = require("./services/socketService");
const { rateLimiter } = require("./middlewares/rateLimiter");
const logger = require("./utils/logger");

// Route imports
const authRoutes = require("./routes/auth");
const voiceRoutes = require("./routes/voice");
const chatRoutes = require("./routes/chat");
const historyRoutes = require("./routes/history");
const summaryRoutes = require("./routes/summary");
const settingsRoutes = require("./routes/settings");

const app = express();
const server = http.createServer(app);

// ─── Connect to Database ──────────────────────────────────────────────────────
connectDB();

// ─── Initialize WebSocket ─────────────────────────────────────────────────────
const io = initializeSocket(server);

// Make io accessible throughout the app
app.set("io", io);

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── General Middleware ───────────────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
app.use("/api/", rateLimiter);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "NEXUS Executive Intelligence System",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/summary", summaryRoutes);
app.use("/api/settings", settingsRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  logger.info(`🚀 NEXUS Backend online — Port ${PORT}`);
  logger.info(`🌍 Environment: ${process.env.NODE_ENV}`);
  logger.info(`⚡ WebSocket ready`);
});

module.exports = { app, server };
