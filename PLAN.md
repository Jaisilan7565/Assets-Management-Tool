# Implementation Plan - AssetFlow (Asset Management System)

This document outlines the detailed implementation plan to build **AssetFlow**, a complete Web Application to track, lease, repair, and upgrade logistical hardware assets (Laptops, CPUs, monitors, etc.) leased to individuals or companies.

## Goal Description

AssetFlow is a logistics and asset rental management system that allows administrators to:

1. Track owned hardware assets, their technical specs (Serial No, MAC address, category, etc.), and images.
2. Track asset allocation history (who has the asset, their contact/address info, handover dates, return dates, and returned condition).
3. Track maintenance and upgrade history (repairs, components upgraded like RAM/SSD).
4. Perform multi-dimensional filtering (by state, city, category, lease status) and search.
5. Control access via a secure Super Admin login.

---

## User Review Required

> [!IMPORTANT]
> **Database Host & Volumes:** The app is configured to run inside Docker Compose with a PostgreSQL container. Database state will be persisted in a Docker volume. Please confirm if you want automatic migrations run on startup or if you'd like a manual migration step.
>
> **Image Storage:** Uploaded asset images will be stored locally in the backend's `uploads/` directory, mapped via a Docker volume to persist across container restarts. Let us know if you prefer an external cloud storage (like AWS S3) in the future.

---

## Open Questions

> [!NOTE]
>
> 1. **Asset Return States:** Are there standard return conditions you want to enforce as an enum (e.g. `Excellent`, `Good`, `Fair`, `Damaged`), or should it be a free-text field? _Currently planned as a predefined enum + optional notes._
> 2. **Notifications:** Do you require automated reminders for overdue rentals (e.g. expected return date passed)?

---

## Technical Stack & Architecture

### Backend

- **Core**: Node.js with Express.js (REST APIs)
- **Database**: PostgreSQL with Sequelize ORM
- **Security**: JWT (JsonWebToken) Authentication, bcrypt for password hashing
- **Validation**: Joi (Request payload validation)
- **Logging**: Winston (File and console logger) + Morgan (HTTP request logs)

### Frontend

- **Framework**: React.js (built with Vite)
- **Styling**: Tailwind CSS (v4) + Framer Motion (for smooth, high-end transitions)
- **State Management**: Redux Toolkit (for auth status) + TanStack Query (for data fetching and cache management)
- **Forms**: Formik + Yup (form validation)

### Infrastructure & Services

- **Containerization**: Docker & Docker Compose
- **Web Server**: Nginx (configured as a reverse proxy routing `/api` requests to the backend and other requests to the React build)

---

## Proposed Changes

We will create a multi-container workspace inside `e:\Asset-Management`:

- `/backend`: Node.js Express server + Sequelize ORM + migrations/seeds
- `/frontend`: React client + Vite + Tailwind v4
- `/nginx`: Nginx reverse proxy configuration
- Root files: `docker-compose.yml`, `.env`, and documentation

---

### 1. Database Schema (Sequelize Models)

We will define 6 main database tables:

```mermaid
erDiagram
    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        string role
        boolean is_active
        timestamp created_at
    }
    ASSETS {
        uuid id PK
        string serial_number UK
        string mac_address UK
        string brand
        string model
        string category
        jsonb specifications
        string current_status
        timestamp created_at
    }
    ASSET_IMAGES {
        uuid id PK
        uuid asset_id FK
        string image_path
        boolean is_primary
        timestamp created_at
    }
    CLIENTS {
        uuid id PK
        string client_type
        string name
        string contact_name
        string email
        string phone
        string street_address
        string city
        string state
        string country
        string zip_code
        timestamp created_at
    }
    ALLOCATIONS {
        uuid id PK
        uuid asset_id FK
        uuid client_id FK
        timestamp handover_date
        timestamp expected_return_date
        timestamp actual_return_date
        string handover_condition
        string return_condition
        text notes
        uuid allocated_by FK
        timestamp created_at
    }
    MAINTENANCE_LOGS {
        uuid id PK
        uuid asset_id FK
        string action_type
        text details
        decimal cost
        string status
        timestamp date
        uuid logged_by FK
        timestamp created_at
    }

    USERS ||--o{ ALLOCATIONS : "allocated_by"
    USERS ||--o{ MAINTENANCE_LOGS : "logged_by"
    ASSETS ||--o{ ASSET_IMAGES : "has_images"
    ASSETS ||--o{ ALLOCATIONS : "leased_in"
    ASSETS ||--o{ MAINTENANCE_LOGS : "repaired_in"
    CLIENTS ||--o{ ALLOCATIONS : "rents_assets"
```

