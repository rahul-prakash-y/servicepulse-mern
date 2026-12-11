import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import { AppError } from '../middleware/errorHandler.js';

export async function listIncidents(req, res) {
  const filter = {};
  for (const field of ['status', 'severity', 'serviceId']) {
    if (req.query[field]) filter[field] = req.query[field];
  }
  const incidents = await Incident.find(filter)
    .populate('serviceId', 'name environment url')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: incidents, error: null });
}

export async function createIncident(req, res) {
  const service = await Service.findById(req.body.serviceId);
  if (!service) throw new AppError('Service not found.', 404, 'NOT_FOUND');

  const incident = await Incident.create({
    serviceId: service._id,
    title: req.body.title,
    severity: req.body.severity,
    status: 'Open',
    updates: [{
      message: req.body.note || 'Incident created.',
      statusSnapshot: 'Open'
    }]
  });
  res.status(201).json({ success: true, data: incident, error: null });
}

export async function addIncidentUpdate(req, res) {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found.', 404, 'NOT_FOUND');
  if (incident.status === 'Resolved') {
    throw new AppError('Resolved incidents cannot be updated.', 400, 'INCIDENT_RESOLVED');
  }

  if (req.body.status) incident.status = req.body.status;
  incident.updates.push({
    message: req.body.message,
    statusSnapshot: incident.status
  });
  await incident.save();
  res.json({ success: true, data: incident, error: null });
}

export async function resolveIncident(req, res) {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found.', 404, 'NOT_FOUND');
  if (incident.status === 'Resolved') {
    throw new AppError('Incident is already resolved.', 400, 'INCIDENT_RESOLVED');
  }

  incident.status = 'Resolved';
  incident.rootCauseSummary = req.body.rootCauseSummary;
  incident.resolvedAt = new Date();
  incident.updates.push({
    message: `Resolved: ${req.body.rootCauseSummary}`,
    statusSnapshot: 'Resolved'
  });
  await incident.save();
  res.json({ success: true, data: incident, error: null });
}
