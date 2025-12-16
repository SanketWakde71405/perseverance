# Perseverance - Inventory Management System Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER (React + Vite)                         │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                    React Router Application                         │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │   │
│  │  │  Dashboard   │  │   Products   │  │ Transactions │             │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘             │   │
│  │  ┌──────────────┐  ┌──────────────┐                               │   │
│  │  │  Suppliers   │  │Auth & Onboard│                               │   │
│  │  └──────────────┘  └──────────────┘                               │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                    ▼                                       │
│              ┌─────────────────────────────────────────┐                   │
│              │      React Components & Hooks           │                   │
│              │  - ProductManagement                    │                   │
│              │  - SupplierManagement                   │                   │
│              │  - TransactionManagement                │                   │
│              │  - FormModal, ConfirmationModal         │                   │
│              │  - CustomDropdown, DatePicker           │                   │
│              └─────────────────────────────────────────┘                   │
│                                    ▼                                       │
│              ┌─────────────────────────────────────────┐                   │
│              │   Service Layer (Services & Utils)      │                   │
│              │  - authService.js                       │                   │
│              │  - productService.js                    │                   │
│              │  - supplierService.js                   │                   │
│              │  - transactionService.js                │                   │
│              │  - api.js (authenticatedFetch)          │                   │
│              └─────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                        HTTP/REST API (JSON)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      SERVER LAYER (Express.js)                              │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                    Express Application                             │   │
│  │  Server runs on port 3000                                          │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                    ▼                                       │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                   Middleware Pipeline                              │   │
│  │  ┌──────────────────────────────────────────────────────────────┐ │   │
│  │  │ 1. CORS - Enable cross-origin requests from client           │ │   │
│  │  │ 2. Express JSON - Parse incoming JSON bodies                 │ │   │
│  │  │ 3. Database Middleware - Initialize DB connection            │ │   │
│  │  │ 4. Authentication Middleware - Verify JWT tokens             │ │   │
│  │  └──────────────────────────────────────────────────────────────┘ │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                    ▼                                       │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                    Route Handlers                                  │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │   │
│  │  │ /auth        │  │ /products    │  │ /suppliers   │             │   │
│  │  │ (POST)       │  │ (GET/POST)   │  │ (GET/POST)   │             │   │
│  │  │ - register   │  │ (PUT/DELETE) │  │ (PUT/DELETE) │             │   │
│  │  │ - login      │  │              │  │              │             │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘             │   │
│  │  ┌──────────────────┐  ┌──────────────────────┐                   │   │
│  │  │ /transactions    │  │ /import              │                   │   │
│  │  │ (GET/POST)       │  │ (POST)               │                   │   │
│  │  │ (PUT/DELETE)     │  │ - CSV import         │                   │   │
│  │  └──────────────────┘  └──────────────────────┘                   │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                    ▼                                       │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                    Model/Business Logic Layer                      │   │
│  │  ┌──────────────────────────────────────────────────────────────┐ │   │
│  │  │ Product Model                                                │ │   │
│  │  │ - findAll(userId)         - Create(userId, data)            │ │   │
│  │  │ - findById(id, userId)    - Update(id, userId, data)        │ │   │
│  │  │ - Delete(id, userId)      - getByCategory(category, userId) │ │   │
│  │  └──────────────────────────────────────────────────────────────┘ │   │
│  │  ┌──────────────────────────────────────────────────────────────┐ │   │
│  │  │ Supplier Model                                               │ │   │
│  │  │ - findAll(userId)         - Create(userId, data)            │ │   │
│  │  │ - findById(id, userId)    - Update(id, userId, data)        │ │   │
│  │  │ - Delete(id, userId)      - Search operations               │ │   │
│  │  └──────────────────────────────────────────────────────────────┘ │   │
│  │  ┌──────────────────────────────────────────────────────────────┐ │   │
│  │  │ Transaction Model (Complex Operations)                      │ │   │
│  │  │ - findAll(userId)              - Create(userId, data)       │ │   │
│  │  │ - findById(id, userId)         - Update(id, userId, data)   │ │   │
│  │  │ - Delete(id, userId)           - getTransactionItems()      │ │   │
│  │  │ - findBySupplier(supplierId)   - findByProductId()          │ │   │
│  │  │ - getSalesReport()             - getPurchaseReport()        │ │   │
│  │  │ - getFinancialSummary()        - Stock reversal on delete   │ │   │
│  │  └──────────────────────────────────────────────────────────────┘ │   │
│  │  ┌──────────────────────────────────────────────────────────────┐ │   │
│  │  │ User Model                                                   │ │   │
│  │  │ - Create(userData)            - findByEmail(email)          │ │   │
│  │  │ - verifyPassword(password)    - Authentication              │ │   │
│  │  └──────────────────────────────────────────────────────────────┘ │   │
│  └────────────────────────────────────────────────────────────────────┘   │
│                                    ▼                                       │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                    Utilities & Validation                          │   │
│  │  - validation.js (Input validation for all models)                 │   │
│  └────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                              SQLite Database
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      DATABASE LAYER (SQLite)                                │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐   │
│  │                   Database Schema                                  │   │
│  │                                                                    │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │   │
│  │  │    USERS     │  │   PRODUCTS   │  │  SUPPLIERS   │            │   │
│  │  ├──────────────┤  ├──────────────┤  ├──────────────┤            │   │
│  │  │ id (PK)      │  │ id (PK)      │  │ id (PK)      │            │   │
│  │  │ user_id      │  │ user_id (FK) │  │ user_id (FK) │            │   │
│  │  │ email        │  │ name         │  │ company_name │            │   │
│  │  │ password     │  │ sku          │  │ contact_name │            │   │
│  │  │ company_name │  │ category     │  │ email        │            │   │
│  │  │ created_at   │  │ price        │  │ phone        │            │   │
│  │  │              │  │ stock_qty    │  │ address      │            │   │
│  │  │              │  │ reorder_pt   │  │ city         │            │   │
│  │  │              │  │ description  │  │ country      │            │   │
│  │  │              │  │ image_url    │  │ created_at   │            │   │
│  │  │              │  │ created_at   │  │              │            │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘            │   │
│  │         ▲                   ▲                   ▲                  │   │
│  │         └─────────┬─────────┴────────┬────────┘                   │   │
│  │                   │                  │                            │   │
│  │  ┌────────────────┴──────────────────┴────────────────────────┐  │   │
│  │  │              TRANSACTIONS (Join Table)                     │  │   │
│  │  ├──────────────────────────────────────────────────────────┤  │   │
│  │  │ id (PK)                 │ TYPE: 'sale' or 'purchase'     │  │   │
│  │  │ user_id (FK → users)    │ supplier_id (FK → suppliers)   │  │   │
│  │  │ transaction_id (unique) │ customer_name / email / phone  │  │   │
│  │  │ type                    │ payment_method / payment_status│  │   │
│  │  │ transaction_date        │ amount_paid / amount_due       │  │   │
│  │  │ subtotal                │ tax_amount / discount_amount   │  │   │
│  │  │ shipping_cost           │ invoice_number                 │  │   │
│  │  │ total_amount            │ reference_number               │  │   │
│  │  │ created_at / updated_at │                                │  │   │
│  │  └──────────────────────────────────────────────────────────┘  │   │
│  │         ▲                              ▲                        │   │
│  │         │                              │                        │   │
│  │  ┌──────┴────────────────────────────┐                          │   │
│  │  │    TRANSACTION_ITEMS (Join)       │                          │   │
│  │  ├───────────────────────────────────┤                          │   │
│  │  │ id (PK)                           │                          │   │
│  │  │ transaction_id (FK)               │                          │   │
│  │  │ product_id (FK → products)        │                          │   │
│  │  │ quantity                          │                          │   │
│  │  │ unit_price                        │                          │   │
│  │  │ discount_amount / tax_amount      │                          │   │
│  │  │ line_total                        │                          │   │
│  │  │ notes                             │                          │   │
│  │  └───────────────────────────────────┘                          │   │
│  │                                                                  │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  Database File: inventory_management.db (SQLite)                       │
│  Transactions: ACID compliant with proper rollback on errors           │
│  User Isolation: All queries filtered by user_id for multi-tenancy     │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagrams

