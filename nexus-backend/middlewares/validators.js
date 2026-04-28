/**
 * Input Validation Middleware
 */

const { body, param, query, validationResult } = require("express-validator");

// Handle validation errors
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// Auth validators
const registerValidator = [
  body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and a number"),
  body("name").optional().trim().isLength({ max: 100 }).withMessage("Name too long"),
  validate,
];

const loginValidator = [
  body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
  body("password").notEmpty().withMessage("Password required"),
  validate,
];

// Chat validators
const chatValidator = [
  body("message").notEmpty().trim().isLength({ max: 10000 }).withMessage("Message required (max 10000 chars)"),
  body("conversationId").optional().isMongoId().withMessage("Invalid conversation ID"),
  validate,
];

// Settings validators
const settingsValidator = [
  body("ai.temperature").optional().isFloat({ min: 0, max: 2 }).withMessage("Temperature must be 0-2"),
  body("ai.maxTokens").optional().isInt({ min: 256, max: 4096 }).withMessage("Max tokens must be 256-4096"),
  body("ai.model")
    .optional()
    .isIn(["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "claude-3-5-sonnet-20241022", "claude-opus-4-5"])
    .withMessage("Invalid model"),
  body("ui.theme").optional().isIn(["dark", "light", "system"]).withMessage("Invalid theme"),
  validate,
];

// ID param validator
const idValidator = [param("id").isMongoId().withMessage("Invalid ID format"), validate];

module.exports = {
  registerValidator,
  loginValidator,
  chatValidator,
  settingsValidator,
  idValidator,
  validate,
};
