import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import Incident from '../models/Incident.js';
import Service from '../models/Service.js';

const serviceSeeds = [
  {
    name: 'Customer API',
    url: 'https://httpbin.org/status/200',
    environment: 'production',
    owner: 'Platform Team',
    latencyThresholdMs: 800
  },
  {
    name: 'Billing API',
    url: 'https://httpbin.org/delay/1',
    environment: 'production',
    owner: 'Payments Team',
    latencyThresholdMs: 800
  },
  {
    name: 'Identity Service',
    url: 'https://httpbin.org/status/200',
    environment: 'staging',
    owner: 'Identity Team',
    latencyThresholdMs: 1000
  },
  {
    name: 'Notification Worker',
    url: 'https://httpbin.org/status/200',
    environment: 'development',
    owner: 'Messaging Team',
    latencyThresholdMs: 1200
  },
  {
    name: 'Catalog API',
    url: 'https://httpbin.org/status/200',
    environment: 'staging',
    owner: 'Commerce Team',
    latencyThresholdMs: 900
  }
];

if (
  process.env.NODE_ENV === 'production' &&
  process.env.SERVICEPULSE_ALLOW_PRODUCTION_SEED !== 'true'
) {
  console.error(
    'Refusing to seed production. Set SERVICEPULSE_ALLOW_PRODUCTION_SEED=true only if intended.'
  );
  process.exitCode = 1;
} else {
  try {
    await connectDB();

    const services = await Promise.all(
      serviceSeeds.map((service) =>
        Service.findOneAndUpdate(
          { name: service.name },
          { $setOnInsert: { ...service, status: 'Unknown' } },
          { new: true, upsert: true, runValidators: true }
        )
      )
    );

    const incidentSeeds = [
      {
        serviceId: services[0]._id,
        title: 'Elevated customer API errors',
        severity: 'SEV-2',
        status: 'Open',
        message: 'Investigating a recent increase in failed requests.'
      },
      {
        serviceId: services[1]._id,
        title: 'Billing response latency',
        severity: 'SEV-3',
        status: 'Investigating',
        message: 'Reviewing slow responses from the billing endpoint.'
      }
    ];

    await Promise.all(
      incidentSeeds.map(({ message, ...incident }) =>
        Incident.findOneAndUpdate(
          { serviceId: incident.serviceId, title: incident.title },
          {
            $setOnInsert: {
              severity: incident.severity,
              status: incident.status,
              updates: [{ message, statusSnapshot: incident.status }]
            }
          },
          { new: true, upsert: true, runValidators: true }
        )
      )
    );

    console.log(`Seeded ${services.length} services and ${incidentSeeds.length} incidents.`);
  } catch (error) {
    console.error('Failed to seed ServicePulse data:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
