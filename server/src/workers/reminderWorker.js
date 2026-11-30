const { Worker } = require('bullmq');
const { getBullMQConnection } = require('../db/redis');
const { scheduleReminder }    = require('../queues/reminderQueue');
const db = require('../db');

/** Build a local YYYY-MM-DD string without timezone shift */
function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function processJob(job) {
  if (job.name !== 'daily-check') return;

  const today = localDateStr();

  const result = await db.query(
    `SELECT u.id, u.name, u.email, COUNT(r.id)::int AS reading_count
     FROM users u
     LEFT JOIN readings r ON r.user_id = u.id AND r.date = $1
     WHERE u.role = 'patient'
     GROUP BY u.id, u.name, u.email
     HAVING COUNT(r.id) < 4
     ORDER BY u.name`,
    [today]
  );

  const sep = '─'.repeat(50);
  console.log(`\n[Reminder] ${sep}`);
  console.log(`[Reminder] Daily check for ${today}`);

  if (result.rows.length === 0) {
    console.log('[Reminder] ✅  All patients have logged 4 readings today!');
  } else {
    console.log(`[Reminder] ⚠️  ${result.rows.length} patient(s) with fewer than 4 readings:`);
    result.rows.forEach((u) => {
      console.log(`[Reminder]    • ${u.name} <${u.email}> — ${u.reading_count}/4 readings`);
    });
    // In production: send email/push notification here
  }
  console.log(`[Reminder] ${sep}\n`);
}

function startReminderWorker() {
  try {
    const connection = getBullMQConnection();

    const worker = new Worker('reminders', processJob, {
      connection,
      concurrency: 1,
    });

    worker.on('completed', (job) => {
      console.log(`[BullMQ] Job "${job.name}" completed.`);
    });
    worker.on('failed', (job, err) => {
      console.error(`[BullMQ] Job "${job?.name}" failed:`, err.message);
    });
    worker.on('error', (err) => {
      console.warn('[BullMQ] Worker error:', err.message);
    });

    // Schedule the repeatable job (idempotent)
    scheduleReminder();

    console.log('[BullMQ] Reminder worker started.');
    return worker;
  } catch (err) {
    console.warn('[BullMQ] Worker could not start (Redis unavailable?):', err.message);
    return null;
  }
}

module.exports = { startReminderWorker };

