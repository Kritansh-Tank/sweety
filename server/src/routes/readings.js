const express = require('express');
const { getReadings, createReading, updateReading, deleteReading } = require('../controllers/readingsController');
const { readingValidators } = require('../validators');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/',     getReadings);
router.post('/',    readingValidators, validate, createReading);
router.put('/:id',  readingValidators, validate, updateReading);
router.delete('/:id', deleteReading);

module.exports = router;

