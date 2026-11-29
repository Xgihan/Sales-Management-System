# Sales Management System - Architecture & Design Document

## 1. High-Level Architecture Overview

The system follows a three-tier decoupled client-server architecture built on the MERN stack:

```
┌────────────────────────────────────────────────────────┐
│                   React.js Frontend                    │
│      (Vite + React Router + Material UI + CSS3)        │
└───────────────────────────┬────────────────────────────┘
                            │ REST APIs (JSON / JWT)
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Node.js / Express                    │
│   (Middlewares, Controllers, Service Layer, Zod)       │
└───────────────────────────┬────────────────────────────┘
                            │ Mongoose ODM / Transactions
                            ▼
┌────────────────────────────────────────────────────────┐
│                   MongoDB Database                     │
│    (Collections, Indexes, Aggregations, Sessions)      │
└────────────────────────────────────────────────────────┘
```

---

## 2. Backend Design Patterns

### 2.1 Layered Architecture
1. **Routes Layer (`src/routes/`):** Defines HTTP methods, endpoints, parameter bindings, and attaches authentication and role-based middleware.
2. **Controller Layer (`src/controllers/`):** Extracts incoming requests, delegates business operations to services, uses `catchAsync` to bubble unhandled promises, and emits standardized `ApiResponse` payloads.
3. **Service Layer (`src/services/`):** Encapsulates pure business logic, database queries, atomic transaction lifecycles, and calculation formulas. Keeps controllers thin and testable.
4. **Validation Layer (`src/validators/`):** Enforces strict Zod schema constraints on body, query, and path parameters before execution reaches controllers.
5. **Data Access Layer (`src/models/`):** Defines Mongoose schemas with field validations, indexes, references, virtuals, and lifecycle hooks (e.g. password hashing).

### 2.2 Atomic Transactions & Data Consistency
- Sales processing, sales cancellation, and refunds use MongoDB sessions and multi-document ACID transactions.
- Stock deduction and stock movements are written in the same transaction as the sale record, guaranteeing zero partial states.

---

## 3. Frontend Architecture

### 3.1 Modular Organization
```
client/src/
├── assets/         # Static imagery and logos
├── components/
│   ├── common/     # DataTable, StatCard, PageHeader, StatusBadge, Dialogs
│   └── layout/     # Sidebar, Header
├── context/        # AuthContext providing JWT session state
├── hooks/          # Custom utility hooks (useAuth, useFetch, useDebounce)
├── layouts/        # AdminLayout with Sidebar+Header, AuthLayout
├── pages/          # Domain-specific views (Dashboard, POS, Sales, Products, etc.)
├── routes/         # AppRoutes, PrivateRoute with RBAC guards
├── services/       # Axios API integration modules
├── styles/         # CSS variables and standard responsive CSS3
└── utils/          # Formatting helpers (currencies, dates)
```

### 3.2 Styling Strategy
- Compliant with project restrictions: **Standard CSS3 only** without Tailwind or Bootstrap.
- CSS Custom Properties defined in `src/styles/variables.css` for consistent design tokens across themes and screen breakpoints.
- Material UI components integrated seamlessly with custom CSS stylesheets.
