/**
 * Voice Controller — Audio Transcription Pipeline
 */

const multer = require("multer");
const { transcribeAudio } = require("../services/aiService");
const { emitTranscript, emitStatus } = require("../services/socketService");
const Conversation = require("../models/Conversation");
const logger = require("../utils/logger");
const { createError } = require("../utils/errorHandler");

// Memory storage — don't write audio to disk
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB (Whisper limit)
  fileFilter: (req, file, cb) => {
    const allowed = ["audio/webm", "audio/mp4", "audio/wav", "audio/mpeg", "audio/ogg", "audio/m4a"];
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("Invalid audio format"), false);
    }
  },
}).single("audio");

/**
 * POST /api/voice/transcribe
 * Accepts audio blob → returns transcript
 */
const transcribe = async (req, res, next) => {
  const io = req.app.get("io");
  const userId = req.userId;

  // Handle multer upload
  upload(req, res, async (uploadErr) => {
    if (uploadErr) {
      return next(createError(400, uploadErr.message || "Audio upload failed"));
    }

    if (!req.file) {
      return next(createError(400, "No audio file provided"));
    }

    try {
      // Emit processing status
      emitStatus(io, userId, "processing", "Transcribing audio...");

      const { language, conversationId } = req.body;

      const result = await transcribeAudio(req.file.buffer, {
        language: language || "en",
        mimeType: req.file.mimetype,
      });

      // Emit real-time transcript
      emitTranscript(io, userId, {
        text: result.text,
        isFinal: true,
      });

      // If linked to a conversation, store transcript
      if (conversationId) {
        await Conversation.findOneAndUpdate(
          { _id: conversationId, userId },
          { $set: { transcript: result.text } },
          { new: true }
        );
      }

      emitStatus(io, userId, "idle", "Transcription complete");

      logger.info(`Transcribed ${result.duration?.toFixed(1)}s audio for user ${userId}`);

      res.json({
        success: true,
        transcript: result.text,
        language: result.language,
        duration: result.duration,
        wordCount: result.text.split(" ").length,
      });
    } catch (err) {
      emitStatus(io, userId, "error", "Transcription failed");
      next(err);
    }
  });
};

module.exports = { transcribe };
