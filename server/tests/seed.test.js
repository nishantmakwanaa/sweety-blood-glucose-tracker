process.env.NODE_ENV = 'test';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.APP_TIMEZONE = 'UTC';

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { DEMO_USERS, runSeed } from '../src/db/seed.js';
import {
  getTestPool,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers/testDb.js';

describe('Database Seed Script', () => {
  before(async () => {
    await setupTestDatabase();
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('seeds demo users with bcrypt hashes and is idempotent on repeated runs', async () => {
    const first = await runSeed(getTestPool());
    assert.equal(first.usersSeeded, DEMO_USERS.length);
    assert.ok(first.readingsSeeded >= 10);

    const second = await runSeed(getTestPool());
    assert.equal(second.usersSeeded, DEMO_USERS.length);

    const usersResult = await getTestPool().query('SELECT email, password_hash FROM users');
    assert.equal(usersResult.rowCount, DEMO_USERS.length);
    for (const row of usersResult.rows) {
      assert.match(row.password_hash, /^\$2[aby]\$/);
    }

    const readingsResult = await getTestPool().query('SELECT COUNT(*)::int AS count FROM glucose_readings');
    assert.equal(readingsResult.rows[0].count, first.readingsSeeded);
  });
});
