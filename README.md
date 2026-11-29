# Sales Management System (MERN Stack)

A full-stack web-based Sales Management System designed to help small and medium-sized businesses manage products, inventory, customers, sales transactions, invoices, and business performance through a centralized dashboard.

The application provides role-based access for administrators, managers, and sales staff. It is developed using the MERN stack with a responsive React frontend, Node.js and Express.js backend, and MongoDB database.

---

## 1. Project Overview

### Project Name
Sales Management System

### Project Type
Full-Stack Web Application

### Technology Stack
MERN (MongoDB, Express.js, React.js, Node.js)

### Project Objective

The main objective is to develop a professional sales management application that simplifies daily business operations, improves inventory accuracy, maintains sales records, and provides useful business insights.

### Main Goals

- Manage products and product categories.
- Maintain accurate inventory records.
- Manage customer information.
- Process sales transactions.
- Generate invoices and receipts.
- Track sales performance.
- Monitor business revenue and profits.
- Generate reports and analytics.
- Provide secure role-based access.

---

## 2. Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | Frontend application |
| JavaScript (ES6+) | Application logic |
| HTML5 | Application structure |
| CSS3 | Custom styling and responsive design |
| Material UI (MUI) | UI component library |
| React Router DOM | Client-side routing |
| Axios | HTTP requests |
| Recharts | Dashboard charts |
| React Hook Form | Form management |
| Zod | Form and data validation |
| React Toastify | Notifications and alerts |
| Lucide React | Icons |

**CSS requirement:** Use standard CSS3 for all custom styling. Do not use Tailwind CSS, Bootstrap, or another utility-first CSS framework. Material UI is permitted for reusable interface components, but application layouts, colors, spacing, typography, responsive styles, and visual customization must be implemented using regular CSS.

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB | NoSQL database |
| Mongoose | MongoDB object modeling |
| JSON Web Token (JWT) | Authentication |
| bcryptjs | Password hashing |
| Zod | API request validation |
| Helmet | Security headers |
| CORS | Cross-origin configuration |
| Express Rate Limit | Request rate limiting |
| dotenv | Environment variables |

### Development & Testing Tools

- Visual Studio Code
- Postman
- MongoDB Compass
- MongoDB Atlas
- Git and GitHub
- npm

---

## 3. User Roles & Permissions

The application supports three user roles.

### 3.1 Admin

The administrator has full access to the application.

Permissions:
- View the main dashboard.
- Create, update, deactivate, and manage user accounts.
- Assign user roles.
- Manage products and categories.
- Manage inventory.
- Manage customers.
- Create and view sales.
- Process authorized refunds.
- View all sales reports.
- Access audit logs.
- Manage system settings.

### 3.2 Manager

The manager is responsible for daily business operations.

Permissions:
- View dashboard analytics.
- Manage products and categories.
- Manage inventory and stock adjustments.
- Manage customers.
- Create and view sales.
- Process authorized refunds.
- View business reports.
- View employee sales performance.

Managers cannot manage administrator accounts or change critical system-wide settings.

### 3.3 Sales Staff

Sales staff can perform daily sales operations.

Permissions:
- View permitted dashboard information.
- View available products.
- View product stock availability.
- Register and manage customers.
- Create sales transactions.
- Generate invoices.
- View their own sales history.
- View their own sales performance.

Sales staff cannot manage users, change inventory manually, or process refunds.

**Security requirement:** All permissions must be enforced by backend middleware. Hiding frontend buttons alone is not sufficient.

---

## 4. Functional Requirements

### FR-01: Authentication & User Management

- FR-01.1: Users must be able to log in using email and password.
- FR-01.2: Users must be able to log out.
- FR-01.3: The system must support JWT-based authentication.
- FR-01.4: Passwords must be securely hashed.
- FR-01.5: Admin must be able to create user accounts.
- FR-01.6: Admin must be able to update and deactivate user accounts.
- FR-01.7: Admin must be able to assign roles.
- FR-01.8: Users must be able to update their profile information.
- FR-01.9: Users must be able to change their passwords.
- FR-01.10: The application must protect private routes.

