import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { app } from '../app.js';
import { connectDB } from '../config/db.js';
import HealthCheck from '../models/HealthCheck.js';
import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import { assertPublicHttpTarget } from '../services/urlSafety.js';

const serviceIds = new Set();
let baseUrl;
let server;

async function request(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  return { response, body: await response.json() };
}

function jsonOptions(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  };
}

async function createService(overrides = {}) {
  const { response, body } = await request(
    '/api/services',
    jsonOptions('POST', {
      name: `Integration ${new mongoose.Types.ObjectId()}`,
      url: 'https://8.8.8.8/health',
      owner: 'Integration Test',
      ...overrides
    })
  );
  assert.equal(response.status, 201, JSON.stringify(body));
  serviceIds.add(body.data._id);
  return body.data;
}

test(
  'MongoDB-backed API integration',
  { skip: !process.env.MONGO_URI && 'MONGO_URI is not configured' },
  async (t) => {
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    try {
      await t.test('rejects invalid URLs, private targets, and malformed IDs', async () => {
        for (const url of ['ftp://example.com', 'http://127.0.0.1']) {
          const { response, body } = await request(
            '/api/services',
            jsonOptions('POST', { name: 'Invalid URL', url, owner: 'QA' })
          );
          assert.equal(response.status, 400);
          assert.equal(body.success, false);
        }

        const invalidId = await request('/api/services/not-an-object-id');
        assert.equal(invalidId.response.status, 400);
        assert.equal(invalidId.body.error.code, 'INVALID_ID');
      });

      await t.test('creates, filters, updates, and cascade deletes services', async () => {
        await assertPublicHttpTarget('https://8.8.8.8/health');
        const service = await createService({
          name: 'Lifecycle Service',
          environment: 'staging',
          status: undefined
        });

        const filtered = await request(
          '/api/services?environment=staging&status=Unknown&search=Lifecycle'
        );
        assert.equal(filtered.response.status, 200);
        assert.equal(filtered.body.data.services.length, 1);
        assert.equal(filtered.body.data.services[0]._id, service._id);

        const updated = await request(
          `/api/services/${service._id}`,
          jsonOptions('PUT', {
            name: 'Lifecycle Service Updated',
            url: 'https://8.8.8.8/health',
            owner: 'QA Team',
            environment: 'development',
            latencyThresholdMs: 1200
          })
        );
        assert.equal(updated.response.status, 200);
        assert.equal(updated.body.data.environment, 'development');
        assert.equal(updated.body.data.owner, 'QA Team');

        await HealthCheck.create({
          serviceId: service._id,
          status: 'Healthy',
          responseTimeMs: 10
        });
        await Incident.create({
          serviceId: service._id,
          title: 'Cascade-delete test',
          severity: 'SEV-3'
        });

        const deleted = await request(`/api/services/${service._id}`, { method: 'DELETE' });
        assert.equal(deleted.response.status, 200);
        assert.equal(await HealthCheck.countDocuments({ serviceId: service._id }), 0);
        assert.equal(await Incident.countDocuments({ serviceId: service._id }), 0);
        serviceIds.delete(service._id);
      });

      await t.test('persists healthy, degraded, and down health-check results', async () => {
        const healthyService = await createService({
          name: 'Healthy Ping Service',
          latencyThresholdMs: 30000
        });
        app.locals.healthFetchImpl = async () => ({
          status: 200,
          body: { cancel: async () => {} }
        });
        const healthy = await request(`/api/services/${healthyService._id}/ping`, {
          method: 'POST'
        });
        assert.equal(healthy.response.status, 200);
        assert.equal(healthy.body.data.healthCheck.status, 'Healthy');

        const degradedService = await createService({
          name: 'Degraded Ping Service',
          latencyThresholdMs: 50
        });
        app.locals.healthFetchImpl = async () => {
          await new Promise((resolve) => setTimeout(resolve, 150));
          return { status: 200, body: { cancel: async () => {} } };
        };
        const degraded = await request(`/api/services/${degradedService._id}/ping`, {
          method: 'POST'
        });
        assert.equal(degraded.response.status, 200);
        assert.equal(degraded.body.data.healthCheck.status, 'Degraded');

        const downService = await createService({ name: 'Down Ping Service' });
        app.locals.healthFetchImpl = async () => ({
          status: 500,
          body: { cancel: async () => {} }
        });
        const down = await request(`/api/services/${downService._id}/ping`, {
          method: 'POST'
        });
        assert.equal(down.response.status, 200);
        assert.equal(down.body.data.healthCheck.status, 'Down');
        assert.equal(down.body.data.healthCheck.statusCode, 500);

        for (const [service, expected] of [
          [healthyService, 'Healthy'],
          [degradedService, 'Degraded'],
          [downService, 'Down']
        ]) {
          const stored = await HealthCheck.findOne({ serviceId: service._id });
          assert.equal(stored.status, expected);
          const current = await Service.findById(service._id);
          assert.equal(current.status, expected);
        }
        delete app.locals.healthFetchImpl;
      });

      await t.test('creates, updates, resolves, and protects resolved incidents', async () => {
        const service = await createService({ name: 'Incident Workflow Service' });
        const created = await request(
          '/api/incidents',
          jsonOptions('POST', {
            serviceId: service._id,
            title: 'Integration incident',
            severity: 'SEV-2',
            note: 'Initial investigation'
          })
        );
        assert.equal(created.response.status, 201);
        const incidentId = created.body.data._id;

        const updated = await request(
          `/api/incidents/${incidentId}/updates`,
          jsonOptions('POST', {
            message: 'Mitigation is in progress.',
            status: 'Investigating'
          })
        );
        assert.equal(updated.response.status, 200);
        assert.equal(updated.body.data.status, 'Investigating');

        const missingSummary = await request(
          `/api/incidents/${incidentId}/resolve`,
          jsonOptions('PATCH', {})
        );
        assert.equal(missingSummary.response.status, 400);

        const resolved = await request(
          `/api/incidents/${incidentId}/resolve`,
          jsonOptions('PATCH', { rootCauseSummary: 'A downstream dependency timed out.' })
        );
        assert.equal(resolved.response.status, 200);
        assert.equal(resolved.body.data.status, 'Resolved');
        assert.ok(resolved.body.data.resolvedAt);

        const rejectedUpdate = await request(
          `/api/incidents/${incidentId}/updates`,
          jsonOptions('POST', { message: 'Late update' })
        );
        assert.equal(rejectedUpdate.response.status, 400);
      });
    } finally {
      delete app.locals.healthFetchImpl;
      const ids = [...serviceIds].map((id) => new mongoose.Types.ObjectId(id));
      if (ids.length > 0) {
        await Promise.all([
          HealthCheck.deleteMany({ serviceId: { $in: ids } }),
          Incident.deleteMany({ serviceId: { $in: ids } })
        ]);
        await Service.deleteMany({ _id: { $in: ids } });
      }
      if (server) {
        await new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      }
      await mongoose.disconnect();
    }
  }
);
