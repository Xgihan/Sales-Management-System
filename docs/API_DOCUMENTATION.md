# Sales Management System - REST API Documentation

Base URL: `http://localhost:5000/api/v1`

All protected endpoints require a valid JWT Bearer token in the `Authorization` header:
```http
Authorization: Bearer <your_jwt_token>
```

---

## 1. Authentication (`/auth`)

### 1.1 Login
- **Endpoint:** `POST /auth/login`
- **Access:** Public (Rate limited: 20 req / 15 min)
- **Request Body:**
  ```json
  {
    "email": "admin@salesms.com",
    "password": "Admin@123"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Login successful.",
    "data": {
      "user": {
        "_id": "64f...",
        "name": "System Admin",
        "email": "admin@salesms.com",
        "role": "admin",
        "phone": "+94 77 123 4567",
        "isActive": true
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```

### 1.2 Get Current User
- **Endpoint:** `GET /auth/me`
- **Access:** Authenticated (All roles)
- **Response (200 OK):** Current user object.

### 1.3 Change Password
- **Endpoint:** `PUT /auth/change-password`
- **Access:** Authenticated (All roles)
- **Request Body:**
  ```json
  {
    "currentPassword": "Admin@123",
    "newPassword": "NewAdminPass@456"
  }
  ```

### 1.4 Logout
- **Endpoint:** `POST /auth/logout`
- **Access:** Authenticated (All roles)

---

## 2. User Management (`/users`)

### 2.1 List Users
- **Endpoint:** `GET /users`
- **Access:** `admin`, `manager`
- **Query Params:** `page`, `limit`, `search`, `role`, `isActive`

### 2.2 Create User
- **Endpoint:** `POST /users`
- **Access:** `admin` only
- **Request Body:**
  ```json
  {
    "name": "John Doe",
    "email": "john@salesms.com",
    "password": "Password@123",
    "role": "sales_staff",
    "phone": "+94 77 111 2233"
  }
  ```

### 2.3 Get User by ID
- **Endpoint:** `GET /users/:id`
- **Access:** `admin`, `manager`

### 2.4 Update User
- **Endpoint:** `PUT /users/:id`
- **Access:** `admin`

### 2.5 Toggle User Active Status
- **Endpoint:** `PATCH /users/:id/status`
- **Access:** `admin`

---

## 3. Product Management (`/products`)

### 3.1 List Products
- **Endpoint:** `GET /products`
- **Access:** Authenticated (All roles)
- **Query Params:** `page`, `limit`, `search`, `category`, `isActive`, `lowStock`

### 3.2 Get Low-Stock Products
- **Endpoint:** `GET /products/low-stock`
- **Access:** Authenticated (All roles)

### 3.3 Create Product
- **Endpoint:** `POST /products`
- **Access:** `admin`, `manager`
- **Content-Type:** `multipart/form-data` or `application/json`
- **Fields:** `name`, `sku`, `description`, `category`, `costPrice`, `sellingPrice`, `stockQuantity`, `reorderLevel`, `image` (file)

### 3.4 Update Product
- **Endpoint:** `PUT /products/:id`
- **Access:** `admin`, `manager`

### 3.5 Toggle Product Status
- **Endpoint:** `PATCH /products/:id/status`
- **Access:** `admin`, `manager`

---

## 4. Category Management (`/categories`)

### 4.1 List Categories
- **Endpoint:** `GET /categories`
- **Access:** Authenticated (All roles)
- **Query Params:** `page`, `limit`, `search`, `isActive`

### 4.2 Create Category
- **Endpoint:** `POST /categories`
- **Access:** `admin`, `manager`
- **Request Body:** `{ "name": "Electronics", "description": "Electronic gadgets" }`

### 4.3 Update Category
- **Endpoint:** `PUT /categories/:id`
- **Access:** `admin`, `manager`

### 4.4 Toggle Category Status
- **Endpoint:** `PATCH /categories/:id/status`
- **Access:** `admin`, `manager`

---

## 5. Customer Management (`/customers`)

### 5.1 List Customers
- **Endpoint:** `GET /customers`
- **Access:** Authenticated (All roles)
- **Query Params:** `page`, `limit`, `search`, `isActive`

### 5.2 Create Customer
- **Endpoint:** `POST /customers`
- **Access:** Authenticated (All roles)
- **Request Body:**
  ```json
  {
    "name": "Jane Smith",
    "email": "jane@example.com",
    "phone": "+94 77 987 6543",
    "address": {
      "street": "12 Flower Road",
      "city": "Colombo",
      "state": "Western",
      "zipCode": "00700"
    }
  }
  ```

### 5.3 Get Customer Purchases
- **Endpoint:** `GET /customers/:id/purchases`
- **Access:** Authenticated (All roles)

---

## 6. Inventory Management (`/inventory`)

