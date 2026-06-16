# Database Schema

PostgreSQL 16 with Prisma ORM. Schema defined in `prisma/schema.prisma`.

## Core Entities

### Organization
- **Branch** — store locations (multi-branch ERP)
- **Setting** — key-value config per branch (company, GST, etc.)

### Auth & RBAC
- **User** — system users with role enum
- **Role** / **Permission** / **RolePermission** — fine-grained RBAC
- **RefreshToken** — JWT refresh token storage

### Master Data
- **Category** — hierarchical item categories
- **Customer** — profiles, loyalty, credit limits
- **Supplier** — vendor management
- **Employee** — staff records

### Inventory
- **Inventory** — SKU, metal type, purity, weights, barcode, QR
- **InventoryImage** — Cloudinary URLs
- **StockMovement** — audit trail of stock changes

### Transactions
- **Sale** / **SaleItem** — billing with GST, profit tracking
- **Purchase** / **PurchaseItem** — supplier purchases
- **Payment** — multi-payment support (cash, UPI, card, credit)
- **Invoice** — PDF storage reference (S3)

### Ledgers
- **CustomerLedger** — debit/credit entries
- **SupplierLedger** — outstanding tracking

### Jewellery-Specific
- **GoldRate** — daily metal rates per branch
- **Repair** — repair job tracking
- **OldGold** — old gold buy-back
- **Exchange** — exchange transactions

### System
- **Expense** — business expenses by category
- **Notification** — in-app alerts
- **AuditLog** — compliance audit trail

## Key Design Decisions

1. **Decimal types** for all monetary values (no float)
2. **Soft delete** on inventory (`isActive` flag)
3. **Stock status** enum auto-computed from quantity thresholds
4. **Bill types** — INVOICE, ESTIMATE, HOLD for workflow flexibility
5. **Profit** tracked per sale line item for reporting

## Indexes

- `inventory.barcode` — fast POS scan lookup
- `sales.saleDate` — report queries
- `customer_ledger.customerId + date` — ledger pagination
- `audit_logs.createdAt` — compliance exports
