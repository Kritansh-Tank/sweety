const express = require('express');
const { getReport } = require('../controllers/reportsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', getReport);

module.exports = router;