### 1. Product Management Flow

```
USER (React Client)
    ▼
[ProductManagement Component]
    ▼
[handleAddProduct() / handleEditProduct()]
    ▼
[ProductFormContent Component]
    │
    ├─► Form Submission
    │
[saveProduct()]
    ▼
[apiService.addProduct() / updateProduct()]
    ▼
[authenticatedFetch()] - Sends JWT token
    ▼
[POST/PUT /products]
    ▼
[Express Route Handler]
    ▼
[auth middleware] - Verify JWT, extract userId
    ▼
[Product Model]
    │
    ├─► create(userId, productData)
    │   └─► Validate input
    │   └─► Insert into products table
    │   └─► Return created product
    │
    └─► update(id, userId, productData)
        └─► Verify ownership (user_id)
        └─► Update products table
        └─► Return updated product
    ▼
[Response to Client]
    ▼
[setProducts(updatedList)]
    ▼
[Re-render Table]
```

### 2. Transaction Creation Flow (Complex with Stock Management)

```
USER (React Client)
    ▼
[TransactionManagement Component]
    ▼
[handleCreateTransaction()]
    ▼
[Transaction Form with Items]
    │
    ├─► Select Product
    ├─► Enter Quantity
    ├─► Unit Price
    ├─► Discount/Tax
    ▼
[submitTransaction()]
    ▼
[POST /transactions]
    ▼
[Express Route Handler]
    ▼
[auth middleware]
    ▼
[Transaction Model - create()]
    ▼
[BEGIN TRANSACTION]
    ▼
[Validate Type-Specific Requirements]
    ├─► Purchase: supplier_id exists
    ├─► Sale: payment_method provided
    ▼
[For Each Item]
    ├─► Validate Product Exists
    ├─► Check Stock Availability (for sales)
    ├─► Calculate Line Totals (qty × price - discount + tax)
    ▼
[Calculate Transaction Totals]
    ├─► Subtotal = SUM(line items)
    ├─► Tax Amount = SUM(line taxes)
    ├─► Total = Subtotal + Tax + Shipping - Discount
    ▼
[INSERT INTO transactions]
    ▼
[For Each Item]
    ├─► INSERT transaction_items
    ├─► UPDATE products stock_quantity
    │   └─► Sale: stock -= quantity
    │   └─► Purchase: stock += quantity
    ▼
[COMMIT]
    ▼
[Return Full Transaction with Items]
    ▼
[Response to Client]
    ▼
[Update Transaction List]
    ▼
[Re-render UI]
```

