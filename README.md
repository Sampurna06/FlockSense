# FlockSense — Poultry Intelligence & Farm Operations Platform

**FlockSense** is a full-stack MERN (MongoDB Atlas, Express.js, React + Vite, Node.js) web application built to help broiler poultry farm owners manage multiple sheds and batches, log daily operational metrics, monitor flock trends, track farm expenses in Indian Rupees (INR), and surface explainable, configurable operational alerts via **Flock Pulse**.

> **Operational Monitoring Disclaimer:** FlockSense monitors operational patterns based strictly on recorded farm logs and farmer-configurable thresholds. **It does not diagnose poultry diseases.** Consult a qualified veterinarian for flock health decisions.

---

## Live Deployment

| Component | Platform | URL |
| :--- | :--- | :--- |
| **Frontend Application** | Vercel | https://flock-sense.vercel.app |
| **Backend API** | Render | https://flocksense-api.onrender.com |
| **Health Check** | Render | https://flocksense-api.onrender.com/api/v1/health |

> **Cold-Start Note:** The backend API is hosted on Render's free tier, so the first request after a period of inactivity typically takes ~30–50 seconds to wake up.

---

## Screenshots

### Farm Dashboard — KPIs & Flock Pulse Spotlight
![Farm Dashboard](./docs/screenshots/dashboard.png)

### Farm Dashboard — Operational Trends & Charts
![Dashboard Trends & Charts](./docs/screenshots/dashboard-charts.png)

### Daily Farm Records
![Daily Farm Records](./docs/screenshots/daily-records.png)

### Farm Expenses (INR)
![Farm Expenses](./docs/screenshots/expenses.png)

### Analytics & Reports
![Analytics & Reports](./docs/screenshots/reports.png)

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
- **Hosting:** Vercel (Frontend), Render (Backend)
- **Testing:** Node.js built-in test runner (`node --test`) + Supertest

---

## Project Structure

```text
FlockSense/
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/         # Live application screenshots
├── client/                  # React + Vite frontend
│   ├── vercel.json          # SPA rewrite rule for client-side routing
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