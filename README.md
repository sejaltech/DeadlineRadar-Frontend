# DeadlineRadar – Academic Workload Planner (Frontend)

DeadlineRadar is a modern, student-focused academic workload planner built with **AngularJS 1.8.x** that seamlessly integrates with the Spring Boot SQLite backend. It provides automated deadline conflict detection, workload distribution analytics, an interactive monthly calendar, in-app notifications, weekly progress reporting, subject management, and assignment tracking.

---

## 🛠️ Technology Stack

- **Framework:** AngularJS 1.8.3 (`angular.min.js`, `angular-route.min.js`)
- **Visual Data & Charts:** Chart.js 4.4.2 UMD
- **Styles & Design System:** Custom CSS3 with Soft Lavender, Deep Purple, and Neutral Grey palette
- **Typography:** Inter & Plus Jakarta Sans system stack
- **Icons:** Custom SVG icon directive (`<dr-icon>`) with zero external font/CDN dependencies
- **Static Server:** Node.js built-in HTTP server (`frontend/server.js`) on port `4200`
- **Backend:** Spring Boot 3.3.5 running on `http://localhost:8080`
- **Authentication:** Stateless JWT Bearer tokens with AngularJS `$http` interceptor

---

## 📁 Frontend Directory Architecture

```
frontend/
├── index.html                       # Single Page Application shell & layout container
├── package.json                     # Dependency definitions & npm start scripts
├── server.js                        # Lightweight zero-dependency Node static server (port 4200)
├── test-integration.js              # Integration test suite verifying all 10 API & CORS endpoints
├── README.md                        # Documentation, commands, and verification report
├── assets/
│   ├── css/
│   │   ├── main.css                 # Color palette, CSS variables, typography, reset, animations
│   │   ├── layout.css               # App shell, responsive collapsible sidebar, topbar, drawers
│   │   └── components.css           # Cards, stat counters, buttons, badges, tables, modals, calendar grid
│   └── vendor/
│       ├── angular.min.js           # Vendored AngularJS 1.8.3
│       ├── angular-route.min.js     # Vendored AngularJS ngRoute
│       └── chart.min.js             # Vendored Chart.js UMD bundle
└── app/
    ├── app.module.js                # AngularJS module definition
    ├── app.constants.js             # API base URL, status & priority enums, conflict thresholds
    ├── app.config.js                # Route mappings and route security gatekeeper
    ├── interceptors/
    │   └── auth.interceptor.js      # Bearer token attachment, X-User-Id, 401 redirect handling
    ├── directives/
    │   ├── icon.directive.js        # Crisp scalable vector icon component
    │   └── chart.directive.js       # Chart.js lifecycle and reactive data binding directive
    ├── services/
    │   ├── api.service.js           # Centralized HTTP client wrapper with error extraction
    │   ├── auth.service.js          # Registration, login, session persistence, auth state
    │   ├── subject.service.js       # Subject CRUD API client
    │   ├── assignment.service.js    # Assignment CRUD, filter, and PATCH status client
    │   ├── workload.service.js      # Workload calculation, completion rates, daily/weekly aggregation
    │   ├── conflict.service.js      # Conflict radar engine (same-day, >8h overload, tight deadlines)
    │   ├── notification.service.js  # In-app notifications derived from real assignment records
    │   └── toast.service.js         # Reactive toast notifications with auto-dismiss
    ├── controllers/
    │   ├── main.controller.js       # Global shell, responsive drawer, notifications badge, logout
    │   ├── landing.controller.js    # Public landing page navigation
    │   ├── auth.controller.js       # Registration and login forms, client validation, show/hide password
    │   ├── dashboard.controller.js  # Personalized student dashboard, stats, conflict banner, quick add
    │   ├── subjects.controller.js   # Subject CRUD, associated assignment drawer, delete modal
    │   ├── assignments.controller.js# Assignment CRUD, multi-criteria filters, search, sort, quick status
    │   ├── calendar.controller.js   # Interactive monthly calendar, priority pills, date selection panel
    │   ├── workload.controller.js   # Workload metrics, subject charts, status doughnut, 14-day timeline
    │   ├── conflicts.controller.js  # Scheduling conflict radar with severity badges & recommendations
    │   ├── notifications.controller.js # In-app alerts: due today, overdue, upcoming 3 days, conflicts
    │   ├── reports.controller.js    # Weekly progress reports with week-by-week navigation & print
    │   └── profile.controller.js    # Student profile overview, statistics, and session details
    └── views/
        ├── landing.html             # Public marketing landing page
        ├── login.html               # Student login form
        ├── register.html            # Student registration form
        ├── dashboard.html           # Main academic productivity dashboard
        ├── subjects.html            # Course and subject manager
        ├── assignments.html         # Assignment manager with real-time filters
        ├── calendar.html            # Monthly deadline calendar
        ├── workload.html            # Workload analysis & distribution charts
        ├── conflicts.html           # Conflict detection dashboard
        ├── notifications.html       # Notification center
        ├── reports.html             # Weekly progress report generator
        └── profile.html             # Student account & profile view
```

---

## 📦 Installation Instructions

Ensure you have **Node.js 18+** installed on your system.

```bash
# Clone repository
git clone https://github.com/sejaltech/DeadlineRadar-Frontend.git
cd DeadlineRadar-Frontend

# Install dependencies
npm install
```

