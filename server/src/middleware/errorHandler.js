import { config } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} was not found.`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const payload = {
      code: err.code,
      message: err.message,
    };
    if (err.details) {
      payload.details = err.details;
    }
    return res.status(err.statusCode).json({ error: payload });
  }

  // Malformed JSON request body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains malformed JSON.',
      },
    });
  }

  // PostgreSQL known constraint / input errors
  if (err?.code === '23505') {
    const message = err.constraint?.includes('users_email')
      ? 'An account with this email already exists.'
      : 'A reading already exists for this date and slot.';
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message,
      },
    });
  }

  if (err?.code === '22P02') {
    return res.status(400).json({
      error: {
        code: 'INVALID_INPUT',
        message: 'Invalid identifier or parameter format.',
      },
    });
  }

  if (err?.code === '23514') {
    return res.status(400).json({
      error: {
        code: 'CONSTRAINT_VIOLATION',
        message: 'Input violates database validation rules.',
      },
    });
  }

  if (err?.code === 'P0001') {
    return res.status(409).json({
      error: {
        code: 'DAILY_LIMIT_REACHED',
        message: 'Maximum of 4 readings per day reached for this date.',
      },
    });
  }

  if (config.nodeEnv !== 'test') {
    console.error('Unhandled server error:', err?.message || 'Unknown error');
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message:
        config.nodeEnv === 'production'
          ? 'An unexpected error occurred.'
          : err?.message || 'An unexpected error occurred.',
    },
  });
}