### 3. Authentication Flow

```
USER (React Client)
    ▼
[LoginSignupForm Component]
    ▼
[User Enters Credentials]
    ├─► Email
    ├─► Password
    ├─► Company Name (for signup)
    ▼
[POST /auth/register or /auth/login]
    ▼
[Express Auth Route]
    ▼
[User Model]
    ├─► register(): Hash password, create user
    ├─► login(): Verify email, check password
    ▼
[Generate JWT Token]
    ▼
[Return Token + User Info]
    ▼
[Client Stores Token (localStorage)]
    ▼
[Subsequent Requests]
    │
    ├─► authenticatedFetch() adds:
    │   Authorization: Bearer <token>
    │
    ▼
[auth middleware verifies token]
    ▼
[Extract userId from token]
    ▼
[Proceed with user-specific query]
```

### 4. Sales Report Generation Flow

```
USER Requests Report
    ▼
[Dashboard / Reports Component]
    ▼
[Select Date Range]
    ▼
[GET /transactions/report/sales?startDate=X&endDate=Y]
    ▼
[Transaction Model - getSalesReport()]
    ▼
[SQL Query - Join transactions → transaction_items → products]
    │
    └─► GROUP BY product
    └─► SUM(quantity, sales, tax, discounts)
    └─► ORDER BY net_sales DESC
    ▼
[Return Aggregated Results]
    ▼
[Client Renders Chart/Table]
    ▼
[Display to User]
```