---

### 2. Backend Files

#### [NEW] [package.json](file:///e:/Asset-Management/backend/package.json)

Contains backend dependencies: `express`, `sequelize`, `pg`, `pg-hstore`, `bcryptjs`, `jsonwebtoken`, `joi`, `winston`, `morgan`, `cors`, `multer` (for asset images), and dev-dependencies (`nodemon`, `sequelize-cli`).

#### [NEW] [server.js](file:///e:/Asset-Management/backend/server.js)

Express app entry point. Sets up Winston logging, Morgan middleware, CORS, routing, and database synchronization.

#### [NEW] [config/db.js](file:///e:/Asset-Management/backend/config/db.js)

Sequelize configuration utilizing environment variables.

#### [NEW] [models/index.js](file:///e:/Asset-Management/backend/models/index.js)

Loader for all Sequelize models and their relationships.

#### [NEW] [models/User.js](file:///e:/Asset-Management/backend/models/User.js)

User model (super admin/staff).

#### [NEW] [models/Asset.js](file:///e:/Asset-Management/backend/models/Asset.js)

Asset model with JSONB `specifications` and `current_status` (Available, Leased, Maintenance, Retired).

#### [NEW] [models/AssetImage.js](file:///e:/Asset-Management/backend/models/AssetImage.js)

Saves image file paths for assets.

#### [NEW] [models/Client.js](file:///e:/Asset-Management/backend/models/Client.js)

Client model storing person/company details, contact info, and addresses (street, state, city, zip).

#### [NEW] [models/Allocation.js](file:///e:/Asset-Management/backend/models/Allocation.js)

Tracks handover date, expected return, return conditions, and client association.

#### [NEW] [models/MaintenanceLog.js](file:///e:/Asset-Management/backend/models/MaintenanceLog.js)

Tracks upgrades (RAM/SSD) and repairs, cost, and date.

#### [NEW] [seeders/seed.js](file:///e:/Asset-Management/backend/seeders/seed.js)

Seed script to populate a default Super Admin user (`admin@assetflow.com` / password `adminpassword`) and some sample assets/clients to showcase the data immediately.

#### [NEW] [middlewares/auth.js](file:///e:/Asset-Management/backend/middlewares/auth.js)

JWT token validation middleware to protect private API endpoints.

#### [NEW] [controllers/authController.js](file:///e:/Asset-Management/backend/controllers/authController.js)

Admin authentication logic (Login, get profile).

#### [NEW] [controllers/assetController.js](file:///e:/Asset-Management/backend/controllers/assetController.js)

CRUD endpoints for assets. Includes file upload handler for multiple images, status transition logic, specs updating, and maintenance log registration.

#### [NEW] [controllers/clientController.js](file:///e:/Asset-Management/backend/controllers/clientController.js)

CRUD endpoints for leasing clients.

#### [NEW] [controllers/allocationController.js](file:///e:/Asset-Management/backend/controllers/allocationController.js)

Handles asset allocations, lease checkouts, returns (with conditions), and filtering by state/city/location.

#### [NEW] [controllers/dashboardController.js](file:///e:/Asset-Management/backend/controllers/dashboardController.js)

Aggregates dashboard stats: total assets, active leases, utilization rates, maintenance counts, and monthly revenue data.

---

### 3. Frontend Files

#### [NEW] [package.json](file:///e:/Asset-Management/frontend/package.json)

React dependencies: `@reduxjs/toolkit`, `react-redux`, `@tanstack/react-query`, `formik`, `yup`, `framer-motion`, `lucide-react` (icons), `recharts` (charts), and dev-dependencies (`vite`, `tailwindcss`).

#### [NEW] [vite.config.js](file:///e:/Asset-Management/frontend/vite.config.js)

Vite dev server config with proxy to bypass CORS during local dev.

#### [NEW] [src/index.css](file:///e:/Asset-Management/frontend/src/index.css)