### FR-02: Dashboard Management

Display important business information.

Dashboard statistics:
- Total sales revenue.
- Total sales transactions.
- Total products.
- Total customers.
- Total active users (for authorized roles).
- Low-stock product count.
- Out-of-stock product count.
- Total gross profit where cost data is available.

Dashboard visualizations:
- Daily, weekly, and monthly revenue.
- Sales trends.
- Top-selling products.
- Sales by category.
- Recent transactions.
- Low-stock alerts.

Additional functionality:
- Date-range filtering.
- Role-based dashboard data.
- Dynamic data from MongoDB.

### FR-03: Product Management

- FR-03.1: Add products.
- FR-03.2: View all products.
- FR-03.3: Update product information.
- FR-03.4: Deactivate products.
- FR-03.5: Assign products to categories.
- FR-03.6: Set product cost prices.
- FR-03.7: Set product selling prices.
- FR-03.8: Add product SKU.
- FR-03.9: Upload product images.
- FR-03.10: Search products.
- FR-03.11: Filter products.
- FR-03.12: Support pagination.
- FR-03.13: View stock availability.

Product fields:
- Product name.
- SKU.
- Description.
- Category.
- Cost price.
- Selling price.
- Current stock.
- Reorder level.
- Product image.
- Product status.
- Created date.
- Updated date.

### FR-04: Category Management

- Add categories.
- View categories.
- Update categories.
- Deactivate categories.
- Assign products to categories.
- Search categories.

Category fields:
- Category name.
- Description.
- Status.
- Created date.

### FR-05: Inventory Management

- View current inventory.
- Add stock.
- Adjust stock quantities.
- Automatically deduct stock after completed sales.
- Automatically restore eligible returned stock.
- Display low-stock products.
- Display out-of-stock products.
- Maintain stock movement history.
- Record stock adjustments and reasons.
- Record the user responsible for stock changes.

Stock movement types:
- Stock In.
- Sale Deduction.
- Sale Cancellation.
- Customer Return.
- Manual Adjustment.

### FR-06: Customer Management

- Register customers.
- View customers.
- Update customer information.
- Deactivate customers.
- Search customers.
- Filter customers.
- View customer purchase history.
- View customer purchase totals.

Customer fields:
- Customer name.
- Email.
- Phone number.
- Address.
- Status.
- Created date.

Guest customers should also be supported for sales without requiring customer registration.

### FR-07: Sales / POS Management

This is a core module of the application.

Features:
- Create new sales transactions.
- Search products by name or SKU.
- Select products.
- Add products to a shopping cart.
- Update product quantities.
- Remove products.
- Display available stock.
- Select or register a customer.
- Calculate subtotal.
- Apply discounts.
- Calculate configurable taxes.
- Calculate final payable amount.
- Select payment method.
- Complete a sales transaction.
- Generate a unique invoice number.
- Generate printable invoices.
- View transaction details.

Supported payment methods:
- Cash.
- Card.
- Bank Transfer.

Payment processing is simulated for this project. Do not implement real payment gateway integration unless requested separately.

### FR-08: Sales History

- View all sales transactions based on user permissions.
- Search by invoice number.
- Filter by date range.
- Filter by payment method.
- Filter by sales status.
- View sales details.
- View customer information.
- View purchased products.
- View the employee who processed the sale.
- Print or download invoices.

Transaction statuses:
- Completed.
- Cancelled.
- Partially Refunded.
- Refunded.

### FR-09: Refund & Cancellation Management

- Authorized users can cancel eligible sales.
- Authorized users can process full or partial refunds.
- Refund reasons must be recorded.
- Refund records must be maintained.
- Returned stock must be updated according to return condition.
- Refund amounts must not exceed the refundable amount.
- Refunded quantities must not exceed purchased quantities.
- Sales history must retain cancelled and refunded records.

