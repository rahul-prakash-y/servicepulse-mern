# ServicePulse — Microservice Health & Incident Tracker

**ServicePulse** is a full-stack MERN application built to centralize microservice availability checks, latency degradation tracking, and incident root-cause documentation in a single engineering workspace.

Instead of scattering health-check scripts across terminals and losing outage context in chat threads, teams can register service endpoints, run live HTTP health checks against customizable latency thresholds, inspect historical check telemetry, and triage incidents through to a documented root-cause resolution.

---

## Features & Functionality

### 1. Service Registry CRUD & Environment Segmentation

- Register, inspect, edit, and delete microservice endpoints with `name`, `url`, `environment` (`production`, `staging`, `development`), `owner`, and `latencyThresholdMs` (`50–30,000 ms`, default `800 ms`).
- Filter services by environment pills, health status (`Healthy`, `Degraded`, `Down`, `Unknown`), or live search across service name and owner.
- Cascade deletion removes linked `HealthCheck` and `Incident` records when a service is deleted.

### 2. Active Health Check Pinging

- On-demand **Ping** (per service) and **Ping All** actions measure round-trip response time with `performance.now()` and enforce a `5,000 ms` request timeout via `AbortSignal.timeout(5000)`.
- Automatic status classification:
  - **`Healthy`**: Success / allowed status response at or below `latencyThresholdMs`.
  - **`Degraded`**: Success / auth-gated (`2xx–3xx`, `401`, `403`) response exceeding `latencyThresholdMs`.
  - **`Down`**: `404`, `5xx`, network failure, timeout, or SSRF-blocked target.
  - **`Unknown`**: Newly registered service prior to its first check.
- **SSRF Protection**: `assertPublicHttpTarget` resolves hostnames and blocks loopback, link-local, private IPv4/IPv6 ranges, and NAT64 (`64:ff9b::/96`, `64:ff9b:1::/48`) addresses before issuing outbound requests.
- **Capped History**: Retains the latest 20 `HealthCheck` records per service (displaying the most recent 15 in the service detail drawer).

### 3. Incident Triage & Root-Cause Resolution

- Open `SEV-1`, `SEV-2`, or `SEV-3` incidents linked directly to a registered service.
- Append chronological investigation updates (`updates` timeline with `statusSnapshot` and timestamps) while toggling between `Open` and `Investigating`.
- Resolve incidents with a **mandatory non-empty `rootCauseSummary`**; once `Resolved`, further updates are blocked by backend validation.

---

## Technologies Used

| Layer                     | Technology                                   | Version                              |
| ------------------------- | -------------------------------------------- | ------------------------------------ |
| **Frontend**        | React                                        | `^19.3.1`                          |
| **Build Tool**      | Vite (`@vitejs/plugin-react`)              | `^8.4.0` (`^6.3.0`)              |
| **Styling**         | Tailwind CSS (`@tailwindcss/vite`)         | `^4.3.5`                           |
| **HTTP Client**     | Axios                                        | `^1.22.0`                          |
| **Icons**           | Lucide React                                 | `^1.90.0`                          |
| **Linter**          | Oxlint                                       | `^1.94.0`                          |
| **Backend Runtime** | Node.js (ESM)                                | —                                   |
| **Web Framework**   | Express.js                                   | `^4.22.3`                          |
| **Database & ODM**  | MongoDB + Mongoose                           | `^8.24.13`                         |
| **Middleware**      | `cors`, `dotenv`, `morgan`             | `^2.8.6`, `^16.6.1`, `^1.12.1` |
| **Test Runner**     | Node.js Built-in Test Runner (`node:test`) | —                                   |

---

## Application Architecture

### Directory Tree