---

## Key Design Patterns

### Multi-Tenancy

- **Implementation**: Every query filters by `user_id`
- **Security**: Users can only access their own data
- **Location**: Applied in all Model methods

### Database Transactions

- **Used For**: Complex operations (e.g., transaction creation, deletion)
- **Pattern**: BEGIN → Operations → COMMIT/ROLLBACK
- **Location**: Transaction.create(), Transaction.delete()

### Stock Management

- **Purchase**: Increases product stock
- **Sale**: Decreases product stock (with validation)
- **Reversal**: On transaction delete, stock is reversed

### Error Handling

- **Validation Layer**: Input validation before DB operations
- **Transaction Rollback**: Automatic rollback on any error
- **Error Messages**: Descriptive messages sent back to client

---

## API Endpoints Summary

| Method | Endpoint                        | Description                              |
| ------ | ------------------------------- | ---------------------------------------- |
| POST   | `/auth/register`                | User registration                        |
| POST   | `/auth/login`                   | User login                               |
| GET    | `/products`                     | Get all user products (with filters)     |
| POST   | `/products`                     | Create new product                       |
| PUT    | `/products/:id`                 | Update product                           |
| DELETE | `/products/:id`                 | Delete product                           |
| GET    | `/suppliers`                    | Get all user suppliers                   |
| POST   | `/suppliers`                    | Create new supplier                      |
| PUT    | `/suppliers/:id`                | Update supplier                          |
| DELETE | `/suppliers/:id`                | Delete supplier                          |
| GET    | `/transactions`                 | Get all user transactions                |
| POST   | `/transactions`                 | Create new transaction                   |
| PUT    | `/transactions/:id`             | Update transaction                       |
| DELETE | `/transactions/:id`             | Delete transaction (with stock reversal) |
| GET    | `/transactions/report/sales`    | Sales report                             |
| GET    | `/transactions/report/purchase` | Purchase report                          |
| POST   | `/import`                       | CSV data import                          |

---

## Component Hierarchy

```
root.tsx (App Entry)
├── Header
├── Routes
│   ├── Dashboard
│   │   └── DashboardService (data fetching)
│   ├── HomePage
│   ├── ProductManagement
│   │   ├── ProductFormContent
│   │   ├── FormModal
│   │   ├── ConfirmationModal
│   │   └── ProductService (API calls)
│   ├── SupplierManagement
│   │   └── SupplierService
│   ├── TransactionManagement
│   │   └── TransactionService
│   ├── LoginSignupForm
│   │   └── AuthService
│   └── Onboarding
├── BottomNavigation
├── DatePicker (reusable)
├── CustomDropdown (reusable)
└── Modal Components
    ├── FormModal
    └── ConfirmationModal
```

---

## Technology Stack

### Frontend

- **Framework**: React 18.x with React Router 7.x
- **Build Tool**: Vite 5.x
- **UI Icons**: lucide-react
- **Styling**: Tailwind CSS (inferred from class names)

### Backend

- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.x
- **Database**: SQLite 3.x
- **Authentication**: JWT
- **Middleware**: CORS, body-parser

### Key Features

- Multi-tenant architecture (user isolation)
- JWT-based authentication
- Complex transaction handling with ACID compliance
- Stock inventory management
- Financial reporting capabilities
- CSV import/export
