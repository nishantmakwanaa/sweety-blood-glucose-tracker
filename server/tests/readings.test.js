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

describe('Glucose Readings CRUD, Validation, Isolation & Concurrency', () => {
  let app;
  let userA;
  let userB;
  const today = getTodayDateString('UTC');
  const yesterday = addDays(today, -1);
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

  before(async () => {
    await setupTestDatabase();
    app = createApp();
  });

  beforeEach(async () => {
    await resetTestDatabase();
    userA = await registerAndGetAuth('User A', 'usera@example.com');
    userB = await registerAndGetAuth('User B', 'userb@example.com');
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('rejects unauthenticated requests to reading endpoints', async () => {
    const listRes = await request(app).get('/api/readings');
    const createRes = await request(app).post('/api/readings').send({
      glucose_value: 100,
      reading_date: today,
      slot: 'fasting',
    });
    assert.equal(listRes.status, 401);
    assert.equal(createRes.status, 401);
  });

  it('creates readings at boundary values 40 and 600 and ignores spoofed user_id', async () => {
    const minRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        user_id: userB.user.id,
        glucose_value: 40,
        reading_date: today,
        slot: 'fasting',
      });
    assert.equal(minRes.status, 201);
    assert.equal(minRes.body.reading.user_id, userA.user.id);
    assert.equal(minRes.body.reading.glucose_value, 40);

    const maxRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        glucose_value: 600,
        reading_date: today,
        slot: 'after_breakfast',
      });
    assert.equal(maxRes.status, 201);
    assert.equal(maxRes.body.reading.glucose_value, 600);
  });

  it('rejects glucose values below 40, above 600, decimals, and non-numeric values', async () => {
    const invalidValues = [39, 601, 0, -50, 110.5, '110', 'abc', null, true];
    for (const val of invalidValues) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          glucose_value: val,
          reading_date: today,
          slot: 'fasting',
        });
      assert.equal(res.status, 400, `Expected 400 for glucose_value=${String(val)}`);
    }
  });

  it('rejects future dates and invalid calendar dates', async () => {
    const futureRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        glucose_value: 110,
        reading_date: tomorrow,
        slot: 'fasting',
      });
    assert.equal(futureRes.status, 400);
    assert.equal(futureRes.body.error.code, 'FUTURE_DATE_NOT_ALLOWED');

    const invalidCal = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        glucose_value: 110,
        reading_date: '2026-02-30',
        slot: 'fasting',
      });
    assert.equal(invalidCal.status, 400);
  });

  it('enforces one reading per slot per day and max 4 readings per day', async () => {
    const slots = ['fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];
    for (const slot of slots) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          glucose_value: 120,
          reading_date: today,
          slot,
        });
      assert.equal(res.status, 201);
    }

    // Duplicate slot on same day
    const dupRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        glucose_value: 125,
        reading_date: today,
        slot: 'fasting',
      });
    assert.equal(dupRes.status, 409);

    // Same slot on a different day succeeds
    const diffDayRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        glucose_value: 115,
        reading_date: yesterday,
        slot: 'fasting',
      });
    assert.equal(diffDayRes.status, 201);
  });

  it('prevents bypassing the 4-per-day cap under concurrent requests', async () => {
    // Seed 3 slots on today
    for (const slot of ['fasting', 'after_breakfast', 'after_lunch']) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ glucose_value: 110, reading_date: today, slot });
    }

    // Send 2 concurrent requests trying to grab the 4th slot or trigger a 5th
    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ glucose_value: 130, reading_date: today, slot: 'after_dinner' }),
      request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ glucose_value: 135, reading_date: today, slot: 'after_dinner' }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const listRes = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(listRes.body.readings.length, 4);
  });

  it('excludes current reading on update and rejects conflicting slot updates', async () => {
    const r1 = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ glucose_value: 100, reading_date: today, slot: 'fasting' });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ glucose_value: 130, reading_date: today, slot: 'after_breakfast' });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ glucose_value: 140, reading_date: today, slot: 'after_lunch' });
    const r4 = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ glucose_value: 150, reading_date: today, slot: 'after_dinner' });

    const readingId4 = r4.body.reading.id;
    const readingId1 = r1.body.reading.id;

    // Updating the 4th reading on a full 4/4 day must succeed
    const updateOk = await request(app)
      .patch(`/api/readings/${readingId4}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ glucose_value: 155 });
    assert.equal(updateOk.status, 200);
    assert.equal(updateOk.body.reading.glucose_value, 155);

    // Moving reading 1 to an already-taken slot on the same date must fail with 409
    const conflictUpdate = await request(app)
      .patch(`/api/readings/${readingId1}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ slot: 'after_breakfast' });
    assert.equal(conflictUpdate.status, 409);

    // Moving reading 1 to yesterday (where 0 readings exist) succeeds
    const moveDateOk = await request(app)
      .patch(`/api/readings/${readingId1}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ reading_date: yesterday });
    assert.equal(moveDateOk.status, 200);
    assert.equal(moveDateOk.body.reading.reading_date, yesterday);
  });

  it('prevents users from reading, updating, or deleting another user readings', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ glucose_value: 112, reading_date: today, slot: 'fasting' });

    const readingId = created.body.reading.id;

    const getOther = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(getOther.status, 404);

    const patchOther = await request(app)
      .patch(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ glucose_value: 200 });
    assert.equal(patchOther.status, 404);

    const deleteOther = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    assert.equal(deleteOther.status, 404);

    // Owner can still fetch and delete it
    const ownerGet = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(ownerGet.status, 200);

    const ownerDel = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(ownerDel.status, 200);

    const afterDel = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    assert.equal(afterDel.status, 404);
  });
});
