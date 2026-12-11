import { performance } from 'node:perf_hooks';
import HealthCheck from '../models/HealthCheck.js';
import Service from '../models/Service.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertPublicHttpTarget } from './urlSafety.js';

function errorSummary(error) {
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return 'Request timed out after 5000 ms.';
  }
  if (error?.message === 'Only HTTP and HTTPS health-check URLs are allowed.') {
    return error.message;
  }
  if (error?.message === 'Health checks are restricted to public IP addresses.') {
    return error.message;
  }
  return 'Unable to reach the service.';
}

function classifyResponse(statusCode, responseTimeMs, threshold) {
  if (statusCode >= 500 || statusCode === 404) {
    return 'Down';
  }
  if (
    responseTimeMs > threshold &&
    ((statusCode >= 200 && statusCode <= 399) || statusCode === 401 || statusCode === 403)
  ) {
    return 'Degraded';
  }
  return 'Healthy';
}

async function persistCheck(service, result) {
  const checkedAt = new Date();
  const healthCheck = await HealthCheck.create({
    serviceId: service._id,
    status: result.status,
    statusCode: result.statusCode,
    responseTimeMs: result.responseTimeMs,
    errorMessage: result.errorMessage,
    checkedAt
  });

  const latestChecks = await HealthCheck.find({ serviceId: service._id })
    .sort({ checkedAt: -1, _id: -1 })
    .select('_id')
    .limit(20)
    .lean();
  await HealthCheck.deleteMany({
    serviceId: service._id,
    _id: { $nin: latestChecks.map(({ _id }) => _id) }
  });

  await Service.updateOne(
    { _id: service._id },
    {
      $set: {
        status: result.status,
        lastCheckedAt: checkedAt,
        lastLatencyMs: result.responseTimeMs
      }
    }
  );

  return healthCheck;
}

export async function pingServiceById(serviceId, fetchImpl = globalThis.fetch) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found.', 404, 'NOT_FOUND');
  }

  const startTime = performance.now();
  let result;
  try {
    await assertPublicHttpTarget(service.url);
    const response = await fetchImpl(service.url, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
      redirect: 'manual'
    });
    const responseTimeMs = Math.round(performance.now() - startTime);
    await response.body?.cancel();
    result = {
      status: classifyResponse(response.status, responseTimeMs, service.latencyThresholdMs),
      statusCode: response.status,
      responseTimeMs,
      errorMessage: null
    };
  } catch (error) {
    result = {
      status: 'Down',
      statusCode: null,
      responseTimeMs: Math.round(performance.now() - startTime),
      errorMessage: errorSummary(error)
    };
  }

  const healthCheck = await persistCheck(service, result);
  return {
    service: {
      ...service.toObject(),
      status: result.status,
      lastCheckedAt: healthCheck.checkedAt,
      lastLatencyMs: result.responseTimeMs
    },
    healthCheck
  };
}

export async function pingAllServices(fetchImpl = globalThis.fetch) {
  const services = await Service.find().select('_id');
  return Promise.all(services.map(({ _id }) => pingServiceById(_id, fetchImpl)));
}
