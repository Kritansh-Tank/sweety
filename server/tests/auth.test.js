/**
 * Integration tests for auth routes.
 * These run against a real (test) database.
 * Set DATABASE_URL in .env.test or via env variables.
 */
require('dotenv').config();
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');

beforeAll(async () => {
  // Ensure tables exist (run migrate first in CI)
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
  // Clean slate
  await db.query("DELETE FROM users WHERE email LIKE '%@test.sweety%'");
});

afterAll(async () => {
  await db.query("DELETE FROM users WHERE email LIKE '%@test.sweety%'");
  await db.pool.end();
});

describe('POST /api/auth/register', () => {
  it('registers a new user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'user1@test.sweety',
      password: 'Password1!',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('user1@test.sweety');
  });

  it('returns 409 for duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'user2@test.sweety',
      password: 'Password1!',
    });
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'user2@test.sweety',
      password: 'Password1!',
    });
    expect(res.statusCode).toBe(409);
  });

  it('validates required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.statusCode).toBe(422);
    expect(res.body).toHaveProperty('errors');
  });

  it('requires password of at least 8 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Short',
      email: 'short@test.sweety',
      password: '123',
    });
    expect(res.statusCode).toBe(422);
  });
});

describe('POST /api/auth/login', () => {
  beforeAll(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login Test',
      email: 'login@test.sweety',
      password: 'Password1!',
    });
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@test.sweety',
      password: 'Password1!',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  it('returns 401 for wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@test.sweety',
      password: 'WrongPassword',
    });
    expect(res.statusCode).toBe(401);
  });

  it('returns 401 for non-existent user', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.sweety',
      password: 'Password1!',
    });
    expect(res.statusCode).toBe(401);
  });
});

