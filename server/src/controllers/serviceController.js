import HealthCheck from '../models/HealthCheck.js';
import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import { AppError } from '../middleware/errorHandler.js';
import { pingAllServices, pingServiceById } from '../services/healthPinger.js';

const serviceStatuses = ['Healthy', 'Degraded', 'Down', 'Unknown'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listServices(req, res) {
  const { environment, status, search } = req.query;
  const filter = {};

  if (environment) {
    if (typeof environment !== 'string') {
      throw new AppError('Invalid environment filter.', 400, 'VALIDATION_ERROR');
    }
    filter.environment = environment;
  }
  if (status) {
    if (!serviceStatuses.includes(status)) {
      throw new AppError('Invalid service status filter.', 400, 'VALIDATION_ERROR');
    }
    filter.status = status;
  }
  if (search) {
    if (typeof search !== 'string') {
      throw new AppError('search must be a string.', 400, 'VALIDATION_ERROR');
    }
    const expression = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: expression }, { owner: expression }];
  }

  const services = await Service.find(filter).sort({ updatedAt: -1 });
  const summary = {
    total: services.length,
    healthy: 0,
    degraded: 0,
    down: 0,
    unknown: 0
  };
  for (const service of services) {
    summary[service.status.toLowerCase()] += 1;
  }

  res.json({ success: true, data: { services, summary }, error: null });
}

export async function getService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found.', 404, 'NOT_FOUND');

  const [healthChecks, incidents] = await Promise.all([
    HealthCheck.find({ serviceId: service._id }).sort({ checkedAt: -1 }).limit(15),
    Incident.find({ serviceId: service._id }).sort({ createdAt: -1 })
  ]);
  res.json({ success: true, data: { service, healthChecks, incidents }, error: null });
}

export async function createService(req, res) {
  const service = await Service.create(req.body);
  res.status(201).json({ success: true, data: service, error: null });
}

export async function updateService(req, res) {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!service) throw new AppError('Service not found.', 404, 'NOT_FOUND');
  res.json({ success: true, data: service, error: null });
}

export async function deleteService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found.', 404, 'NOT_FOUND');

  await Promise.all([
    HealthCheck.deleteMany({ serviceId: service._id }),
    Incident.deleteMany({ serviceId: service._id })
  ]);
  await service.deleteOne();

  res.json({ success: true, data: { message: 'Service and related records deleted.' }, error: null });
}

export async function pingService(req, res) {
  const result = await pingServiceById(
    req.params.id,
    req.app.locals.healthFetchImpl || globalThis.fetch
  );
  res.json({ success: true, data: result, error: null });
}

export async function pingAll(req, res) {
  const results = await pingAllServices(
    req.app.locals.healthFetchImpl || globalThis.fetch
  );
  res.json({ success: true, data: results, error: null });
}
