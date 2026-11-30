const db = require('../db');

/**
 * GET /api/reports?type=daily|month_to_date|monthly&date=YYYY-MM-DD
 */
async function getReport(req, res, next) {
  try {
    const userId = req.user.userId;
    const { type, date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Please provide a date in YYYY-MM-DD format.' });
    }

    const selected = new Date(date);
    if (isNaN(selected.getTime())) {
      return res.status(400).json({ error: 'Invalid date.' });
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

    if (readings.length === 0) {
      return res.json({
        type,
        label,
        startDate,
        endDate,
        summary: null,
        readings: [],
      });
    }

    const values = readings.map((r) => r.value);
    const highest = Math.max(...values);
    const lowest  = Math.min(...values);
    const average = parseFloat((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));

    const SLOT_LABELS = {
      morning_fasting:  'Morning (fasting)',
      after_breakfast:  'After breakfast',
      after_lunch:      'After lunch',
      after_dinner:     'After dinner',
    };

    res.json({
      type,
      label,
      startDate,
      endDate,
      summary: { highest, lowest, average, count: readings.length },
      readings: readings.map((r) => ({
        id:        r.id,
        date:      r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date,
        slot:      r.slot,
        slotLabel: SLOT_LABELS[r.slot] || r.slot,
        value:     r.value,
      })),
    });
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

