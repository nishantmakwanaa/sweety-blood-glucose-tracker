import { badRequest } from '../utils/errors.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput(body) {
  const errors = [];

  const rawName = typeof body?.name === 'string' ? body.name.trim() : '';
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (rawName.length < 2 || rawName.length > 100) {
    errors.push({
      field: 'name',
      message: 'Name must be between 2 and 100 characters.',
    });
  }

  if (!EMAIL_REGEX.test(rawEmail) || rawEmail.length > 255) {
    errors.push({
      field: 'email',
      message: 'Please provide a valid email address.',
    });
  }

  if (password.length < 8 || password.length > 128) {
    errors.push({
      field: 'password',
      message: 'Password must be between 8 and 128 characters.',
    });
  }

  if (errors.length > 0) {
    throw badRequest(errors[0].message, 'VALIDATION_ERROR', errors);
  }

  return {
    name: rawName,
    email: rawEmail,
    password,
  };
}

export function validateLoginInput(body) {
  const errors = [];

  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(rawEmail)) {
    errors.push({
      field: 'email',
      message: 'Please provide a valid email address.',
    });
  }

  if (!password) {
    errors.push({
      field: 'password',
      message: 'Password is required.',
    });
  }

  if (errors.length > 0) {
    throw badRequest(errors[0].message, 'VALIDATION_ERROR', errors);
  }

  return {
    email: rawEmail,
    password,
  };
}
