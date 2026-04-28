/**
 * Conversation Model — NEXUS Cognitive Repository
 */

const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    tokenCount: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true, _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: "New Conversation",
      maxlength: 200,
    },
    messages: [messageSchema],
    transcript: {
      type: String,
      default: "",
    },
    summary: {
      short: { type: String, default: "" },
      keyInsights: [{ type: String }],
      actionItems: [{ type: String }],
      sentiment: {
        type: String,
        enum: ["positive", "neutral", "negative", "mixed"],
        default: "neutral",
      },
    },
    tags: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    duration: {
      type: Number, // in seconds
      default: 0,
    },
    modelUsed: {
      type: String,
      default: "gpt-4o",
    },
    voiceEnabled: {
      type: Boolean,
      default: false,
    },
    totalTokens: {
      type: Number,
      default: 0,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    sessionId: {
      type: String,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes for performance ───────────────────────────────────────────────────
conversationSchema.index({ userId: 1, createdAt: -1 });
conversationSchema.index({ userId: 1, isArchived: 1 });
conversationSchema.index({ userId: 1, tags: 1 });
conversationSchema.index({ sessionId: 1 });

// ─── Virtual: message count ───────────────────────────────────────────────────
conversationSchema.virtual("messageCount").get(function () {
  return this.messages.length;
});

// ─── Method: Add message ──────────────────────────────────────────────────────
conversationSchema.methods.addMessage = function (role, content, metadata = {}) {
  this.messages.push({ role, content, metadata });
  return this;
};

// ─── Method: Get context window (last N messages) ─────────────────────────────
conversationSchema.methods.getContextWindow = function (limit = 20) {
  const msgs = this.messages.slice(-limit);
  return msgs.map((m) => ({ role: m.role, content: m.content }));
};

module.exports = mongoose.model("Conversation", conversationSchema);
