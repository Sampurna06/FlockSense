# FlockSense — Poultry Intelligence & Farm Operations Platform

**FlockSense** is a full-stack MERN (MongoDB Atlas, Express.js, React + Vite, Node.js) web application built to help broiler poultry farm owners manage multiple sheds and batches, log daily operational metrics, monitor flock trends, track farm expenses in Indian Rupees (INR), and surface explainable, configurable operational alerts via **Flock Pulse**.

> **Operational Monitoring Disclaimer:** FlockSense monitors operational patterns based strictly on recorded farm logs and farmer-configurable thresholds. **It does not diagnose poultry diseases.** Consult a qualified veterinarian for flock health decisions.

---

## Core Features

1. **Farm Dashboard (`/`)**
   - Live farm-wide KPIs: Live Birds, Cumulative Mortality %, Estimated FCR, and Active Flock Pulse Alerts.
   - Interactive Shed and Batch filters.
   - Recharts visualizations: 14-day Daily Mortality trend, Feed (`kg`) vs. Water (`L`) intake, and Sampled Average Weight (`g`) progression.
   - **Flock Pulse Spotlight** and Active Batches Snapshot.

2. **Multi-Shed & Broiler Batch Management (`/batches`)**
   - Manage poultry sheds (`SHED-A`, `SHED-B`, etc.) with bird capacity tracking, occupancy progress bars, and `active` / `maintenance` status guards.
   - Place broiler batches (`Cobb 500`, `Ross 308`, etc.) with automatic remaining-capacity validation, flock age calculation, livability %, and one-click harvest completion.

3. **Daily Farm Records (`/daily-records`)**
   - Log daily mortality (birds), feed consumed (`kg`), water consumed (`L`), and sampled average weight (`g`).
   - Enforces one record per batch per UTC calendar day (`{ batchId, date }` unique index).
   - Automatically synchronizes `Batch.currentBirdCount` on create, edit, and delete.

4. **Flock Pulse — Configurable & Explainable Operational Intelligence (`/flock-pulse`)**
   - Evaluates recorded farm logs across **4 transparent rules**:
     - `MORTALITY_SPIKE`: Daily mortality vs. configurable daily ceiling or the batch's own 7-day rolling recorded average.
     - `FEED_DROP`: Feed intake drop vs. the batch's prior recorded days.
     - `WATER_FEED_RATIO`: Water-to-feed ratio (`L/kg`) outside configured operational bands.
     - `GROWTH_STAGNATION`: Slowed or declining bird weight vs. prior weigh-ins.
   - Every alert shows **Recorded Today vs. Batch Baseline vs. Active Rule Threshold** plus practical farm check steps.
   - **Threshold Configurator**: Toggle rules, customize thresholds, reset to **Illustrative Operational Defaults** (clearly labeled as illustrative baselines, not universal veterinary standards), and re-evaluate active batches immediately.

5. **Farm Expenses in INR (`/expenses`)**
   - Track expenses in Indian Rupees (`₹` formatted with `en-IN` numbering) across categories (`chicks`, `feed`, `utilities`, `labor`, `veterinary_supplements`, `equipment_maintenance`, `other`).
   - Allocate expenses directly to a batch or record them as general farm overhead, with category-level Recharts visualization.

6. **Analytics & Reports (`/reports`)**
   - Batch-to-batch comparison of livability %, total feed, estimated FCR, direct INR cost, and cost per live bird.
   - One-click **Export CSV** download (`/api/v1/reports/batches/export`).

---

## Tech Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Recharts, Lucide Icons, React Hot Toast
- **Backend:** Node.js, Express 5, Mongoose 9, Zod, Helmet, CORS, Morgan
- **Database:** MongoDB Atlas
- **Testing:** Node.js built-in test runner (`node --test`) + Supertest

---

## Project Structure