```text
servicepulse-mern/
├── PROJECT_PLAN.md
├── README.md
├── screenshots/
│   ├── 01-dashboard.png
│   ├── 02-service-detail.png
│   ├── 03-incident-triage.png
│   └── 04-tests-passing.png
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/
│       │   ├── client.js
│       │   ├── incidentsApi.js
│       │   └── servicesApi.js
│       ├── components/
│       │   ├── IncidentModal.jsx
│       │   ├── Navbar.jsx
│       │   ├── ServiceCard.jsx
│       │   ├── ServiceDetailModal.jsx
│       │   ├── ServiceFormModal.jsx
│       │   ├── StatsBar.jsx
│       │   └── StatusBadge.jsx
│       ├── hooks/
│       │   ├── useIncidents.js
│       │   └── useServices.js
│       ├── pages/
│       │   ├── DashboardPage.jsx
│       │   └── IncidentsPage.jsx
│       ├── utils/
│       │   └── formatters.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── package.json
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        │   ├── db.js
        │   └── seed.js
        ├── controllers/
        │   ├── incidentController.js
        │   └── serviceController.js
        ├── middleware/
        │   ├── asyncHandler.js
        │   ├── errorHandler.js
        │   └── validateRequest.js
        ├── models/
        │   ├── HealthCheck.js
        │   ├── Incident.js
        │   └── Service.js
        ├── routes/
        │   ├── incidentRoutes.js
        │   └── serviceRoutes.js
        ├── services/
        │   ├── healthPinger.js
        │   └── urlSafety.js
        └── tests/
            ├── api.integration.test.js
            ├── app.test.js
            └── validation.test.js
```

### Request Lifecycle

```text
React UI (Pages & Modals)
  -> Custom Hooks (useServices / useIncidents)
  -> Axios Response-Unwrapping Client (client/src/api/client.js)
  -> Express Routes & Request Validators (validateRequest.js)
  -> Controllers (serviceController / incidentController) & HealthPinger Service
  -> Mongoose Models (Service, HealthCheck, Incident) & MongoDB
```

All `/api/*` endpoints return a consistent JSON envelope:

- **Success:** `{ "success": true, "data": <payload>, "error": null }`
- **Error:** `{ "success": false, "error": { "code": "<STABLE_CODE>", "message": "<description>", "details": null } }`

---

## Setup & Installation Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd servicepulse-mern
```

### 2. Configure Environment Variables

**Backend (`server/.env`):** Create `server/.env` with your MongoDB connection string and frontend origin:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/servicepulse
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):** Copy `client/.env.example` to `client/.env`:

```bash
cp client/.env.example client/.env
```

Default `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 4. Seed Demo Data (Optional)

Populate 5 sample services and 2 initial incidents using idempotent `$setOnInsert` upserts:

```bash
cd server
npm run seed
```

> **Production Safeguard:** `seed.js` refuses to run when `NODE_ENV=production` unless `SERVICEPULSE_ALLOW_PRODUCTION_SEED=true` is explicitly set.

---

## Running the Application & Tests

### Start the Backend API Server

```bash
cd server
npm run dev
```

### Start the Frontend Dev Server

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build, Lint & Run Automated Tests

```bash
# Run the 10-test backend suite (unit, validation, and MongoDB-backed integration tests)
cd server
npm test

# Lint frontend source files (oxlint)
cd ../client
npm run lint

# Create production frontend bundle
npm run build
```

---

## Screenshots & Demo

### Services Dashboard

![Services Dashboard](./screenshots/01-dashboard.png)
*Main dashboard displaying summary metrics, environment/status filters, and registered service cards.*

### Service Detail & Health Check History

![Service Detail Drawer](./screenshots/02-service-detail.png)
*Slide-over detail drawer showing live ping trigger, HTTP status codes, response latency in `ms`, and linked incidents.*

### Incident Triage & Resolution

![Incident Triage Modal](./screenshots/03-incident-triage.png)
*Chronological investigation timeline, status updates, and mandatory root-cause summary resolution workflow.*

### Automated Test Suite

![Passing Test Suite](./screenshots/04-tests-passing.png)
*All 10 `node:test` backend tests passing with zero failures.*

### Demo Walkthrough

- **Video Walkthrough:** `https://drive.google.com/file/d/1GCwJr9HQYfbFaj9l_oO6huSjeFNCxc41/view?usp=sharing`

---

## AI Development Experience (Code0 VS Code Extension)

The **Code0 (`frigga.code0`)** VS Code extension was used iteratively alongside manual code inspection across planning, backend implementation, security auditing, and full-stack verification.

