process.env.NODE_ENV = 'test';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.APP_TIMEZONE = 'UTC';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import {
  getTestPool,
  resetTestDatabase,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers/testDb.js';

describe('Authentication API', () => {
  let app;

  before(async () => {
    await setupTestDatabase();
    app = createApp();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('registers a user, hashes the password with bcrypt, and never exposes password_hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: '  Alice@Example.COM ',
      password: 'StrongPassword123!',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'alice@example.com');
    assert.equal(res.body.user.name, 'Alice Johnson');
    assert.equal(res.body.user.password_hash, undefined);
    assert.equal(res.body.user.password, undefined);
    assert.ok(res.body.token);
    assert.ok(res.headers['set-cookie']);

    const dbRes = await getTestPool().query(
      'SELECT email, password_hash FROM users WHERE email = $1',
      ['alice@example.com']
    );
    assert.equal(dbRes.rowCount, 1);
    const storedHash = dbRes.rows[0].password_hash;
    assert.notEqual(storedHash, 'StrongPassword123!');
    assert.match(storedHash, /^\$2[aby]\$/);
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@example.com',
      password: 'Password123!',
    });

    assert.equal(dup.status, 409);
  });

  it('rejects invalid registration payloads', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('logs in with valid credentials and rejects wrong credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'CorrectPassword1!',
    });

    const ok = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'CorrectPassword1!',
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, 'bob@example.com');
    assert.equal(ok.body.user.password_hash, undefined);

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword1!',
    });
    assert.equal(wrongPass.status, 401);

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'CorrectPassword1!',
    });
    assert.equal(unknownUser.status, 401);
  });

  it('protects /api/auth/me and supports cookie or Bearer token auth', async () => {
    const unauth = await request(app).get('/api/auth/me');
    assert.equal(unauth.status, 401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'Password123!',
    });

    const meBearer = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    assert.equal(meBearer.status, 200);
    assert.equal(meBearer.body.user.email, 'carol@example.com');

    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'Password123!',
    });
    const meCookie = await agent.get('/api/auth/me');
    assert.equal(meCookie.status, 200);
    assert.equal(meCookie.body.user.email, 'carol@example.com');

    await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');
    assert.equal(afterLogout.status, 401);
  });
});
