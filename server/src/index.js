require('dotenv').config();
const app = require('./app');
const { startReminderWorker } = require('./workers/reminderWorker');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🍬 Sweety server running on port ${PORT}`);
  // Start BullMQ reminder worker – gracefully skipped if Redis is unavailable
  startReminderWorker();
});