### 1. Architecture Blueprint & Workspace Scaffolding

- **Goal:** Establish a clear data model, REST API contract, and clean `client/` + `server/` workspace structure before writing feature code.
- **How Code0 Helped:** Drafted [PROJECT_PLAN.md](./PROJECT_PLAN.md), `.env.example` configuration templates, `.gitignore`, and the initial directory skeleton.
- **Independent Verification:** Reviewed Mongoose field definitions and API envelope contracts against the planned UI workflows and ran `git diff --check` to ensure clean formatting.
- **Final Outcome:** Produced a single source-of-truth specification that kept backend controllers and the frontend Axios layer aligned.

### 2. Backend Foundation, Mongoose Schemas & Error Middleware

- **Goal:** Implement a modular Express application with strict Mongoose schemas and predictable error handling.
- **How Code0 Helped:** Separated Express app configuration (`server/src/app.js`) from server startup (`server/src/server.js`), built `Service`, `HealthCheck`, and `Incident` models with compound indexes (`{ environment: 1, status: 1 }`), and implemented centralized `AppError` / Mongoose error formatting in `errorHandler.js`.
- **Independent Verification:** Executed isolated `/api/health` tests (`app.test.js`) and verified live MongoDB connectivity via `db.js`.
- **Final Outcome:** Clean separation between testable HTTP handlers and process lifecycle management, with uniform JSON error responses.

### 3. Outbound Health Pinger, Validation & SSRF Security Hardening

- **Goal:** Safely execute outbound HTTP health checks, enforce strict payload validation, and prevent accidental production data overwrites.
- **How Code0 Helped:** Implemented `healthPinger.js`, `urlSafety.js`, `validateRequest.js`, and `seed.js`. During security review, Code0 flagged SSRF risks from private/NAT64 IP ranges and destructive seed behavior in production.
- **Independent Verification:** Added `assertPublicHttpTarget` with IPv4/IPv6/NAT64 `BlockList` checks, gated `seed.js` with `SERVICEPULSE_ALLOW_PRODUCTION_SEED=true` and `$setOnInsert` upserts, and verified rejection cases in `validation.test.js`.
- **Final Outcome:** Hardened outbound pinging against private-network probing and made database seeding safe and idempotent.

### 4. Full-Stack Audit & Automated Integration Testing

- **Goal:** Verify end-to-end CRUD, health-check classification, and incident resolution against real MongoDB and React UI flows.
- **How Code0 Helped:** Built the 10-test `node:test` suite (including `api.integration.test.js` using an ephemeral Express port, deterministic mocked `fetch` pings, and automatic test-record cleanup) and helped diagnose stale client list/detail refreshes, modal state resets (including a first-render null reference in `IncidentModal.jsx`), and unhandled ping rejections.
- **Independent Verification:** Ran `cd server && npm test` (10/10 passing), `cd client && npm run build` (0 errors), and `cd client && npm run lint` (0 warnings, 0 errors), plus live browser walkthrough verification.
- **Final Outcome:** Verified full-stack behavior across API, database, and UI with passing automated checks.

---

## Known Limitations & Future Improvements

- **On-Demand Pings Only:** Health checks are triggered manually via **Ping** / **Ping All**; adding a background scheduler (cron/worker queue) would enable continuous automated uptime monitoring and alerting.
- **No Authentication / RBAC:** User authentication, API tokens, and role-based access control are outside the current assessment scope.
- **DNS Rebinding Window:** `assertPublicHttpTarget` validates resolved IP addresses prior to `fetch()`, leaving a theoretical TOCTOU/DNS-rebinding window between DNS lookup and socket connection.
- **Local DNS / VPN SSRF Blocks:** In local environments where a DNS resolver or VPN maps external domains to private/NAT64/loopback ranges, `assertPublicHttpTarget` blocks the outbound ping and marks the check `Down` with `"Health checks are restricted to public IP addresses."`.
- **Conditional `mongodb@6.20.0` `mongodb+srv://` Advisory:** Connecting to Atlas via `mongodb+srv://` relies on DNS SRV lookups in the underlying driver; environments with restricted DNS or older resolver configurations may require a standard `mongodb://` seed-list URI.
