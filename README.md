# FlowERP — Wholesale & Distribution Operations Portal

![Node.js](https://img.shields.io/badge/Node.js-20.x-green.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg)
![Express](https://img.shields.io/badge/Express-4.21-lightgrey.svg)
![React](https://img.shields.io/badge/React-18.3-cyan.svg)
![Vite](https://img.shields.io/badge/Vite-5.4-purple.svg)
![Prisma](https://img.shields.io/badge/Prisma-5.22-darkblue.svg)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-teal.svg)

**FlowERP** is an internal **Mini ERP + CRM Operations Portal** engineered for wholesale and industrial distribution companies. It coordinates multi-role employee workflows across Sales, Warehouse, and Accounts teams. The system manages customer lifecycle interactions, tracks warehouse inventory with strict audit trails, prevents negative stock situations, and executes atomic sales delivery challans with historical price snapshots and PDF invoice generation.

---

## 1. System Architecture & Data Flow

```
┌────────────────────────────────────────────────────────┐
│               Client Layer (React + Vite)              │
│  - Responsive Enterprise Admin UI with Tailwind CSS    │
│  - RoleGate Protected Navigation & 1-Click Role Switch │
│  - Live Telemetry & Real-Time Stock Availability Check │
└───────────────────────────┬────────────────────────────┘
                            │ REST API (JSON / Bearer JWT)
                            ▼
┌────────────────────────────────────────────────────────┐
│            Backend Layer (Express + TypeScript)        │
│  - Centralized JWT Authentication & RBAC Middleware    │
│  - Zod Request Body & Query Validation Pipelines       │
│  - Transactional Business Services ($transaction)      │
│  - PDFKit Delivery Challan / Invoice Generator Engine  │
└───────────────────────────┬────────────────────────────┘
                            │ Prisma ORM
                            ▼
┌────────────────────────────────────────────────────────┐
│            Database Layer (PostgreSQL)                 │
│  - Users, Customers, Follow-ups, Products,             │
│    Inventory Movements, Challans, Challan Item Snapshots│
└────────────────────────────────────────────────────────┘
```

---

## 2. Core Features & Capabilities

### 🔐 1. Authentication & Role-Based Access Control (RBAC)
- Secure JWT-based authentication with bcrypt-hashed passwords.
- Role-based permissions enforced both at the **Backend API middleware** and **Frontend RoleGates**.
- **1-Click Evaluator Switcher** on the login screen and top navbar to quickly test between **Admin**, **Sales**, **Warehouse**, and **Accounts** roles.

### 👥 2. Customer Relationship Management (CRM)
- Manage Wholesale, Distributor, and Retail accounts.
- Search by customer name, company, mobile number, or GSTIN.
- Filter by status (`ACTIVE`, `LEAD`, `INACTIVE`) and customer classification.
- Customer Detail View with interactive **Follow-Up Timeline logger** (recording notes, next action date, and author attribution) and linked Challans history.

### 📦 3. Product Catalog & Inventory Management
- SKU tracking with categories, unit prices, minimum alert thresholds, and warehouse rack locations.
- **Low Stock Detection**: Real-time visual alerts when `currentStock <= minStockAlert`.
- **Strict Inventory Audit Trail**: Every stock change creates an `IN` or `OUT` movement with mandatory reasons (`RESTOCK`, `CHALLAN_CONFIRMATION`, `CHALLAN_CANCELLATION`, `MANUAL_ADJUSTMENT`).
- **Negative Stock Prevention**: Stock can never drop below zero.

### 📄 4. Sales Challan Workflow & Transaction Safety
- Multi-item dynamic challan builder with live customer selection.
- **Historical Snapshot Preservation**: Freezes product name, SKU, and unit price at the time of challan issuance so future price changes never distort historical records.
- **Draft Mode**: Allocates sequential challan numbers (`CH-2026-00001`) without reducing warehouse stock.
- **Confirmation Mode**: Uses an atomic PostgreSQL transaction (`prisma.$transaction`). Verifies stock for all line items simultaneously. If any product has insufficient stock, the entire confirmation rolls back with an informative error.
- **Cancellation Mode**: Automatically returns stock to the warehouse with audited `IN` movements if a confirmed challan is cancelled.
- **Dual PDF Generation**: Server-side binary PDF stream (`/api/challans/:id/pdf`) and client-side fast PDF export (`jsPDF`).

### 📊 5. Operational Command Dashboard
- Live aggregated metrics: Total Customers, Inventory Valuation (INR), Low Stock Alert counts, Confirmed Revenue, and Draft vs. Confirmed Challan counters.
- Real-time recent stock movements feed and upcoming CRM follow-up reminders.

---

## 3. Role-Based Access Matrix

| Module / Action | Admin | Sales | Warehouse | Accounts |
| :--- | :---: | :---: | :---: | :---: |
| **Operational Dashboard** | ✅ Full | ✅ Full | ✅ Full | ✅ Full |
| **View Customers** | ✅ | ✅ | ✅ | ✅ |
| **Add / Edit Customers** | ✅ | ✅ | ❌ | ❌ |
| **Log CRM Follow-Ups** | ✅ | ✅ | ❌ | ❌ |
| **View Products & Stock** | ✅ | ✅ | ✅ | ✅ |
| **Add / Edit Products** | ✅ | ❌ | ✅ | ❌ |
| **Manual Stock IN/OUT Adjustments** | ✅ | ❌ | ✅ | ❌ |
| **Create Sales Challans (Draft)** | ✅ | ✅ | ❌ | ❌ |
| **Confirm Challan (Stock Deduction)** | ✅ | ✅ | ❌ | ❌ |
| **Cancel Challan (Stock Restoration)** | ✅ | ❌ | ❌ | ✅ |
| **Export / Download Invoices & PDF** | ✅ | ✅ | ✅ | ✅ |

---

## 4. Test Demo Credentials

The database comes pre-seeded with realistic enterprise distribution data (Apex Electrical & Industrial Supplies LLP).

| Role | Email Address | Password | Intended Workflow Scope |
| :--- | :--- | :--- | :--- |
| **👑 Admin** | `admin@flowerp.com` | `Admin@123` | Master access across all modules & settings |
| **💼 Sales** | `sales@flowerp.com` | `Sales@123` | Customer CRM, Follow-ups, Create & Confirm Challans |
| **📦 Warehouse** | `warehouse@flowerp.com` | `Warehouse@123` | Product catalog, Stock adjustments, Movement logs |
| **📊 Accounts** | `accounts@flowerp.com` | `Accounts@123` | Financial telemetry, Challan review, Cancellations & PDFs |

---

## 5. Technology Stack

- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM, JWT, BcryptJS, Zod, PDFKit.
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Axios, jsPDF.
- **Database**: PostgreSQL (Prisma Client). Compatible with local Postgres, Docker, Neon, Supabase, and Render PostgreSQL.
- **DevOps**: Docker, Docker Compose, GitHub Actions CI.

---

## 6. Local Setup & Installation

### Prerequisites
- Node.js 18+ or 20+
- PostgreSQL database instance (or use Docker Compose)

### 1. Clone the repository
```bash
git clone <repo_url>
cd FundsRoom
```

### 2. Configure Environment Variables
Create `.env` in the `server` directory:
```bash
# server/.env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/flowerp?schema=public"
JWT_SECRET="flowerp_super_secret_jwt_key_enterprise_2026"
JWT_EXPIRES_IN="7d"
FRONTEND_URL="http://localhost:5173"
```

Create `.env` in the `client` directory:
```bash
# client/.env
VITE_API_URL="http://localhost:5000/api"
```

### 3. Install Dependencies & Setup Database
```bash
# Install Server Dependencies & Generate Prisma Client
cd server
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed

# Install Frontend Dependencies
cd ../client
npm install
```

### 4. Run Development Servers
```bash
# Terminal 1: Start Backend (Runs on http://localhost:5000)
cd server
npm run dev

# Terminal 2: Start Frontend (Runs on http://localhost:5173)
cd client
npm run dev
```

---

## 7. Docker Quickstart

To run the entire stack (PostgreSQL + Backend API + Frontend) with a single command:
```bash
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- PostgreSQL: `localhost:5432`

---

## 8. API Documentation & Postman Collection

A complete Postman collection and environment are provided in the `/postman` folder:
1. `postman/FlowERP.postman_collection.json`
2. `postman/FlowERP.postman_environment.json`

### Key Endpoints:
- `POST /api/auth/login` — Authenticate and receive JWT token.
- `GET  /api/auth/me` — Get active user profile and role.
- `GET  /api/customers` — List customers with pagination & status filters.
- `POST /api/customers` — Create customer account.
- `GET  /api/customers/:id` — Get customer profile with follow-up history.
- `POST /api/customers/:id/follow-ups` — Record a follow-up note.
- `GET  /api/products` — List products with low-stock filter.
- `POST /api/products` — Create product in catalog.
- `POST /api/inventory/movements` — Log manual IN/OUT stock adjustment.
- `GET  /api/inventory/movements` — Fetch movement audit logs.
- `GET  /api/challans` — List delivery challans.
- `POST /api/challans` — Create draft or confirmed challan.
- `POST /api/challans/:id/confirm` — Atomic transaction confirmation & stock deduction.
- `POST /api/challans/:id/cancel` — Cancel challan & restock.
- `GET  /api/challans/:id/pdf` — Stream official PDF delivery note.
- `GET  /api/dashboard/metrics` — Aggregate operational KPIs.

---

## 9. Production Deployment Guide

### Deploying Database (Neon / Supabase / Render)
1. Provision a free PostgreSQL instance on [Neon.tech](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy the PostgreSQL connection URI.

### Deploying Backend (Render / Railway / Fly.io)
1. Connect your GitHub repository to Render / Railway.
2. Root Directory: `server`
3. Build Command: `npm install && npx prisma generate && npm run build`
4. Start Command: `npx prisma db push && npm run prisma:seed && node dist/app.js`
5. Set Environment Variables:
   - `DATABASE_URL`: Your PostgreSQL URI
   - `JWT_SECRET`: Secure 32+ character random string
   - `FRONTEND_URL`: Deployed frontend URL

### Deploying Frontend (Vercel / Netlify / Render)
1. Connect repository to Vercel / Netlify.
2. Root Directory: `client`
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Environment Variable:
   - `VITE_API_URL`: `https://your-backend-url.onrender.com/api`

---

## 10. Business Assumptions
1. **GST Calculation**: Standard Indian Goods & Services Tax (GST) is set at 18% by default with customizable per-challan rates.
2. **Snapshot Immutability**: Historical Challan Items freeze prices at point-of-sale to prevent financial reporting distortion from subsequent product price updates.
3. **Negative Stock Safeguard**: Stock cannot be manually adjusted or challan-dispatched below 0.

---

## 11. Verification & Testing

Run backend and frontend typechecks:
```bash
npm run lint
```
Both backend (`server`) and frontend (`client`) compile with 0 TypeScript errors.

---

## 12. Author & Submission

- **Author**: Ameet Shankargouda Munavalli
- **GitHub Profile**: [@ameet-s-m](https://github.com/ameet-s-m)
- **Repository**: [https://github.com/ameet-s-m/flow-erp](https://github.com/ameet-s-m/flow-erp)
- **Case Study**: Mini ERP + CRM Operations Portal

