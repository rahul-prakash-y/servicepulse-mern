# ServicePulse — Microservice Health & Incident Tracker

## Core workflows

- **Service Registry CRUD:** Register, inspect, edit, and delete services, including their URL, environment, owner, and health-check latency threshold.
- **Live Health Check Ping:** Send a health-check request and persist its result. Classify HTTP 2xx responses at or below the service latency threshold as `Healthy`, slower 2xx responses as `Degraded`, and non-success responses, timeouts, or connection failures as `Down`.
- **Incident Triage & Resolution:** Track severity, status, and chronological updates. Closing an incident requires a non-empty root-cause summary.

## Mongoose schemas

All schemas use Mongoose timestamps where noted. Object references use `ObjectId` refs.

### Service

| Field | Type | Validation / default |
|---|---|---|
| `name` | String | Required, trimmed |
| `url` | String | Required, trimmed, valid HTTP or HTTPS URL |
| `environment` | String | Enum `production`, `staging`, `development`; defaults to `production` |
| `owner` | String | Required, trimmed |
| `latencyThresholdMs` | Number | Min 50, max 30000; defaults to 800 |
| `status` | String | Enum `Healthy`, `Degraded`, `Down`, `Unknown`; defaults to `Unknown` |
| `lastCheckedAt` | Date | Defaults to `null` |
| `lastLatencyMs` | Number | Defaults to `null` |

Timestamps: enabled. Index: `{ environment: 1, status: 1 }`.

### HealthCheck

| Field | Type | Validation / default |
|---|---|---|
| `serviceId` | ObjectId (`Service`) | Required, indexed |
| `status` | String | Required enum `Healthy`, `Degraded`, `Down` |
| `statusCode` | Number | Defaults to `null` |
| `responseTimeMs` | Number | Required |
| `errorMessage` | String | Defaults to `null` |
| `checkedAt` | Date | Defaults to `Date.now` |

### Incident

| Field | Type | Validation / default |
|---|---|---|
| `serviceId` | ObjectId (`Service`) | Required, indexed |
| `title` | String | Required, trimmed |
| `severity` | String | Required enum `SEV-1`, `SEV-2`, `SEV-3` |
| `status` | String | Enum `Open`, `Investigating`, `Resolved`; defaults to `Open` |
| `updates` | Array of subdocuments | `{ message: String, statusSnapshot: String, createdAt: Date }`; `createdAt` defaults to now |
| `rootCauseSummary` | String | Defaults to empty string; required to resolve |
| `resolvedAt` | Date | Defaults to `null` |

Timestamps: enabled.

## REST API

All routes are prefixed with `/api`. Responses use JSON. Successful responses have `{ "success": true, "data": <payload>, "error": null }`. Errors have `{ "success": false, "error": { "code": "<stable code>", "message": "<description>", "details": null } }`; validation details may be an array/object.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | API health status |
| GET | `/services` | List/search/filter services and status summary |
| POST | `/services` | Create service |
| GET | `/services/:id` | Service details, recent checks, and incidents |
| PUT | `/services/:id` | Update service |
| DELETE | `/services/:id` | Delete service and linked history |
| POST | `/services/:id/ping` | Ping one service |
| POST | `/services/ping-all` | Ping all services |
| GET | `/incidents` | List/filter incidents |
| POST | `/incidents` | Create incident |
| POST | `/incidents/:id/updates` | Add triage update/status |
| PATCH | `/incidents/:id/resolve` | Resolve with required root-cause summary |
