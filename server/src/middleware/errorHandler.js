import env from '../config/env.js';
import AppError from '../utils/AppError.js';

/**
 * Catch-all handler for undefined routes.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Centralized Express error-handling middleware.
 * Ensures consistent JSON error payloads without leaking stack traces in production.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (
    err.code === 'auth/id-token-expired' ||
    err.code === 'auth/id-token-revoked' ||
    err.code === 'auth/invalid-id-token' ||
    err.code === 'auth/argument-error'
  ) {
    statusCode = 401;
    message = 'Invalid or expired Firebase authentication token.';
  } else if (err.code === 'auth/user-disabled') {
    statusCode = 403;
    message = 'This user account has been disabled.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
  }

  const payload = {
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
  };

  if (err.details) {
    payload.details = err.details;
  }

  if (!env.isProduction && statusCode >= 500) {
    payload.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json(payload);
}
