require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./index');

async function seed() {
  try {
    // Create demo user
    const hash = await bcrypt.hash('Demo@1234', 10);
    const userRes = await db.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Demo Patient', 'demo@sweety.app', hash]
    );
    const userId = userRes.rows[0].id;
    console.log(`✅  Demo user created (id=${userId})`);

    // Generate 30 days of sample readings (past month)
    const slots = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];
    const today = new Date();

    // Delete existing seed readings for this user to allow re-seeding
    await db.query('DELETE FROM readings WHERE user_id = $1', [userId]);

    const rows = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      // Use LOCAL date parts (not toISOString which is UTC) to avoid off-by-one
      // in timezones ahead of UTC such as IST (UTC+5:30).
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

      // Pick 2–4 slots randomly (but deterministic per day for reproducibility)
      const count = (i % 3) + 2; // 2, 3, or 4
      const daySlots = slots.slice(0, count);

      for (const slot of daySlots) {
        // Realistic-ish values: fasting lower, post-meal higher
        let base;
        switch (slot) {
          case 'morning_fasting':  base = 95;  break;
          case 'after_breakfast':  base = 145; break;
          case 'after_lunch':      base = 160; break;
          case 'after_dinner':     base = 140; break;
        }
        const value = base + ((i * 7 + slot.length) % 40) - 20;
        rows.push({ dateStr, slot, value: Math.max(40, Math.min(600, value)) });
      }
    }

    for (const r of rows) {
      await db.query(
        `INSERT INTO readings (user_id, date, slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, date, slot) DO UPDATE SET value = EXCLUDED.value`,
        [userId, r.dateStr, r.slot, r.value]
      );
    }

    console.log(`✅  Inserted ${rows.length} sample readings over 30 days.`);
    console.log('');
    console.log('  Demo credentials:');
    console.log('    Email   : demo@sweety.app');
    console.log('    Password: Demo@1234');
    process.exit(0);
  } catch (err) {
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  }
}

seed();

