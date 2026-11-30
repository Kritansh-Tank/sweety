const { Queue } = require('bullmq');
const { getBullMQConnection } = require('../db/redis');

let reminderQueue = null;

function getReminderQueue() {
  if (reminderQueue) return reminderQueue;
  try {
    reminderQueue = new Queue('reminders', { connection: getBullMQConnection() });
    return reminderQueue;
  } catch (err) {
    console.warn('[BullMQ] Could not create reminder queue:', err.message);
    return null;
  }
}

/**
 * Schedule the daily reminder as a repeatable job (runs every day at 20:00 local).
 * Safe to call on every server start – BullMQ deduplicates repeatable jobs by key.
 */
async function scheduleReminder() {
  const q = getReminderQueue();
  if (!q) return;
  try {
    await q.add(
      'daily-check',
      {},
      {
        repeat:    { pattern: '0 20 * * *' }, // 8 PM every day
        removeOnComplete: { count: 10 },
        removeOnFail:     { count: 5 },
      }
    );
    console.log('[BullMQ] Daily reminder job scheduled (every day at 20:00).');
  } catch (err) {
    console.warn('[BullMQ] Could not schedule reminder:', err.message);
  }
}

module.exports = { getReminderQueue, scheduleReminder };