```text
FlockSense/
├── .gitignore
├── README.md
├── client/                  # React + Vite frontend
│   ├── vite.config.js       # Proxies /api -> http://localhost:5000
│   └── src/
│       ├── api/             # Modular Axios clients
│       ├── components/      # layout/, ui/, charts/, batches/, records/, flockPulse/, expenses/
│       ├── hooks/           # useApiQuery hook
│       ├── pages/           # Dashboard, Batches, DailyRecords, FlockPulse, Expenses, Reports
│       └── utils/           # formatINR (₹), date & metric formatters
└── server/                  # Node.js + Express backend
    ├── server.js            # Entry point (loads .env, connects DB, graceful shutdown)
    ├── tests/               # 35 unit & API validation tests across 11 suites
    └── src/
        ├── app.js           # Express app, security headers, CORS, routes, error handler
        ├── config/db.js     # MongoDB Atlas connection (IPv4 forced for Windows compatibility)
        ├── controllers/     # Thin HTTP handlers
        ├── middleware/      # Zod validateRequest, notFound, global errorHandler
        ├── models/          # Shed, Batch, DailyRecord, Alert, FlockPulseConfig, Expense
        ├── routes/          # /api/v1/* endpoints
        ├── services/        # batchService, dailyRecordService, flockPulseService, analyticsService
        ├── utils/           # ApiError, asyncHandler, seed.js
        └── validators/      # Zod request schemas
```

---

## Local Setup & Running the Application

### Prerequisites
- Node.js `v20+` (verified on `v26.15.0`)
- A MongoDB Atlas cluster with Network Access and Database User configured

### 1. Configure Environment Variables

Create `server/.env` based on `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/flocksense?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

> **Security Note:** `server/.env` is excluded via `.gitignore` and must never be committed to version control.

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Load Safe Demonstration Data (Optional)

```bash
cd server
npm run seed
```

This seeds 3 demonstration sheds (`SHED-A`, `SHED-B`, `SHED-C`), 3 demonstration batches (`DEMO-B26-01`, `DEMO-B26-02`, `DEMO-B26-00`), 29 daily logs, 8 INR expense entries, and auto-evaluated Flock Pulse operational alerts. The workspace opens directly without a mandatory login gate so reviewers can explore immediately.

### 4. Run Development Servers

```bash
# Terminal 1 (Backend on http://localhost:5000)
cd server
npm run dev

# Terminal 2 (Frontend on http://localhost:5173)
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Running Tests

```bash
cd server
npm test
```

Runs `node --test tests/*.test.js` covering:
- Health & 404 API contracts
- Shed placement capacity & batch metrics
- Daily record UTC normalization, placement-date bounds, and live bird-count reconciliation
- Flock Pulse rule evaluation, dynamic threshold customization, and non-diagnostic wording checks
- Dashboard analytics, FCR math, INR cost-per-bird reports, CSV escaping, and Zod `400` validation rejections

---

## API Endpoints (`/api/v1`)

| Module | Endpoints |
| :--- | :--- |
| Health | `GET /health` |
| Dashboard | `GET /dashboard` |
| Sheds | `GET /sheds`, `GET /sheds/:id`, `POST /sheds`, `PATCH /sheds/:id`, `DELETE /sheds/:id` |
| Batches | `GET /batches`, `GET /batches/:id`, `POST /batches`, `PATCH /batches/:id`, `DELETE /batches/:id` |
| Daily Records | `GET /daily-records`, `POST /daily-records`, `PATCH /daily-records/:id`, `DELETE /daily-records/:id` |
| Flock Pulse | `GET /alerts`, `PATCH /alerts/:id/status`, `GET /alerts/config`, `PUT /alerts/config`, `POST /alerts/config/reset`, `POST /alerts/evaluate` |
| Expenses (INR) | `GET /expenses`, `POST /expenses`, `PATCH /expenses/:id`, `DELETE /expenses/:id` |
| Reports | `GET /reports/batches`, `GET /reports/batches/export` |

---

## CodeZero AI Development Experience

Below are three genuine **CodeZero VS Code extension** review activities conducted during the development of FlockSense, paired with independent verification and concrete outcomes.