### FR-10: Reports & Analytics

Generate reports for:

- Daily sales.
- Weekly sales.
- Monthly sales.
- Custom date ranges.
- Product performance.
- Category performance.
- Inventory status.
- Customer purchases.
- Employee sales performance.
- Revenue and gross profit.

Additional features:
- Interactive charts.
- Search and filtering.
- PDF export.
- CSV export.

### FR-11: Notifications

- Display low-stock notifications.
- Display out-of-stock notifications.
- Display important system notifications.
- Allow users to mark notifications as read.
- Display unread notification counts.

### FR-12: Audit Logs

Record important activities, including:

- User login and logout.
- Product creation and updates.
- Product deactivation.
- Stock adjustments.
- Sales creation.
- Sales cancellation.
- Refund processing.
- User management activities.
- System setting changes.

Audit log fields:
- User ID.
- Action.
- Module.
- Description.
- Timestamp.
- Relevant record ID.

### FR-13: System Settings

- Business name.
- Business address.
- Business contact details.
- Business logo.
- Currency configuration (default: LKR; monetary values display as `Rs. 1,250.00`).
- Tax configuration.
- Invoice prefix and numbering.
- Low-stock default configuration.

---

## 5. Non-Functional Requirements

### NFR-01: Performance

- Normal pages should load within 3 seconds under expected conditions.
- API requests should respond within 2 seconds under normal conditions.
- Database queries must be optimized.
- Implement pagination for large datasets.
- Avoid unnecessary frontend re-rendering.
- Dashboard calculations should use efficient MongoDB aggregation.

### NFR-02: Security

- Use JWT authentication.
- Hash passwords using bcryptjs.
- Implement role-based authorization.
- Validate requests on the backend.
- Use Helmet security headers.
- Configure CORS securely.
- Implement rate limiting for authentication endpoints.
- Store sensitive values in environment variables.
- Prevent unauthorized access to API endpoints.
- Never expose passwords or sensitive tokens in API responses.
- Protect against common web application vulnerabilities.

### NFR-03: Usability

- Provide a clean and professional interface.
- Use consistent navigation.
- Provide readable typography.
- Display clear validation messages.
- Display loading states.
- Display success and error notifications.
- Provide confirmation dialogs for destructive actions.
- Maintain consistent design across all modules.

### NFR-04: Reliability & Data Integrity

- Prevent negative inventory quantities.
- Prevent sales exceeding available stock.
- Prevent duplicate invoice numbers.
- Ensure sales and stock updates remain consistent.
- Use MongoDB transactions for critical sales and refund operations.
- Handle database errors gracefully.
- Preserve transaction history.
- Provide a backup and recovery strategy.

### NFR-05: Maintainability

- Use a modular project structure.
- Follow consistent naming conventions.
- Implement reusable React components.
- Separate controllers, services, routes, and models.
- Use centralized error handling.
- Maintain readable code.
- Document important APIs.

### NFR-06: Scalability

- Support increasing products, customers, transactions, and users.
- Use database indexes where appropriate.
- Keep frontend and backend independently maintainable.
- Design APIs to support future integrations.

### NFR-07: Compatibility

- Support modern Chrome, Edge, and Firefox browsers.
- Support desktop, tablet, and mobile screens.
- Use responsive CSS.
- Use REST APIs with JSON communication.

### NFR-08: Availability & Recovery

- Handle temporary database connection failures.
- Display meaningful error messages.
- Support recovery using database backups.
- Ensure deployed services can be restarted and monitored.

---

## 6. Business Rules

