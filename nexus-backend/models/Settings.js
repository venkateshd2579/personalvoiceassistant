/**
 * Settings Model — NEXUS User Preferences
 */

const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    voice: {
      enabled: { type: Boolean, default: true },
      language: { type: String, default: "en" },
      autoTranscribe: { type: Boolean, default: true },
      inputDevice: { type: String, default: "default" },
    },
    ai: {
      model: {
        type: String,
        enum: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "claude-3-5-sonnet-20241022", "claude-opus-4-5"],
        default: "gpt-4o",
      },
      temperature: {
        type: Number,
        min: 0,
        max: 2,
        default: 0.7,
      },
      maxTokens: {
        type: Number,
        min: 256,
        max: 4096,
        default: 1024,
      },
      systemPrompt: {
        type: String,
        default:
          "You are NEXUS, an advanced executive intelligence assistant. Be concise, precise, and insightful. Provide actionable intelligence.",
        maxlength: 2000,
      },
      streamResponses: { type: Boolean, default: true },
      contextWindowSize: { type: Number, default: 20 },
    },
    ui: {
      theme: {
        type: String,
        enum: ["dark", "light", "system"],
        default: "dark",
      },
      accentColor: { type: String, default: "#00f5ff" },
      fontSize: {
        type: String,
        enum: ["sm", "md", "lg"],
        default: "md",
      },
      animations: { type: Boolean, default: true },
      soundFeedback: { type: Boolean, default: true },
    },
    notifications: {
      summaryOnComplete: { type: Boolean, default: true },
      emailDigest: { type: Boolean, default: false },
    },
    privacy: {
      saveHistory: { type: Boolean, default: true },
      analyticsOptIn: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

// ─── Static: Get or create defaults ──────────────────────────────────────────
settingsSchema.statics.getOrCreate = async function (userId) {
  let settings = await this.findOne({ userId });
  if (!settings) {
    settings = await this.create({ userId });
  }
  return settings;
};

module.exports = mongoose.model("Settings", settingsSchema);