### 6.1 Get Inventory Overview
- **Endpoint:** `GET /inventory`
- **Access:** Authenticated (All roles)
- **Query Params:** `page`, `limit`, `search`, `category`, `lowStock`, `outOfStock`

### 6.2 Stock In (Restock)
- **Endpoint:** `POST /inventory/stock-in`
- **Access:** `admin`, `manager`
- **Request Body:**
  ```json
  {
    "productId": "64f...",
    "quantity": 50,
    "reason": "Supplier shipment received"
  }
  ```

### 6.3 Adjust Stock
- **Endpoint:** `POST /inventory/adjust`
- **Access:** `admin`, `manager`
- **Request Body:**
  ```json
  {
    "productId": "64f...",
    "quantity": -2,
    "reason": "Damaged goods during inspection"
  }
  ```

### 6.4 Get Stock Movements History
- **Endpoint:** `GET /inventory/movements`
- **Access:** Authenticated (All roles)
- **Query Params:** `page`, `limit`, `product`, `movementType`, `startDate`, `endDate`

---

## 7. Sales & POS (`/sales`)

### 7.1 Process Sale (Atomic Transaction)
- **Endpoint:** `POST /sales`
- **Access:** Authenticated (All roles)
- **Request Body:**
  ```json
  {
    "customer": "64f...", 
    "items": [
      {
        "product": "64f...",
        "quantity": 2,
        "discount": 0
      }
    ],
    "discount": 100,
    "paymentMethod": "cash",
    "notes": "Walk-in purchase"
  }
  ```
- **Operations:**
  - Validates active stock availability.
  - Snapshots product names, SKUs, cost prices, unit prices.
  - Computes subtotal, discounts, tax based on system settings.
  - Atomically creates sale record, deducts stock, creates stock movement records (`sale_deduction`).
  - Emits low-stock alert notifications if threshold crossed.

### 7.2 List Sales
- **Endpoint:** `GET /sales`
- **Access:** Authenticated (All roles)
- **Query Params:** `page`, `limit`, `startDate`, `endDate`, `saleStatus`, `paymentMethod`, `search`, `customer`

### 7.3 Get Sale by ID
- **Endpoint:** `GET /sales/:id`
- **Access:** Authenticated (All roles)

### 7.4 Cancel Sale
- **Endpoint:** `POST /sales/:id/cancel`
- **Access:** `admin`, `manager`
- **Request Body:** `{ "reason": "Customer cancelled order before delivery" }`
- **Operations:** Restores inventory atomically and logs cancellation movement.

### 7.5 Process Refund
- **Endpoint:** `POST /sales/:id/refunds`
- **Access:** `admin`, `manager`
- **Request Body:**
  ```json
  {
    "items": [{ "product": "64f...", "quantity": 1 }],
    "reason": "Defective item returned",
    "refundMethod": "cash",
    "restockItems": true
  }
  ```
- **Operations:** Restores restocked items if requested, updates sale refund balance and status (`partially_refunded` or `refunded`).

### 7.6 Get Printable Invoice Data
- **Endpoint:** `GET /sales/:id/invoice`
- **Access:** Authenticated (All roles)

---

## 8. Dashboard & Reports

### 8.1 Dashboard Summary
- **Endpoint:** `GET /dashboard/summary`
- **Access:** Authenticated (All roles)
- **Query Params:** `startDate`, `endDate`
- **Response:** Key totals: total revenue, transaction count, active users, product count, customer count, low stock count, out of stock count, gross profit.

### 8.2 Sales Charts
- **Endpoint:** `GET /dashboard/sales-chart?period=daily`
- **Access:** Authenticated (All roles)
- **Periods:** `daily`, `weekly`, `monthly`

### 8.3 Top Products
- **Endpoint:** `GET /dashboard/top-products?limit=10`
- **Access:** Authenticated (All roles)

### 8.4 Sales Report
- **Endpoint:** `GET /reports/sales`
- **Access:** `admin`, `manager`
- **Query Params:** `startDate`, `endDate`, `saleStatus`, `paymentMethod`, `groupBy`

### 8.5 Inventory Valuation Report
- **Endpoint:** `GET /reports/inventory`
- **Access:** `admin`, `manager`

### 8.6 Gross Profit Report
- **Endpoint:** `GET /reports/profit`
- **Access:** `admin`, `manager`

---

## 9. Notifications, Audit Logs, Settings

### 9.1 Notifications
- `GET /notifications`: Get user's role-based alerts.
- `GET /notifications/unread-count`: Unread counter for bell badge.
- `PATCH /notifications/:id/read`: Mark single alert read.
- `PATCH /notifications/read-all`: Mark all read.

### 9.2 Audit Logs
- `GET /audit-logs`: Admin-only security & transaction audit trails.

### 9.3 System Settings
- `GET /settings`: Read global business identity, currency, and tax configurations.
- `PUT /settings`: Admin-only update for business parameters.
