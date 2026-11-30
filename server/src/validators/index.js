const { body } = require('express-validator');

const VALID_SLOTS = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

const registerValidators = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ max: 100 }).withMessage('Name must be at most 100 characters.'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
];

const loginValidators = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required.'),
];

const readingValidators = [
  body('date')
    .notEmpty().withMessage('Date is required.')
    .isISO8601({ strict: true }).withMessage('Date must be a valid date (YYYY-MM-DD).'),
  body('slot')
    .notEmpty().withMessage('Slot is required.')
    .isIn(VALID_SLOTS).withMessage(`Slot must be one of: ${VALID_SLOTS.join(', ')}.`),
  body('value')
    .notEmpty().withMessage('Please enter a glucose value.')
    .isInt({ min: 40, max: 600 }).withMessage('Value must be between 40 and 600 mg/dl.'),
];

module.exports = { registerValidators, loginValidators, readingValidators };

