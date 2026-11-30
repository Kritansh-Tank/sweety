const db = require('../db');
const { cacheGet, cacheSet, reportKey } = require('../db/redis');

const CACHE_TTL = 300; // 5 minutes

/**
 * GET /api/reports?type=daily|month_to_date|monthly&date=YYYY-MM-DD
 */
async function getReport(req, res, next) {
  try {
    const userId = req.reportUserId || req.user.userId; // doctor proxy or self
    const { type, date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Please provide a date in YYYY-MM-DD format.' });
    }

    const selected = new Date(date);
    if (isNaN(selected.getTime())) {
      return res.status(400).json({ error: 'Invalid date.' });
    }

    // ── Cache lookup ──────────────────────────────────────────────────────────
    const key = reportKey(userId, type, date);
    const cached = await cacheGet(key);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    let startDate, endDate, label;

    switch (type) {
      case 'daily': {
        startDate = date;
        endDate   = date;
        label     = formatLabel(date);
        break;
      }
      case 'month_to_date': {
        startDate = `${date.slice(0, 7)}-01`;
        endDate   = date;
        label     = `${formatLabel(startDate)} – ${formatLabel(endDate)}`;
        break;
      }
      case 'monthly': {
        // Whole previous month
        const d = new Date(selected.getFullYear(), selected.getMonth() - 1, 1);
        const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        startDate = toDateStr(d);
        endDate   = toDateStr(lastDay);
        label     = `${formatLabel(startDate)} – ${formatLabel(endDate)}`;
        break;
      }
      default:
        return res.status(400).json({ error: 'Invalid report type. Use daily, month_to_date, or monthly.' });
    }

    const readingsRes = await db.query(
      `SELECT id, date, slot, value
       FROM readings
       WHERE user_id = $1 AND date BETWEEN $2 AND $3
       ORDER BY date ASC, slot ASC`,
      [userId, startDate, endDate]
    );

    const readings = readingsRes.rows;

    const SLOT_LABELS = {
      morning_fasting:  'Morning (fasting)',
      after_breakfast:  'After breakfast',
      after_lunch:      'After lunch',
      after_dinner:     'After dinner',
    };

    let payload;
    if (readings.length === 0) {
      payload = { type, label, startDate, endDate, summary: null, readings: [] };
    } else {
      const values = readings.map((r) => r.value);
      payload = {
        type, label, startDate, endDate,
        summary: {
          highest: Math.max(...values),
          lowest:  Math.min(...values),
          average: parseFloat((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)),
          count:   readings.length,
        },
        readings: readings.map((r) => ({
          id:        r.id,
          date:      r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date,
          slot:      r.slot,
          slotLabel: SLOT_LABELS[r.slot] || r.slot,
          value:     r.value,
        })),
      };
    }

    // Store in cache (5 min TTL) – silently skipped if Redis unavailable
    await cacheSet(key, JSON.stringify(payload), CACHE_TTL);

    res.json(payload);
  } catch (err) {
    next(err);
  }
}

function toDateStr(d) {
  return d.toISOString().split('T')[0];
}

function formatLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

module.exports = { getReport };

