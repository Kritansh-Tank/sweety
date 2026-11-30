const express = require('express');
const { register, login } = require('../controllers/authController');
const { registerValidators, loginValidators } = require('../validators');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.post('/register', registerValidators, validate, register);
router.post('/login',    loginValidators,    validate, login);

module.exports = router;