Tailwind v4 base, components, and utilities imports.

#### [NEW] [src/App.jsx](file:///e:/Asset-Management/frontend/src/App.jsx)

Main router and provider wrapper (Redux + React Query).

#### [NEW] [src/components/Sidebar.jsx](file:///e:/Asset-Management/frontend/src/components/Sidebar.jsx)

Left sidebar navigation panel matching the Stitch design (Dashboard, Assets, Leases, Maintenance, Clients, Settings) with active state indicators.

#### [NEW] [src/components/Topbar.jsx](file:///e:/Asset-Management/frontend/src/components/Topbar.jsx)

Top bar containing page headers, search bar, settings, alerts, and admin avatar.

#### [NEW] [src/pages/Login.jsx](file:///e:/Asset-Management/frontend/src/pages/Login.jsx)

Modern minimal centered login screen matching the Stitch mockup, with Formik form and Yup validation.

#### [NEW] [src/pages/Dashboard.jsx](file:///e:/Asset-Management/frontend/src/pages/Dashboard.jsx)

Dashboard screen featuring:

- 4 high-fidelity KPI metric cards.
- Interactive Recharts Area Chart showing rental timelines.
- Recharts Pie Chart showing Asset status distributions.
- Recent Allocations data table.

#### [NEW] [src/pages/AssetDirectory.jsx](file:///e:/Asset-Management/frontend/src/pages/AssetDirectory.jsx)

Asset directory listing:

- Technical search (Serial/MAC).
- Dropdowns to filter by Category, Status, State, and City.
- Grid/List toggles showing device pictures.
- Actions to view history, edit, or allocate.

#### [NEW] [src/pages/AssetDetail.jsx](file:///e:/Asset-Management/frontend/src/pages/AssetDetail.jsx)

Detailed asset view:

- Left Column: Specs card, product photo carousel, maintenance log table, "Log Repair/Upgrade" form modal.
- Right Column: Current leasing customer card (name, address, state, phone), lease timeline history showing past handover and return conditions.

#### [NEW] [src/pages/Leases.jsx](file:///e:/Asset-Management/frontend/src/pages/Leases.jsx)

Manage allocations, submit new allocations (attaching customer address, state, handover condition), and handle returns.

---

### 4. Infrastructure & Deployment

#### [NEW] [docker-compose.yml](file:///e:/Asset-Management/docker-compose.yml)

Runs 4 services:

1. `db`: PostgreSQL image with mapped local volume `/postgres_data`.
2. `backend`: Dockerized Express service. Runs migrations and seeds on startup. Exposes port `5000`.
3. `frontend`: Dockerized React build, served statically or dynamically.
4. `nginx`: Reverse proxy routing requests to `frontend` or `backend` under a single port (`80`).

#### [NEW] [backend/Dockerfile](file:///e:/Asset-Management/backend/Dockerfile)

Node.js alpine container setup for production backend.

#### [NEW] [frontend/Dockerfile](file:///e:/Asset-Management/frontend/Dockerfile)

Vite build container, producing static output.

#### [NEW] [nginx/nginx.conf](file:///e:/Asset-Management/nginx/nginx.conf)

Configures routing rules for reverse proxying.

---

## Verification Plan

### Automated Tests

1. **Database Connection Test:** Validate Sequelize loads and synchronizes models.
2. **API Endpoint Integration Tests:** Run Postman/Newman collections or Jest integration tests on endpoint protection and CRUD functions.

### Manual Verification

1. **Admin Login:** Start the backend and frontend dev servers locally, check login access to `admin@gmail.com` with password `12345678`. Verify wrong passwords block access.
2. **Asset Lifecycle Verification:**
   - Add a laptop with Serial No and MAC Address. Verify image upload functionality.
   - Allocate the laptop to Acmdide Corporation (San Francisco, California). Check that its status changes to "Leased" and details are correct.
   - Log a RAM upgrade on the laptop. Verify the SSD upgrade cost and specs update on the details page.
   - Return the laptop. Log condition as "Fair (minor scratches)". Verify the lease moves to the Timeline History and the asset status reverts to "Available".
3. **Filtering check:**
   - Filter assets by category "CPU" or status "In Repair".
   - Filter leases by Location "California" or "Texas" and verify only clients in those locations are displayed.
