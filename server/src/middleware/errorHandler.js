export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let code = error.code || 'INTERNAL_ERROR';
  let message = statusCode === 500 ? 'An unexpected error occurred.' : error.message;
  let details = error.details ?? null;

  if (error.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed.';
    details = Object.values(error.errors).map(({ path, message: detail }) => ({
      field: path,
      message: detail
    }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid value for ${error.path}.`;
    details = { field: error.path, value: error.value };
  }

  res.status(statusCode).json({
    success: false,
    error: { code, message, details }
  });
}
