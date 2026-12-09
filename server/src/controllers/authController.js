import { config } from '../config/env.js';
import { loginUser, registerUser } from '../services/authService.js';
import { validateLoginInput, validateRegisterInput } from '../validators/authValidator.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function register(req, res, next) {
  try {
    const input = validateRegisterInput(req.body);
    const { user, token } = await registerUser(input);
    res.cookie(config.authCookieName, token, getCookieOptions());
    return res.status(201).json({ user, token });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const input = validateLoginInput(req.body);
    const { user, token } = await loginUser(input);
    res.cookie(config.authCookieName, token, getCookieOptions());
    return res.status(200).json({ user, token });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  res.clearCookie(config.authCookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    path: '/',
  });
  return res.status(200).json({ message: 'Signed out successfully.' });
}

export function me(req, res) {
  return res.status(200).json({ user: req.user });
}
