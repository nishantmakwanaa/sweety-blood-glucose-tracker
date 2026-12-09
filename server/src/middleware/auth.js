import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { query } from '../db/pool.js';
import { unauthorized } from '../utils/errors.js';

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  const cookieToken = req.cookies?.[config.authCookieName];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(unauthorized('Authentication required. Please sign in.'));
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      return next(unauthorized('Invalid or expired session. Please sign in again.'));
    }

    if (!payload?.sub) {
      return next(unauthorized('Invalid authentication token.'));
    }

    const result = await query(
      'SELECT id, name, email, created_at AS "createdAt" FROM users WHERE id = $1',
      [payload.sub]
    );

    if (result.rowCount === 0) {
      return next(unauthorized('Account no longer exists. Please sign in again.'));
    }

    req.user = result.rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
}
