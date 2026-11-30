const db  = require('../db');
const { cacheGet, cacheSet, reportKey } = require('../db/redis');

const CACHE_TTL  = 300;
const SLOT_LABELS = {
  morning_fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch:     'After lunch',
  after_dinner:    'After dinner',
};

// ── GET /api/doctor/patients ─────────────────────────────────────────────────
async function getPatients(req, res, next) {
  try {
    const doctorId = req.user.userId;
    const result = await db.query(
      `SELECT u.id, u.name, u.email, dp.created_at AS assigned_at
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
       WHERE dp.doctor_id = $1
       ORDER BY u.name`,
      [doctorId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

// ── POST /api/doctor/patients  { email } ─────────────────────────────────────
async function addPatient(req, res, next) {
  try {
    const doctorId = req.user.userId;
    const { email } = req.body;

    if (!email) return res.status(422).json({ error: 'Patient email is required.' });

    const patientRes = await db.query(
      'SELECT id, name, email, role FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );
    if (patientRes.rows.length === 0)
      return res.status(404).json({ error: 'No user found with that email.' });

    const patient = patientRes.rows[0];
    if (patient.role !== 'patient')
      return res.status(400).json({ error: 'That user is not registered as a patient.' });
    if (patient.id === doctorId)
      return res.status(400).json({ error: 'You cannot add yourself as a patient.' });

    await db.query(
      'INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)',
      [doctorId, patient.id]
    );
    res.status(201).json({ id: patient.id, name: patient.name, email: patient.email });
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'This patient is already assigned to you.' });
    next(err);
  }
}

// ── DELETE /api/doctor/patients/:patientId ───────────────────────────────────
async function removePatient(req, res, next) {
  try {
    const doctorId  = req.user.userId;
    const patientId = parseInt(req.params.patientId, 10);

    const result = await db.query(
      'DELETE FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2 RETURNING id',
      [doctorId, patientId]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Patient not found in your list.' });

    res.json({ message: 'Patient removed.' });
  } catch (err) { next(err); }
}

// ── GET /api/doctor/patients/:patientId/reports?type=&date= ─────────────────
async function getPatientReport(req, res, next) {
  try {
    const doctorId  = req.user.userId;
    const patientId = parseInt(req.params.patientId, 10);

    // Verify assignment
    const check = await db.query(
      'SELECT id FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2',
      [doctorId, patientId]
    );
    if (check.rows.length === 0)
      return res.status(403).json({ error: 'You are not authorised to view this patient\'s reports.' });

    const { type, date } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date))
      return res.status(400).json({ error: 'Please provide a date in YYYY-MM-DD format.' });

    // Cache check (shares the same key as the patient's own cache)
    const key    = reportKey(patientId, type, date);
    const cached = await cacheGet(key);
    if (cached) return res.json(JSON.parse(cached));

    // Build date range (identical logic to reportsController)
    let startDate, endDate, label;
    const selected = new Date(date);

    switch (type) {
      case 'daily':
        startDate = endDate = date;
        label = fmtLabel(date);
        break;
      case 'month_to_date':
        startDate = `${date.slice(0, 7)}-01`;
        endDate   = date;
        label     = `${fmtLabel(startDate)} – ${fmtLabel(endDate)}`;
        break;
      case 'monthly': {
        const d    = new Date(selected.getFullYear(), selected.getMonth() - 1, 1);
        const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
        startDate  = localStr(d);
        endDate    = localStr(last);
        label      = `${fmtLabel(startDate)} – ${fmtLabel(endDate)}`;
        break;
      }
      default:
        return res.status(400).json({ error: 'Invalid report type.' });
    }

    const readingsRes = await db.query(
      `SELECT id, date, slot, value
       FROM readings
       WHERE user_id = $1 AND date BETWEEN $2 AND $3
       ORDER BY date ASC, slot ASC`,
      [patientId, startDate, endDate]
    );
    const rows = readingsRes.rows;

    let payload;
    if (rows.length === 0) {
      payload = { type, label, startDate, endDate, summary: null, readings: [] };
    } else {
      const values = rows.map((r) => r.value);
      payload = {
        type, label, startDate, endDate,
        summary: {
          highest: Math.max(...values),
          lowest:  Math.min(...values),
          average: parseFloat((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)),
          count:   values.length,
        },
        readings: rows.map((r) => ({
          id: r.id,
          date: r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date,
          slot: r.slot, slotLabel: SLOT_LABELS[r.slot] || r.slot, value: r.value,
        })),
      };
    }

    await cacheSet(key, JSON.stringify(payload), CACHE_TTL);
    res.json(payload);
  } catch (err) { next(err); }
}

// ── GET /api/doctor/patients/:patientId (info) ───────────────────────────────
async function getPatientInfo(req, res, next) {
  try {
    const doctorId  = req.user.userId;
    const patientId = parseInt(req.params.patientId, 10);

    const check = await db.query(
      'SELECT id FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2',
      [doctorId, patientId]
    );
    if (check.rows.length === 0)
      return res.status(403).json({ error: 'Patient not assigned to you.' });

    const result = await db.query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [patientId]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Patient not found.' });

    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function localStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fmtLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

module.exports = { getPatients, addPatient, removePatient, getPatientReport, getPatientInfo };