### Activity 1: Backend Foundation & Security Review
- **Task / Prompt Used in CodeZero:** Reviewed the initial Express server entry point and package configuration for security gaps, runtime reliability, and missing operational scripts.
- **File(s) Involved:** `server/server.js`, `server/package.json`
- **Key Findings:**
  - Permissive default `cors()` configuration allowing any origin.
  - Missing upfront `MONGODB_URI` validation and `dotenv.config()` working-directory risk when launching from outside `server/`.
  - Missing `helmet` security headers, request size/rate-limiting safeguards, and custom Express 5 JSON 404/error handlers.
  - Placeholder `package.json` `"main"` (`index.js`) and missing `"start"`, `"dev"`, and `"test"` scripts.
- **Independent Verification:** Verified syntax, installed packages, env loading, and live endpoint behavior using `node --check`, `npm.cmd ls`, a `dotenv` boolean check, and `curl.exe` against `/api/v1/health`.
- **Outcome:** Strengthened `server/server.js` (explicit `.env` path resolution and graceful shutdown), split Express configuration into `server/src/app.js` with `helmet`, `CLIENT_URL`-scoped `cors`, `100kb` JSON body limits, custom `notFound` and `errorHandler` middlewares, upfront `MONGODB_URI` validation in `server/src/config/db.js`, and working `start`, `dev`, `seed`, and `test` scripts in `server/package.json`.

### Activity 2: Flock Pulse Early-Warning Engine Edge-Case Audit
- **Task / Prompt Used in CodeZero:** Audited the pure rule-evaluation logic and configurable threshold schema for boundary conditions, division-by-zero risks, and missing unit-test cases.
- **File(s) Involved:** `server/src/services/flockPulseService.js`, `server/src/models/FlockPulseConfig.js`
- **Key Findings:**
  - Confirmed the 4 core operational rules (`MORTALITY_SPIKE`, `FEED_DROP`, `WATER_FEED_RATIO`, `GROWTH_STAGNATION`) operate cleanly on standard inputs.
  - Identified missing explicit unit-test coverage in `evaluateRecordAgainstHistory` for `0`, `1`, and `2` prior records, cumulative mortality exceeding `initialBirdCount`, zero feed/water division cases, duplicate or negative elapsed ages (`daysElapsed`), and zero historical mortality rolling-baseline behavior.
- **Independent Verification:** Added explicit unit tests in `server/tests/flockPulse.test.js` covering all identified boundary conditions and ran `npm.cmd test`.
- **Outcome:** Verified deterministic rule behavior across sparse histories (`0`/`1`/`2` prior logs), excess prior mortality clamping, zero feed/water inputs, negative/duplicate elapsed ages, and zero-mortality rolling baselines with all backend tests passing.

### Activity 3: Frontend State & Threshold Validation Audit
- **Task / Prompt Used in CodeZero:** Inspected the data-fetching hook and Flock Pulse rule-configuration UI for client-side validation robustness and async state safety.
- **File(s) Involved:** `client/src/hooks/useApiQuery.js`, `client/src/pages/FlockPulsePage.jsx`, `client/src/components/flockPulse/PulseThresholdPanel.jsx`
- **Key Findings:**
  - Flagged incomplete JavaScript validation in `PulseThresholdPanel.jsx` for negative, `NaN`, and blank threshold inputs (where inputs relied primarily on HTML `min`/`max` attributes before submitting to Zod on the backend).
  - Identified a potential async race condition in `useApiQuery.js` where overlapping filter changes or rapid `refetch()` calls could resolve out of order and overwrite newer state.
- **Independent Verification:** Inspected the updated validation helper, monotonic request-ID guard, and production bundle via `npm.cmd run build`.
- **Outcome:** Hardened `PulseThresholdPanel.jsx` with explicit bounded-number JavaScript validation (`validateBoundedNumber` + `noValidate`) for every threshold field and added a monotonic request-ID & unmount guard in `useApiQuery.js` to prevent stale async responses from overwriting newer UI state.