- BR-01: Every product must have a unique SKU.
- BR-02: Product selling price must be greater than zero.
- BR-03: Product cost price cannot be negative.
- BR-04: Stock quantity cannot be negative.
- BR-05: A sale cannot be completed when stock is insufficient.
- BR-06: Stock must be deducted only after a successful sale.
- BR-07: Each completed sale must have a unique invoice number.
- BR-08: Every sale must record the employee who created it.
- BR-09: Discounts must follow configured business limits.
- BR-10: Taxes must be calculated according to system settings.
- BR-11: Cancelled sales must remain in the database.
- BR-12: Refund amounts cannot exceed the refundable amount.
- BR-13: Refunds must be processed only by authorized users.
- BR-14: Products with existing transaction history must be deactivated instead of permanently deleted.
- BR-15: Stock adjustments must record a reason and responsible user.
- BR-16: Financial values must use consistent decimal precision.
- BR-17: Historical invoices must preserve product names, SKUs, and prices at the time of sale.

---

## 7. Database Design

Use MongoDB with Mongoose.

Create the following collections:

### 7.1 Users

Fields:
- _id
- name
- email
- password
- role
- phone
- isActive
- createdAt
- updatedAt

### 7.2 Products

Fields:
- _id
- name
- sku
- description
- category
- costPrice
- sellingPrice
- stockQuantity
- reorderLevel
- image
- isActive
- createdAt
- updatedAt

### 7.3 Categories

Fields:
- _id
- name
- description
- isActive
- createdAt
- updatedAt

### 7.4 Customers

Fields:
- _id
- name
- email
- phone
- address
- isActive
- createdAt
- updatedAt

### 7.5 Sales

Fields:
- _id
- invoiceNumber
- customer
- items
- subtotal
- discount
- tax
- totalAmount
- paymentMethod
- paymentStatus
- saleStatus
- createdBy
- createdAt
- updatedAt

Each item should preserve:
- product reference
- product name snapshot
- SKU snapshot
- unit price snapshot
- cost price snapshot
- quantity
- discount where applicable
- line total

### 7.6 StockMovements

Fields:
- _id
- product
- movementType
- quantity
- previousQuantity
- newQuantity
- reason
- referenceId
- createdBy
- createdAt

### 7.7 Refunds

Fields:
- _id
- sale
- items
- refundAmount
- reason
- refundMethod
- processedBy
- createdAt

### 7.8 Notifications

Fields:
- _id
- title
- message
- type
- isRead
- recipientRole
- createdAt

### 7.9 AuditLogs

Fields:
- _id
- user
- action
- module
- description
- recordId
- createdAt

### 7.10 Settings

Fields:
- _id
- businessName
- businessAddress
- businessPhone
- businessEmail
- logo
- currency
- taxEnabled
- taxRate
- invoicePrefix
- lowStockThreshold
- updatedAt

Use Mongoose references where appropriate. Apply indexes to unique fields such as user email, product SKU, and invoice number.

Use atomic operations and MongoDB transactions for critical financial and inventory workflows. MongoDB transactions require a replica set or a supported sharded deployment.

---

## 8. Backend API Structure

Use REST API architecture.

Base URL:

`/api/v1`

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/login | User login |
| POST | /auth/logout | User logout |
| GET | /auth/me | Current user |
| PUT | /auth/change-password | Change password |

### Users

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /users | Get users |
| POST | /users | Create user |
| GET | /users/:id | Get user |
| PUT | /users/:id | Update user |
| PATCH | /users/:id/status | Activate/deactivate |

### Products

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /products | Get products |
| POST | /products | Create product |
| GET | /products/:id | Get product |
| PUT | /products/:id | Update product |
| PATCH | /products/:id/status | Update status |
| GET | /products/low-stock | Low-stock products |

### Categories

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /categories | Get categories |
| POST | /categories | Create category |
| PUT | /categories/:id | Update category |
| PATCH | /categories/:id/status | Update status |

### Customers

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /customers | Get customers |
| POST | /customers | Create customer |
| GET | /customers/:id | Get customer |
| PUT | /customers/:id | Update customer |
| GET | /customers/:id/purchases | Purchase history |

### Inventory

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /inventory | Get inventory |
| POST | /inventory/stock-in | Add stock |
| POST | /inventory/adjust | Adjust stock |
| GET | /inventory/movements | Stock history |

