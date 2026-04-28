/**
 * Auth Routes
 */
const express = require("express");
const router = express.Router();
const { register, login, getMe, changePassword } = require("../controllers/authController");
const { authenticate } = require("../middlewares/auth");
const { registerValidator, loginValidator } = require("../middlewares/validators");
const { authRateLimiter } = require("../middlewares/rateLimiter");

router.post("/register", authRateLimiter, registerValidator, register);
router.post("/login", authRateLimiter, loginValidator, login);
router.get("/me", authenticate, getMe);
router.put("/change-password", authenticate, changePassword);

module.exports = router;
