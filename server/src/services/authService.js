import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { query } from '../db/pool.js';
import { conflict, unauthorized } from '../utils/errors.js';

function signUserToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
    }
  );
}

export async function registerUser({ name, email, password }) {
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    throw conflict('An account with this email already exists.', 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptSaltRounds);

  const result = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at AS "createdAt"`,
    [name, email, passwordHash]
  );

  const user = result.rows[0];
  const token = signUserToken(user);

  return { user, token };
}

export async function loginUser({ email, password }) {
  const result = await query(
    `SELECT id, name, email, password_hash, created_at AS "createdAt"
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (result.rowCount === 0) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const row = result.rows[0];
  const passwordMatches = await bcrypt.compare(password, row.password_hash);
  if (!passwordMatches) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt,
  };
  const token = signUserToken(user);

  return { user, token };
}
