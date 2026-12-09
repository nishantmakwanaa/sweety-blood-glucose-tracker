export class AppError extends Error {
  constructor(statusCode, message, code = 'APP_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(message, code = 'VALIDATION_ERROR', details = null) {
  return new AppError(400, message, code, details);
}

export function unauthorized(message = 'Authentication required.', code = 'UNAUTHORIZED') {
  return new AppError(401, message, code);
}

export function notFound(message = 'Resource not found.', code = 'NOT_FOUND') {
  return new AppError(404, message, code);
}

export function conflict(message, code = 'CONFLICT') {
  return new AppError(409, message, code);
}
