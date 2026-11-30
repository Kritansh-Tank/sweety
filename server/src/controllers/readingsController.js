const db = require('../db');
const { invalidateReportCache } = require('../db/redis');

const SLOT_LABELS = {
  morning_fasting:  'Morning (fasting)',
  after_breakfast:  'After breakfast',
  after_lunch:      'After lunch',
  after_dinner:     'After dinner',
};

const SLOT_KEYS = Object.keys(SLOT_LABELS);

/** GET /api/readings?page=1&limit=20 */
async function getReadings(req, res, next) {
  try {
    const userId = req.user.userId;
    const page  = Math.max(1, parseInt(req.query.page, 10)  || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 20);
    const offset = (page - 1) * limit;

    const [dataRes, countRes] = await Promise.all([
      db.query(
        `SELECT id, date, slot, value, created_at, updated_at
         FROM readings
         WHERE user_id = $1
         ORDER BY date DESC, slot ASC
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
      ),
      db.query('SELECT COUNT(*) FROM readings WHERE user_id = $1', [userId]),
    ]);

    const total = parseInt(countRes.rows[0].count, 10);

    res.json({
      data: dataRes.rows.map(formatReading),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

/** POST /api/readings */
async function createReading(req, res, next) {
  try {
    const userId = req.user.userId;
    const { date, slot, value } = req.body;

    const validationError = await validateBusinessRules(userId, date, slot, null);
    if (validationError) {
      return res.status(422).json({ error: validationError });
    }

    const result = await db.query(
      `INSERT INTO readings (user_id, date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, date, slot, value, created_at, updated_at`,
      [userId, date, slot, value]
    );
    await invalidateReportCache(userId);
    res.status(201).json(formatReading(result.rows[0]));
  } catch (err) {
    if (err.code === '23505') {
      // unique constraint – slot already taken
      return res.status(409).json({ error: `You already have a ${SLOT_LABELS[req.body.slot] || req.body.slot} reading for this date.` });
    }
    next(err);
  }
}

/** PUT /api/readings/:id */
async function updateReading(req, res, next) {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { date, slot, value } = req.body;

    // Ownership check
    const existing = await db.query(
      'SELECT * FROM readings WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const validationError = await validateBusinessRules(userId, date, slot, parseInt(id, 10));
    if (validationError) {
      return res.status(422).json({ error: validationError });
    }

    const result = await db.query(
      `UPDATE readings
       SET date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, date, slot, value, created_at, updated_at`,
      [date, slot, value, id, userId]
    );
    await invalidateReportCache(userId);
    res.json(formatReading(result.rows[0]));
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: `You already have a ${SLOT_LABELS[req.body.slot] || req.body.slot} reading for this date.` });
    }
    next(err);
  }
}

/** DELETE /api/readings/:id */
async function deleteReading(req, res, next) {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const result = await db.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }
    await invalidateReportCache(userId);
    res.json({ message: 'Reading deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatReading(row) {
  return {
    id:         row.id,
    date:       row.date instanceof Date ? row.date.toISOString().split('T')[0] : row.date,
    slot:       row.slot,
    slotLabel:  SLOT_LABELS[row.slot] || row.slot,
    value:      row.value,
    createdAt:  row.created_at,
    updatedAt:  row.updated_at,
  };
}

/**
 * Checks all business rules (excluding format validation, which express-validator handles).
 * Pass excludeId when updating so that the current record isn't counted against itself.
 */
async function validateBusinessRules(userId, date, slot, excludeId) {
  // 1. Date not in future
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const readingDate = new Date(date);
  if (readingDate > today) {
    return 'Date cannot be in the future.';
  }

  // 2. Max 4 readings per day
  const countRes = await db.query(
    `SELECT COUNT(*) FROM readings WHERE user_id = $1 AND date = $2${excludeId ? ' AND id != $3' : ''}`,
    excludeId ? [userId, date, excludeId] : [userId, date]
  );
  const dayCount = parseInt(countRes.rows[0].count, 10);
  if (dayCount >= 4) {
    return 'You can add only 4 readings per day.';
  }

  // 3. One reading per slot per day
  const slotRes = await db.query(
    `SELECT id FROM readings WHERE user_id = $1 AND date = $2 AND slot = $3${excludeId ? ' AND id != $4' : ''}`,
    excludeId ? [userId, date, slot, excludeId] : [userId, date, slot]
  );
  if (slotRes.rows.length > 0) {
    return `You already have a ${SLOT_LABELS[slot] || slot} reading for this date.`;
  }

  return null;
}

module.exports = { getReadings, createReading, updateReading, deleteReading };

