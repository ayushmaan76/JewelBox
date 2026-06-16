# System Architecture

## Overview

JewelBox ERP is a cloud-ready, multi-branch jewellery business management platform built with Clean Architecture principles.

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                        │
│  React 19 SPA · Tailwind · TanStack Query · Zustand         │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTPS / REST JSON
┌─────────────────────────▼───────────────────────────────────┐
│                    Application Layer                           │
│  NestJS Controllers · DTOs · Guards · Swagger               │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                    Business Layer                              │
│  Services · Domain Logic · Billing Calculator · RBAC        │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                    Data Layer                                  │
│  Prisma ORM · Repositories · PostgreSQL                     │
└─────────────────────────────────────────────────────────────┘
```

## Design Principles

- **SOLID** — single-responsibility services, dependency injection
- **Repository Pattern** — data access isolated from business logic
- **DTO Validation** — class-validator on all inputs
- **RBAC** — role + permission-based access control
- **Audit Trail** — all mutations logged to `audit_logs`

## Authentication Flow

1. Client POST `/api/v1/auth/login` with credentials
2. Server returns JWT access token (15m) + refresh token (7d)
3. Access token sent as `Authorization: Bearer` header
4. On 401, client refreshes via `/api/v1/auth/refresh`
5. Logout invalidates refresh token

## Multi-Branch Ready

Every transactional entity is scoped to `branchId`. Future multi-tenant SaaS adds `tenantId` at the branch level.

## External Integrations (Planned)

| Service | Purpose |
|---------|---------|
| Cloudinary | Inventory product images |
| AWS S3 | Invoice PDFs, documents |
| WhatsApp API | Payment reminders, receipts |
| Barcode Scanner | Web USB / camera API |

## Deployment Target

- **Frontend:** Vercel / Cloudflare Pages
- **API:** AWS ECS / Railway / Fly.io
- **Database:** AWS RDS PostgreSQL
- **Cache:** Redis (sessions, rate limits)
