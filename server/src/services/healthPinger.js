import { BlockList, isIP } from 'node:net';
import { lookup } from 'node:dns/promises';
import { performance } from 'node:perf_hooks';
import HealthCheck from '../models/HealthCheck.js';
import Service from '../models/Service.js';
import { AppError } from '../middleware/errorHandler.js';

const blockedAddresses = new BlockList();

for (const range of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4]
]) {
  blockedAddresses.addSubnet(range[0], range[1], 'ipv4');
}

for (const range of [
  ['::', 128],
  ['::1', 128],
  ['::ffff:0:0', 96],
  ['64:ff9b::', 96],
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8]
]) {
  blockedAddresses.addSubnet(range[0], range[1], 'ipv6');
}

async function assertPublicHttpTarget(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS health-check URLs are allowed.');
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const family = isIP(hostname);
  const addresses = family ? [{ address: hostname, family }] : await lookup(hostname, { all: true });

  if (
    addresses.length === 0 ||
    addresses.some(({ address, family: addressFamily }) =>
      blockedAddresses.check(address, addressFamily === 6 ? 'ipv6' : 'ipv4')
    )
  ) {
    throw new Error('Health checks are restricted to public IP addresses.');
  }
}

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

export async function pingServiceById(serviceId) {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found.', 404, 'NOT_FOUND');
  }

  const startTime = performance.now();
  let result;
  try {
    await assertPublicHttpTarget(service.url);
    const response = await fetch(service.url, {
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

export async function pingAllServices() {
  const services = await Service.find().select('_id');
  return Promise.all(services.map(({ _id }) => pingServiceById(_id)));
}
