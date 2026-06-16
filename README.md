# JewelBox ERP

Modern, production-ready jewellery ERP — built from scratch with React 19, NestJS, PostgreSQL, and Prisma.

> The legacy JewelBox (2004) codebase is **reference only** for business workflows. No legacy code is migrated.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Recharts |
| Backend | NestJS, Prisma, PostgreSQL |
| Auth | JWT + Refresh Tokens, RBAC |
| Storage | Cloudinary (images), AWS S3 (documents) |

## Quick Start

### Prerequisites

- Node.js 20+
- Docker (for PostgreSQL)

### 1. Start database

```bash
docker compose up -d
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure API

```bash
cp apps/api/.env.example apps/api/.env
```

### 4. Migrate & seed

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 5. Run development servers

```bash
# Terminal 1 — API (port 3001)
npm run dev:api

# Terminal 2 — Web (port 5173)
npm run dev:web
```

Open **http://localhost:5173**

**Login:** `admin@jewelbox.app` / `admin123`

**API Docs:** http://localhost:3001/api/docs

## Monorepo Structure

```
jewelbox-erp/
├── apps/
│   ├── api/          # NestJS REST API
│   └── web/          # React SPA
├── packages/
│   └── types/        # Shared TypeScript types
├── prisma/           # Database schema & seed
├── docs/             # Architecture & API docs 
└── scripts/
```

## Modules

- Dashboard — sales, profit, stock value, alerts
- Inventory — SKU, barcode, purity, weights, images
- Billing — GST, reverse rate, multi-payment, invoices
- Purchases — supplier orders, returns, ledger
- Customers & Suppliers — profiles, ledgers, credit
- Gold Rates — daily 22K/24K/silver/platinum rates
- Expenses — salary, rent, utilities
- Reports — daily/monthly sales, profit, inventory
- Settings — users, RBAC, company profile, GST

## Documentation

See [`docs/`](./docs/) for architecture, ER diagram, API reference, and roadmap.

## License

MIT
# JewelBox