### Sales

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /sales | Get sales |
| POST | /sales | Create sale |
| GET | /sales/:id | Get sale details |
| POST | /sales/:id/cancel | Cancel sale |
| POST | /sales/:id/refunds | Process refund |
| GET | /sales/:id/invoice | Get invoice |

### Dashboard & Reports

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /dashboard/summary | Dashboard summary |
| GET | /dashboard/sales-chart | Sales chart |
| GET | /dashboard/top-products | Top products |
| GET | /reports/sales | Sales report |
| GET | /reports/inventory | Inventory report |
| GET | /reports/profit | Profit report |

### Other Modules

Provide appropriate REST endpoints for:
- Notifications.
- Audit logs.
- Business settings.

All list endpoints should support appropriate pagination, search, sorting, and filtering.

---

## 9. Frontend Application Structure

Organize the React application into reusable modules.

Suggested structure:

```text
client/
│
├── public/
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   ├── forms/
│   │   ├── tables/
│   │   ├── charts/
│   │   └── dialogs/
│   │
│   ├── layouts/
│   │   ├── AdminLayout.jsx
│   │   └── AuthLayout.jsx
│   │
│   ├── pages/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── inventory/
│   │   ├── customers/
│   │   ├── sales/
│   │   ├── reports/
│   │   ├── users/
│   │   └── settings/
│   │
│   ├── hooks/
│   ├── context/
│   ├── services/
│   ├── routes/
│   ├── utils/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
│
└── package.json
```

---

## 10. Backend Project Structure

```text
server/
│
├── src/
│   ├── config/
│   ├── controllers/
│   ├── services/
│   ├── models/
│   ├── routes/
│   ├── middlewares/
│   ├── validators/
│   ├── utils/
│   ├── constants/
│   ├── jobs/
│   ├── app.js
│   └── server.js
│
├── uploads/
├── .env
├── .env.example
└── package.json
```

Use:
- Routes for endpoint definitions.
- Controllers for HTTP request and response handling.
- Services for business logic.
- Models for database schemas.
- Middleware for authentication, authorization, and error handling.
- Validators for request validation.
- Utilities for reusable functions.

---

## 11. UI/UX Design Requirements

The application must have a modern, clean, professional admin dashboard design.

### Design Direction

- Modern SaaS dashboard appearance.
- Clean and minimal interface.
- Consistent spacing and typography.
- Professional color palette.
- Clear visual hierarchy.
- Responsive sidebar navigation.
- Reusable cards and tables.
- Consistent form design.
- User-friendly dialogs and dropdowns.

### Suggested Color Palette

| Purpose | Color |
|---|---|
| Primary | #4F46E5 |
| Primary Dark | #3730A3 |
| Secondary | #64748B |
| Background | #F8FAFC |
| Surface | #FFFFFF |
| Main Text | #0F172A |
| Secondary Text | #64748B |
| Border | #E2E8F0 |
| Success | #16A34A |
| Warning | #F59E0B |
| Error | #DC2626 |

### Required Screens

1. Login page.
2. Dashboard.
3. Products list.
4. Add/Edit product form.
5. Categories management.
6. Inventory overview.
7. Stock adjustment page.
8. Customers list.
9. Add/Edit customer form.
10. POS / New sale page.
11. Sales history.
12. Sale details page.
13. Invoice view.
14. Refund management.
15. Reports and analytics.
16. User management.
17. Notifications.
18. Audit logs.
19. Business settings.
20. User profile.

### UI Component Requirements

Use Material UI for:
- AppBar.
- Drawer and sidebar navigation.
- Buttons.
- Text fields.
- Select inputs.
- Dialogs.
- Cards.
- Tables.
- Menus.
- Tabs.
- Tooltips.
- Pagination.
- Snackbar components.

Use Recharts for:
- Line charts.
- Bar charts.
- Pie charts.
- Revenue analytics.

Use Lucide React for consistent icons.

