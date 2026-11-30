require('dotenv').config();
const db = require('./index');

const SQL = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Readings table
CREATE TABLE IF NOT EXISTS readings (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  slot       VARCHAR(50) NOT NULL
              CHECK (slot IN ('morning_fasting','after_breakfast','after_lunch','after_dinner')),
  value      INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, date, slot)
);

CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings(user_id, date);
`;

async function migrate() {
  try {
    await db.query(SQL);
    console.log('✅  Database migrated successfully.');
    process.exit(0);
  } catch (err) {
    console.error('❌  Migration failed:', err.message);
    process.exit(1);
  }
}

migrate();

