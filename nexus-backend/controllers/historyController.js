/**
 * History Controller — NEXUS Cognitive Repository
 */

const Conversation = require("../models/Conversation");
const { createError } = require("../utils/errorHandler");
const logger = require("../utils/logger");

/**
 * GET /api/history
 * List user's conversation history (paginated)
 */
const getHistory = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      tag,
      search,
      archived = "false",
    } = req.query;

    const query = {
      userId: req.userId,
      isArchived: archived === "true",
    };

    if (tag) query.tags = tag.toLowerCase();

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { "summary.short": { $regex: search, $options: "i" } },
        { transcript: { $regex: search, $options: "i" } },
      ];
    }

    const [conversations, total] = await Promise.all([
      Conversation.find(query)
        .select("-messages") // Don't load all messages for list view
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .lean(),
      Conversation.countDocuments(query),
    ]);

    res.json({
      success: true,
      conversations,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/history/:id
 * Get single conversation with full messages
 */
const getHistoryItem = async (req, res, next) => {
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

/**
 * DELETE /api/history/:id
 */
const deleteHistoryItem = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!conversation) return next(createError(404, "Conversation not found"));

    logger.info(`Conversation deleted: ${req.params.id} | User: ${req.userId}`);
    res.json({ success: true, message: "Conversation deleted" });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/history/:id/archive
 */
const archiveHistoryItem = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { isArchived: true },
      { new: true }
    );

    if (!conversation) return next(createError(404, "Conversation not found"));

    res.json({ success: true, message: "Conversation archived", conversation });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/history/:id/tags
 * Update conversation tags
 */
const updateTags = async (req, res, next) => {
  try {
    const { tags } = req.body;
    if (!Array.isArray(tags)) return next(createError(400, "Tags must be an array"));

    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { tags: tags.map((t) => t.toLowerCase().trim()) },
      { new: true }
    );

    if (!conversation) return next(createError(404, "Conversation not found"));

    res.json({ success: true, tags: conversation.tags });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/history/stats
 * Usage analytics for the user
 */
const getStats = async (req, res, next) => {
  try {
    const [total, totalTokens, tagCounts, recentActivity] = await Promise.all([
      Conversation.countDocuments({ userId: req.userId }),
      Conversation.aggregate([
        { $match: { userId: req.userId } },
        { $group: { _id: null, totalTokens: { $sum: "$totalTokens" } } },
      ]),
      Conversation.aggregate([
        { $match: { userId: req.userId } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Conversation.find({ userId: req.userId })
        .select("title createdAt messageCount")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    res.json({
      success: true,
      stats: {
        totalConversations: total,
        totalTokensUsed: totalTokens[0]?.totalTokens || 0,
        topTags: tagCounts.map((t) => ({ tag: t._id, count: t.count })),
        recentActivity,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getHistory,
  getHistoryItem,
  deleteHistoryItem,
  archiveHistoryItem,
  updateTags,
  getStats,
};