**Important CSS rules:**
- Do not install or use Tailwind CSS.
- Do not install Bootstrap.
- Do not use inline styles for general page styling.
- Use separate CSS files or CSS modules.
- Use CSS variables for design tokens.
- Use responsive media queries.
- Customize MUI components to match the application's design system.

---

## 12. System Validation & Error Handling

Implement frontend and backend validation.

Examples:
- Required fields cannot be empty.
- Email must have a valid format.
- Password must meet minimum security requirements.
- SKU must be unique.
- Selling price must be greater than zero.
- Stock quantity must not be negative.
- Customer phone number must be validated.
- Sales quantities must be positive integers.
- Sale quantity must not exceed available stock.
- Discounts must be within configured limits.
- Refund amount must not exceed the refundable balance.

Use consistent API response structures.

Successful response example:

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {}
}
```

Error response example:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

Implement centralized error handling and meaningful HTTP status codes.

---

## 13. Testing Requirements

### Frontend Testing
- Component rendering tests.
- Form validation tests.
- User interaction tests.
- Protected route tests.

### Backend Testing
- Authentication API tests.
- Authorization tests.
- Product CRUD tests.
- Customer CRUD tests.
- Inventory tests.
- Sales processing tests.
- Refund and cancellation tests.
- Validation and error-handling tests.

### Integration Testing
- Verify the React frontend communicates correctly with Express APIs.
- Verify MongoDB data is stored correctly.
- Verify stock updates after successful sales.
- Verify stock restoration after eligible returns.
- Verify role-based access.

Suggested testing tools:
- Vitest.
- React Testing Library.
- Supertest.
- Playwright.

---

## 14. Environment Configuration

### Backend `.env`

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb://127.0.0.1:27017/sales_management

JWT_SECRET=your_strong_secret_key
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173
```

### Frontend `.env`

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Never commit actual environment files or secret values to GitHub.

---

## 15. Installation & Setup

### Prerequisites

Install:
- Node.js (LTS).
- npm.
- MongoDB Community Server or MongoDB Atlas.
- MongoDB Compass (optional).
- Visual Studio Code.

XAMPP is not required because the application uses MongoDB instead of MySQL.

### Step 1: Create Project

```bash
mkdir sales-management-system
cd sales-management-system
```

### Step 2: Create Frontend

```bash
npm create vite@latest client -- --template react
cd client
npm install
```

Install frontend dependencies according to the selected technology stack.

### Step 3: Create Backend

```bash
cd ..
mkdir server
cd server
npm init -y
```

Install backend dependencies according to the selected technology stack.

### Step 4: Configure MongoDB

- Start MongoDB Community Server or configure MongoDB Atlas.
- Create the database connection string.
- Configure the backend `.env` file.
- Verify the database connection.

For sales and refund operations, configure MongoDB as a replica set to support transactions.

### Step 5: Run Backend

```bash
cd server
npm run dev
```

### Step 6: Run Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Frontend:

`http://localhost:5173`

Backend:

`http://localhost:5000`

---

## 16. Development Phases

### Phase 1 – Project Setup
- Create project structure.
- Configure React and Express.
- Connect MongoDB.
- Configure environment variables.
- Set up authentication.

### Phase 2 – User Interface & Core Management
- Create dashboard layout.
- Implement sidebar navigation.
- Implement product management.
- Implement category management.
- Implement customer management.
- Implement user management.

### Phase 3 – Inventory Management
- Create inventory module.
- Implement stock-in functionality.
- Implement stock adjustment.
- Implement low-stock alerts.
- Implement stock movement history.

### Phase 4 – Sales Management
- Create POS interface.
- Implement shopping cart.
- Implement pricing calculations.
- Implement sales processing.
- Implement invoice generation.
- Implement cancellation and refund workflows.

### Phase 5 – Reports & Analytics
- Implement dashboard charts.
- Implement sales reports.
- Implement inventory reports.
- Implement profit analytics.
- Implement PDF and CSV exports.

