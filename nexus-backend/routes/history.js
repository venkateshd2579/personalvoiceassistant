/**
 * History Routes
 */
const express = require("express");
const router = express.Router();
const {
  getHistory,
  getHistoryItem,
  deleteHistoryItem,
  archiveHistoryItem,
  updateTags,
  getStats,
} = require("../controllers/historyController");
const { authenticate } = require("../middlewares/auth");
const { idValidator } = require("../middlewares/validators");

router.get("/", authenticate, getHistory);
router.get("/stats", authenticate, getStats);
router.get("/:id", authenticate, idValidator, getHistoryItem);
router.delete("/:id", authenticate, idValidator, deleteHistoryItem);
router.put("/:id/archive", authenticate, idValidator, archiveHistoryItem);
router.put("/:id/tags", authenticate, idValidator, updateTags);

module.exports = router;
