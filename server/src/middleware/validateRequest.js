import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';
import { assertPublicHttpTarget } from '../services/urlSafety.js';

const environments = ['production', 'staging', 'development'];
const severities = ['SEV-1', 'SEV-2', 'SEV-3'];
const incidentStatuses = ['Open', 'Investigating'];

function getBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new AppError('Request body must be a JSON object.', 400, 'VALIDATION_ERROR');
  }
  return req.body;
}

function requireNonEmptyString(body, field) {
  if (typeof body[field] !== 'string' || body[field].trim().length === 0) {
    throw new AppError(`${field} is required and must be a non-empty string.`, 400, 'VALIDATION_ERROR');
  }
  body[field] = body[field].trim();
}

function runValidation(validation) {
  return (req, res, next) => {
    Promise.resolve()
      .then(() => validation(req))
      .then(() => next())
      .catch(next);
  };
}

export function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!mongoose.isObjectIdOrHexString(req.params[paramName])) {
      return next(new AppError(`Invalid ${paramName}.`, 400, 'INVALID_ID'));
    }
    return next();
  };
}

export const validateServicePayload = runValidation(async (req) => {
  const body = getBody(req);
  const allowedFields = new Set([
    'name',
    'url',
    'owner',
    'environment',
    'latencyThresholdMs'
  ]);
  const unexpectedFields = Object.keys(body).filter((field) => !allowedFields.has(field));
  if (unexpectedFields.length > 0) {
    throw new AppError(
      `Unsupported service field: ${unexpectedFields[0]}.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  requireNonEmptyString(body, 'name');
  requireNonEmptyString(body, 'url');
  requireNonEmptyString(body, 'owner');

  let parsedUrl;
  try {
    parsedUrl = new URL(body.url);
  } catch {
    throw new AppError('url must be a valid HTTP or HTTPS URL.', 400, 'VALIDATION_ERROR');
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new AppError('url must use HTTP or HTTPS.', 400, 'VALIDATION_ERROR');
  }
  try {
    await assertPublicHttpTarget(body.url);
  } catch {
    throw new AppError('url must resolve only to public IP addresses.', 400, 'VALIDATION_ERROR');
  }

  if (body.environment !== undefined && !environments.includes(body.environment)) {
    throw new AppError('environment must be production, staging, or development.', 400, 'VALIDATION_ERROR');
  }

  if (body.latencyThresholdMs !== undefined) {
    const threshold = Number(body.latencyThresholdMs);
    if (!Number.isFinite(threshold) || threshold < 50 || threshold > 30000) {
      throw new AppError('latencyThresholdMs must be between 50 and 30000.', 400, 'VALIDATION_ERROR');
    }
    body.latencyThresholdMs = threshold;
  }
});

export const validateIncidentCreate = runValidation((req) => {
  const body = getBody(req);
  if (!mongoose.isObjectIdOrHexString(body.serviceId)) {
    throw new AppError('serviceId must be a valid ObjectId.', 400, 'INVALID_ID');
  }
  requireNonEmptyString(body, 'title');
  if (!severities.includes(body.severity)) {
    throw new AppError('severity must be SEV-1, SEV-2, or SEV-3.', 400, 'VALIDATION_ERROR');
  }
  if (body.note !== undefined) {
    if (typeof body.note !== 'string') {
      throw new AppError('note must be a string.', 400, 'VALIDATION_ERROR');
    }
    body.note = body.note.trim();
  }
});

export const validateIncidentUpdate = runValidation((req) => {
  const body = getBody(req);
  requireNonEmptyString(body, 'message');
  if (body.status !== undefined && !incidentStatuses.includes(body.status)) {
    throw new AppError('status must be Open or Investigating.', 400, 'VALIDATION_ERROR');
  }
});

export const validateIncidentResolve = runValidation((req) => {
  const body = getBody(req);
  requireNonEmptyString(body, 'rootCauseSummary');
});