### Phase 6 – Testing & Deployment
- Test all modules.
- Fix errors.
- Optimize performance.
- Configure production environment.
- Deploy frontend and backend.
- Configure MongoDB Atlas.
- Prepare final documentation.

---

## 17. Important Development Rules

1. Follow the MERN stack architecture.
2. Use JavaScript, not TypeScript, unless explicitly requested.
3. Use standard CSS3, not Tailwind CSS.
4. Use Material UI as the main React UI component library.
5. Build reusable frontend components.
6. Follow a modular backend architecture.
7. Keep business logic inside service layers.
8. Validate all API requests on the backend.
9. Implement JWT authentication and role-based authorization.
10. Use MongoDB and Mongoose.
11. Use database transactions for critical sales and refund operations.
12. Never use hardcoded dashboard statistics in the completed application.
13. Use realistic database-driven data.
14. Implement proper loading, empty, and error states.
15. Ensure all CRUD operations work correctly.
16. Do not leave nonfunctional buttons or placeholder pages.
17. Do not expose secrets or sensitive information.
18. Test every important workflow before considering a module complete.
19. Keep the application responsive.
20. Update documentation when implementation changes.

---

## 18. Final Project Outcome

The final application should be a fully functional, responsive Sales Management System demonstrating professional full-stack development skills.

The completed system must include:
- Secure authentication.
- Role-based access control.
- Professional dashboard.
- Product and category management.
- Inventory management.
- Customer management.
- POS and sales processing.
- Invoice generation.
- Sales history.
- Refund management.
- Reports and analytics.
- Database integration.
- API validation and error handling.
- Testing.
- Deployment documentation.

The application should be suitable for demonstrating MERN stack development skills in internship applications and technical interviews.

---

**Project:** Sales Management System  
**Architecture:** MERN Stack  
**Frontend:** React.js + Material UI + CSS3  
**Backend:** Node.js + Express.js  
**Database:** MongoDB + Mongoose  
**Status:** Completed & Ready for Production

---

## 19. Quick Start & Execution Guide

### 19.1 Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **MongoDB**: Community Server (v6.0+) running locally or MongoDB Atlas URI

### 19.2 Backend Setup
```bash
# Navigate to backend directory
cd server

# Install dependencies
npm install

# Configure environment (pre-configured in .env)
# MONGODB_URI=mongodb://127.0.0.1:27017/sales_management
# PORT=5000
# JWT_SECRET=your_strong_secret_key_change_in_production

# Add/refresh Sri Lankan grocery sample data (preserves accounts, sales, and settings)
npm run seed

# Run automated tests
npm test

# Start backend development server
npm run dev
# The API will be available at: http://localhost:5000/api/v1
```

The seed command adds 20 grocery products, categories, customers, sample users,
sales, and opening inventory records. It only removes records from the previous
built-in demo catalog when they have no linked sales or stock history. Existing
user accounts and settings are retained; an existing settings document only has
its currency set to LKR.

### 19.3 Frontend Setup
```bash
# Open a new terminal and navigate to client directory
cd client

# Install dependencies
npm install

# Start frontend development server
npm run dev
# The client application will be available at: http://localhost:5173
```

### 19.4 Default Login Credentials

| Role | Email | Password | Access Level |
|---|---|---|---|
| **Admin** | `admin@salesms.com` | `Admin@123` | Full administrative control, user management, audit logs, business settings |
| **Manager** | `manager@salesms.com` | `Manager@123` | Inventory, restocking, stock adjustments, reports, refunds, sales history |
| **Sales Staff** | `sales@salesms.com` | `Sales@123` | POS terminal, customer management, sale processing, invoice generation |

---

## 20. Documentation Links

- [REST API Documentation](file:///c:/Sales%20Management%20System/docs/API_DOCUMENTATION.md)
- [Architecture & Design Guide](file:///c:/Sales%20Management%20System/docs/ARCHITECTURE.md)
