import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { after, before, test } from 'node:test';
import { app } from '../app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('service creation rejects an invalid URL before reaching the database', async () => {
  const response = await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Example',
      url: 'file:///etc/passwd',
      owner: 'Platform'
    })
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('service creation rejects health fields supplied by clients', async () => {
  const response = await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Example',
      url: 'https://example.com/health',
      owner: 'Platform',
      status: 'Healthy'
    })
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('incident creation rejects malformed service ids before reaching the database', async () => {
  const response = await fetch(`${baseUrl}/api/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serviceId: 'not-an-object-id',
      title: 'Example incident',
      severity: 'SEV-2'
    })
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'INVALID_ID');
});

test('seed script refuses production mode without an explicit override', () => {
  const result = spawnSync(process.execPath, ['src/config/seed.js'], {
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      SERVICEPULSE_ALLOW_PRODUCTION_SEED: 'false',
      MONGO_URI: 'mongodb://127.0.0.1/should-not-connect'
    }
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Refusing to seed production/);
});
