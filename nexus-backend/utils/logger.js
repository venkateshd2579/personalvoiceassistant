/**
 * Logger Utility — NEXUS System Logs
 */

const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const colors = {
  error: "\x1b[31m",
  warn: "\x1b[33m",
  info: "\x1b[36m",
  debug: "\x1b[90m",
  reset: "\x1b[0m",
};

const currentLevel = process.env.NODE_ENV === "production" ? "info" : "debug";

const log = (level, message, meta = {}) => {
  if (levels[level] > levels[currentLevel]) return;

  const timestamp = new Date().toISOString();
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  const color = colors[level] || "";

  console.log(`${color}[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}${colors.reset}`);
};

const logger = {
  error: (msg, meta) => log("error", msg, meta),
  warn: (msg, meta) => log("warn", msg, meta),
  info: (msg, meta) => log("info", msg, meta),
  debug: (msg, meta) => log("debug", msg, meta),
};

module.exports = logger;
