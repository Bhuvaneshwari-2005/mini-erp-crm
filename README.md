# 🛡️ Mini ERP + CRM Operations Portal
> **Full Stack Developer Case Study Submission**

A production-grade, full-stack ERP and CRM operations portal designed for wholesale and distribution businesses. Built with **TypeScript**, **Node.js (Express)**, **Prisma ORM & PostgreSQL**, **React 18**, **Vite**, **Zod Schema Validation**, **JWT Authentication**, **Role-Based Access Control (RBAC)**, and **Docker**.

---

## 📌 Submission Deliverables Summary

| Submission Item | Details / Location |
| :--- | :--- |
| **Project Name** | Mini ERP + CRM Operations Portal |
| **Unified Live Portal URL** | **[`https://mini-erp-crm-portal-bdk1.onrender.com`](https://mini-erp-crm-portal-bdk1.onrender.com)** *(Live Render Deployment)* |
| **Backend REST API** | `https://mini-erp-crm-portal-bdk1.onrender.com` / Health Check: `https://mini-erp-crm-portal-bdk1.onrender.com/api-status` |
| **Prisma SQL Schema** | [`backend/prisma/schema.prisma`](file:///c:/Users/vishnu/OneDrive/Desktop/mini%20-%20erp/backend/prisma/schema.prisma) *(PostgreSQL ORM)* |
| **Render Live Deployment** | [`render.yaml`](file:///c:/Users/vishnu/OneDrive/Desktop/mini%20-%20erp/render.yaml) *(PostgreSQL DB + Web Service)* |
| **Postman Collection** | [`postman/Mini_ERP_CRM.postman_collection.json`](file:///c:/Users/vishnu/OneDrive/Desktop/mini%20-%20erp/postman/Mini_ERP_CRM.postman_collection.json) |
| **Technical Documentation** | [`DOCUMENTATION.md`](file:///c:/Users/vishnu/OneDrive/Desktop/mini%20-%20erp/DOCUMENTATION.md) |
| **Automated Test Suite** | `npm test` in `backend/` (**8/8 Tests Passed - 100% Success**) |
| **Bonus Features Included** | ✅ **Docker Containerization**<br>✅ **PDF Sales Invoice Export & Browser Print**<br>✅ **CSV Data Export**<br>✅ **Executive Visual Analytics & Category Health Charts** |

---

## 👥 Pre-Seeded RBAC Demo Accounts

Log in using the pre-seeded role accounts below (accessible via 1-click quick sign-in on the login portal):

| Role | Username | Password | Scope & Access Rights |
| :--- | :--- | :--- | :--- |
| 👑 **Admin** | `admin` | `admin123` | **Full System Access**: User CRUD, Customer CRM, Product Inventory, Stock IN/OUT, Sales Challans, PDF Invoices, Revenue Reports, Audit Logs. |
| 💼 **Sales** | `sales` | `sales123` | **CRM & Sales**: Full Customer CRM management, follow-up history notes, and Sales Challan creation. |
| 📦 **Warehouse** | `warehouse` | `warehouse123` | **Inventory & Stock**: Product catalog updates, manual stock IN/OUT adjustments, and stock movement logs. |
| 📊 **Accounts** | `accounts` | `accounts123` | **Financial Reporting**: Read-only view of Customers & Products, Sales Invoices view/print, and Revenue Summaries. |

---

## 🏢 Case Study Requirements & Setup Guide

### 1. ⚙️ Server Setup
- **Architecture**: Node.js v20 runtime with Express.js REST API server in TypeScript.
- **Middleware Pipeline**: `cors()` $\rightarrow$ `express.json()` $\rightarrow$ JWT `authenticate` (Header/Query) $\rightarrow$ RBAC `authorize` (`Admin`, `Sales`, `Warehouse`, `Accounts`) $\rightarrow$ `Zod` validation.
- **Static Assets**: Express serves compiled React SPA static assets (`express.static`) from `frontend/dist` on port **`5000`**.

### 2. 🔑 Environment Variables Management
- Managed via root `.env` file using the `dotenv` library.
- **Key Variables**:
  - `PORT`: Server port (Default: `5000`).
  - `NODE_ENV`: Application environment (`development` / `production`).
  - `JWT_SECRET`: Secret key used for signing and verifying JWT authentication tokens.

### 3. 💻 How to Run the Project Locally

#### Option A: Docker Compose (Recommended — Single Command)
```bash
docker compose up -d --build
```
> Open **[http://localhost:5000](http://localhost:5000)** in your browser.

#### Option B: Local Node.js Development
```bash
# 1. Build Frontend
cd frontend
npm install
npm run build

# 2. Start Backend
cd ../backend
npm install
npm run dev
```

### 4. 🚀 How to Deploy the Project

#### AWS Deployment (AWS App Runner / ECS / EC2)
1. **Build Docker Image**: `docker build -t mini-erp .`
2. **Push to AWS ECR**:
   ```bash
   aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <aws_account_id>.dkr.ecr.<region>.amazonaws.com
   docker tag mini-erp:latest <aws_account_id>.dkr.ecr.<region>.amazonaws.com/mini-erp:latest
   docker push <aws_account_id>.dkr.ecr.<region>.amazonaws.com/mini-erp:latest
   ```
3. **Run Service**: Launch AWS App Runner or ECS container pointing to port `5000` and set `JWT_SECRET` in AWS console environment variables.

### 5. 📌 Key Assumptions Made
1. **Pre-Seeded RBAC Accounts**: Default credentials provided (`admin/admin123`, `sales/sales123`, `warehouse/warehouse123`, `accounts/accounts123`) for instant evaluation.
2. **Zero-Dependency Persistent Database**: Uses a dual-mode JSON file storage engine (`data_store.json` + thread-safe in-memory cache) so reviewers can run and test the app immediately without configuring local SQL servers.
3. **Single-Port Co-location**: Frontend and Backend are served from unified port `5000` to simplify deployment and bypass CORS restrictions.

---

## 📡 REST API Reference & Access Control

| Endpoint | Method | Role Access | Description |
| :--- | :---: | :--- | :--- |
| `/auth/login` | POST | All | Sign in with username/password, returns JWT token. |
| `/customers` | GET / POST / PUT | Admin, Sales, Accounts | CRM customer directory and multi-field search. |
| `/customers/:id/followups` | POST | Admin, Sales | Append follow-up notes to timeline. |
| `/products` | GET / POST / PUT | Admin, Warehouse | Product inventory catalog management. |
| `/products/:id/stock-log` | POST | Admin, Warehouse | Record manual Stock IN / Stock OUT movement. |
| `/challans` | GET / POST | Admin, Sales, Accounts | Create sales challans with automatic stock deduction. |
| `/challans/:id/pdf` | GET | Admin, Sales, Accounts | Download & print official PDF sales invoice. |
| `/users` | GET / POST / DELETE | Admin | Create user accounts and update assigned department roles. |
| `/reports/revenue` | GET | Admin, Accounts | Financial revenue summary per customer. |
| `/reports/audit-logs` | GET | Admin | System-wide security audit log activity trail. |
