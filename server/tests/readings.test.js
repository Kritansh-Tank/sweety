require('dotenv').config();
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');

let token;
let userId;

beforeAll(async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS readings (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date DATE NOT NULL,
      slot VARCHAR(50) NOT NULL CHECK (slot IN ('morning_fasting','after_breakfast','after_lunch','after_dinner')),
      value INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (user_id, date, slot)
    );
  `);

  await db.query("DELETE FROM users WHERE email = 'readings@test.sweety'");

  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Readings Tester',
    email: 'readings@test.sweety',
    password: 'Password1!',
  });
  token  = regRes.body.token;
  userId = regRes.body.user.id;
});

afterAll(async () => {
  await db.query("DELETE FROM users WHERE email = 'readings@test.sweety'");
  await db.pool.end();
});

describe('POST /api/readings', () => {
  it('creates a reading successfully', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-01', slot: 'morning_fasting', value: 95 });
    expect(res.statusCode).toBe(201);
    expect(res.body.value).toBe(95);
    expect(res.body.slot).toBe('morning_fasting');
  });

  it('rejects a future date', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2099-01-01', slot: 'morning_fasting', value: 95 });
    expect(res.statusCode).toBe(422);
  });

  it('rejects value out of range', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-02', slot: 'morning_fasting', value: 30 });
    expect(res.statusCode).toBe(422);
    expect(res.body.errors[0].msg).toMatch(/40/);
  });

  it('rejects duplicate slot on same day', async () => {
    // First one already created above
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-01', slot: 'morning_fasting', value: 100 });
    expect([409, 422]).toContain(res.statusCode);
  });

  it('enforces max 4 readings per day', async () => {
    const slots = ['after_breakfast', 'after_lunch', 'after_dinner'];
    for (const slot of slots) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-01', slot, value: 120 });
    }
    // Now try a 5th (all 4 slots are taken so it should fail)
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-01', slot: 'after_dinner', value: 130 });
    expect([409, 422]).toContain(res.statusCode);
  });

  it('requires auth token', async () => {
    const res = await request(app)
      .post('/api/readings')
      .send({ date: '2026-10-03', slot: 'morning_fasting', value: 90 });
    expect(res.statusCode).toBe(401);
  });
});

describe('GET /api/readings', () => {
  it('returns paginated readings for the user', async () => {
    const res = await request(app)
      .get('/api/readings?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('pagination');
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('PUT /api/readings/:id', () => {
  let readingId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-09-15', slot: 'morning_fasting', value: 88 });
    readingId = res.body.id;
  });

  it('updates a reading', async () => {
    const res = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-09-15', slot: 'morning_fasting', value: 92 });
    expect(res.statusCode).toBe(200);
    expect(res.body.value).toBe(92);
  });

  it('returns 404 for unknown reading', async () => {
    const res = await request(app)
      .put('/api/readings/999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-09-15', slot: 'morning_fasting', value: 88 });
    expect(res.statusCode).toBe(404);
  });
});

describe('DELETE /api/readings/:id', () => {
  let readingId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-09-16', slot: 'morning_fasting', value: 88 });
    readingId = res.body.id;
  });

  it('deletes a reading', async () => {
    const res = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
  });

  it('returns 404 when deleting non-existent reading', async () => {
    const res = await request(app)
      .delete('/api/readings/999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(404);
  });
});