---

## ⚙️ Environment Configuration

Copy the example environment configuration file:

```bash
cp .env.example .env
```

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `4200` | Port for the lightweight static web server |
| `API_BASE_URL` | Auto-detected: `http://localhost:8080/api` (local) or `https://deadlineradar-backend.onrender.com/api` (production) | Spring Boot REST API base URL |

*(Note: Never commit your `.env` file containing any sensitive settings. `.gitignore` is pre-configured to exclude all `.env` files.)*

---

## 🚀 Vercel Deployment Guide

1. Log into your [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **Add New...** ➔ **Project**.
3. Import your GitHub repository: `https://github.com/sejaltech/DeadlineRadar-Frontend`.
4. **Project Configuration:**
   - **Framework Preset:** `Other`
   - **Root Directory:** `./`
   - **Build Command:** *(Leave empty / disabled — pure static AngularJS SPA)*
   - **Output Directory:** *(Leave empty / `.`)*
5. The repository includes [vercel.json](file:///Users/sejalsingh/Desktop/Software%20Eng.%20Website/frontend/vercel.json) to automatically handle static asset caching, security headers, and client-side SPA route rewrites.
6. Click **Deploy**. Vercel will instantly publish your frontend.
7. Production API requests will automatically route to the live Render backend: `https://deadlineradar-backend.onrender.com/api`.

---

## ⚡ Exact Terminal Commands to Run the Application

### 1. Run the Spring Boot Backend (Port 8080)
From the project root:
```bash
cd backend
./mvnw spring-boot:run
```
The backend starts at `http://localhost:8080`.

### 2. Run the Frontend (Port 4200)
Open a new terminal window from the project root:
```bash
cd frontend
npm start
```
Or directly using Node:
```bash
node frontend/server.js
```
The frontend starts at `http://localhost:4200`.

### 3. Open in Browser
Navigate to:
```
http://localhost:4200
```

---

## 🔌 Backend API Integration Verification

All frontend functionality connects directly to the Spring Boot REST API:

| Feature | HTTP Method | Endpoint | Status |
|---|---|---|---|
| Student Registration | `POST` | `/api/auth/register` | Verified (201 Created) |
| Student Login | `POST` | `/api/auth/login` | Verified (200 OK) |
| Current Profile | `GET` | `/api/auth/me` | Verified (200 OK) |
| List Subjects | `GET` | `/api/subjects` | Verified (200 OK) |
| Create Subject | `POST` | `/api/subjects` | Verified (201 Created) |
| Update Subject | `PUT` | `/api/subjects/{id}` | Verified (200 OK) |
| Delete Subject | `DELETE` | `/api/subjects/{id}` | Verified (204 No Content) |
| List Assignments & Filters | `GET` | `/api/assignments` | Verified (200 OK) |
| Create Assignment | `POST` | `/api/assignments` | Verified (201 Created) |
| Update Assignment | `PUT` | `/api/assignments/{id}` | Verified (200 OK) |
| Quick Status Update | `PATCH` | `/api/assignments/{id}/status` | Verified (200 OK) |
| Delete Assignment | `DELETE` | `/api/assignments/{id}` | Verified (204 No Content) |

---

## 📋 Conflict Detection Engine Logic

Academic scheduling conflicts are computed dynamically from actual assignment records using 4 documented rules:

1. **Same-Day Clashes:**
   - Trigger: 2 or more active (Pending/In Progress) assignments due on the exact same date.
   - Severity: `High` if 3+ assignments or total hours &ge; 8.0 hrs; otherwise `Medium`.
2. **Excessive Daily Workload:**
   - Trigger: Estimated hours due on a single date exceed 8.0 hours.
   - Severity: `High`.
3. **Consecutive Tight Deadlines:**
   - Trigger: Consecutive High-priority deadlines scheduled within 48 hours of each other with combined workload &ge; 8.0 hours.
   - Severity: `High` (if both are High priority) or `Medium`.
4. **Overdue Backlog Collision:**
   - Trigger: Student has overdue assignments while facing imminent deadlines within the next 3 days.
   - Severity: `High`.

---

## ⚠️ Separate List of Missing Backend APIs & Limitations

As instructed in Section 4 and Section 9 of the specifications, the backend was inspected thoroughly and preserved without modifications:

1. **Profile Editing / Password Change API:**
   - The backend exposes `GET /api/auth/me` to read the current authenticated user, but does not implement `PUT /api/auth/me`, `PUT /api/users/{id}`, or `PUT /api/auth/password`.
   - **Resolution:** The Profile view displays student details, user ID, and semester performance in read-only format with an explicit informational notice.
2. **Persistent Notification API / Push Notifications:**
   - The backend does not have a `/api/notifications` database table or endpoint.
   - **Resolution:** In-app notifications are dynamically derived in real-time from actual assignment records (due today, overdue, upcoming, and conflicts) without fabricating mock data or claiming push notification capabilities.
3. **Analytics / Workload Aggregate Endpoints:**
   - The backend does not expose `/api/analytics` or `/api/reports`.
   - **Resolution:** All workload calculations, charts, distributions, and weekly report metrics are computed directly by the client-side `WorkloadService` from actual assignments fetched from `/api/assignments`.
