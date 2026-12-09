process.env.NODE_ENV = 'test';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.APP_TIMEZONE = 'UTC';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { getTodayDateString } from '../src/utils/dateUtils.js';
import {
  resetTestDatabase,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers/testDb.js';

function addDays(dateString, deltaDays) {
  const [y, m, d] = dateString.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

describe('Reports API (Daily, Month-to-Date, Monthly & Isolation)', () => {
  let app;
  let userA;
  let userB;
  const today = getTodayDateString('UTC');
  const tomorrow = addDays(today, 1);

  async function registerAndGetAuth(name, email) {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'Password123!',
    });
    assert.equal(res.status, 201);
    return res.body;
  }

  async function addReading(token, reading_date, slot, glucose_value) {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ reading_date, slot, glucose_value });
    assert.equal(res.status, 201);
    return res.body.reading;
  }

  before(async () => {
    await setupTestDatabase();
    app = createApp();
  });

  beforeEach(async () => {
    await resetTestDatabase();
    userA = await registerAndGetAuth('User A', 'reports-a@example.com');
    userB = await registerAndGetAuth('User B', 'reports-b@example.com');
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('rejects unauthenticated report queries', async () => {
    const res = await request(app).get('/api/reports/daily');
    assert.equal(res.status, 401);
  });

  it('computes daily summary metrics accurately and handles empty dates', async () => {
    await addReading(userA.token, '2026-10-10', 'fasting', 95);
    await addReading(userA.token, '2026-10-10', 'after_breakfast', 142);
    await addReading(userA.token, '2026-10-10', 'after_lunch', 130);
    // Other user's reading on same day must be excluded
    await addReading(userB.token, '2026-10-10', 'fasting', 500);

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-10')
      .set('Authorization', `Bearer ${userA.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.type, 'daily');
    assert.equal(res.body.summary.count, 3);
    // (95 + 142 + 130) / 3 = 122.333... -> 122.3
    assert.equal(res.body.summary.average, 122.3);
    assert.equal(res.body.summary.min, 95);
    assert.equal(res.body.summary.max, 142);
    assert.equal(res.body.readings.length, 3);

    const emptyRes = await request(app)
      .get('/api/reports/daily?date=2025-01-01')
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(emptyRes.status, 200);
    assert.deepEqual(emptyRes.body.summary, {
      count: 0,
      average: null,
      min: null,
      max: null,
    });
    assert.deepEqual(emptyRes.body.readings, []);
  });

  it('computes month-to-date boundaries strictly from YYYY-MM-01 through selected date', async () => {
    // Previous month (excluded)
    await addReading(userA.token, '2026-10-31', 'fasting', 200);
    // Inside MTD 2026-11-01 .. 2026-11-15
    await addReading(userA.token, '2026-11-01', 'fasting', 90);
    await addReading(userA.token, '2026-11-15', 'after_lunch', 150);
    // After selected date in same month (excluded from Nov 15 MTD)
    await addReading(userA.token, '2026-11-20', 'fasting', 300);
    // User B in same range (excluded)
    await addReading(userB.token, '2026-11-10', 'fasting', 450);

    const mtdRes = await request(app)
      .get('/api/reports/month-to-date?date=2026-11-15')
      .set('Authorization', `Bearer ${userA.token}`);

    assert.equal(mtdRes.status, 200);
    assert.equal(mtdRes.body.startDate, '2026-11-01');
    assert.equal(mtdRes.body.endDate, '2026-11-15');
    assert.equal(mtdRes.body.summary.count, 2);
    assert.equal(mtdRes.body.summary.average, 120);
    assert.equal(mtdRes.body.summary.min, 90);
    assert.equal(mtdRes.body.summary.max, 150);

    // Rejects future date on MTD
    const futureMtd = await request(app)
      .get(`/api/reports/month-to-date?date=${tomorrow}`)
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(futureMtd.status, 400);
  });

  it('computes monthly calendar range including leap year February and excludes adjacent months', async () => {
    // Leap year Feb 2024
    await addReading(userA.token, '2024-01-31', 'fasting', 250);
    await addReading(userA.token, '2024-02-01', 'fasting', 100);
    await addReading(userA.token, '2024-02-29', 'after_dinner', 140);
    await addReading(userA.token, '2024-03-01', 'fasting', 260);
    await addReading(userB.token, '2024-02-15', 'fasting', 500);

    const res = await request(app)
      .get('/api/reports/monthly?month=2024-02')
      .set('Authorization', `Bearer ${userA.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.startDate, '2024-02-01');
    assert.equal(res.body.endDate, '2024-02-29');
    assert.equal(res.body.summary.count, 2);
    assert.equal(res.body.summary.average, 120);
    assert.equal(res.body.summary.min, 100);
    assert.equal(res.body.summary.max, 140);
    assert.equal(res.body.dailyBreakdown.length, 2);
  });
});
