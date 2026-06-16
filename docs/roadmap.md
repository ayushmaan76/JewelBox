# Development Roadmap

## Phase 1 — Foundation ✅ (Current)

- [x] Monorepo scaffold (apps/web, apps/api, packages/types)
- [x] PostgreSQL schema (Prisma) — 25+ entities
- [x] NestJS API with Clean Architecture
- [x] JWT auth + refresh tokens + RBAC guards
- [x] React 19 dashboard with SaaS UI
- [x] Core modules: Dashboard, Inventory, Sales, Rates
- [x] Billing calculator (GST, reverse rate, profit)
- [x] Seed data + Docker Compose
- [x] Swagger API docs
- [x] Architecture documentation

## Phase 2 — Core ERP (4 weeks)

- [ ] Full billing POS UI (barcode scan, multi-payment)
- [ ] Customer & supplier CRUD pages
- [ ] Purchase entry + returns
- [ ] Ledger views (customer + supplier)
- [ ] Expense management UI
- [ ] Invoice PDF generation (S3)
- [ ] Cloudinary image upload for inventory
- [ ] Print tag / barcode label generation

## Phase 3 — Reports & Analytics (2 weeks)

- [ ] Daily/monthly sales reports
- [ ] Profit & loss statement
- [ ] Inventory valuation report
- [ ] Customer purchase history
- [ ] Export to Excel/PDF
- [ ] Recharts advanced dashboards

## Phase 4 — Enterprise (4 weeks)

- [ ] Multi-branch support UI
- [ ] User management + permission matrix
- [ ] Audit log viewer
- [ ] Repair module UI
- [ ] Old gold / exchange workflow
- [ ] Notification system
- [ ] Email/SMS alerts

## Phase 5 — SaaS & Scale (8 weeks)

- [ ] Multi-tenant architecture
- [ ] Subscription billing (Stripe)
- [ ] WhatsApp integration
- [ ] Mobile PWA / React Native app
- [ ] AI sales forecasting
- [ ] Automated cloud backup
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Playwright E2E tests
- [ ] Production deployment (AWS)

## Phase 6 — Integrations

- [ ] Tally export
- [ ] GST filing integration
- [ ] Payment gateway (Razorpay)
- [ ] Hardware barcode scanner (USB HID)
- [ ] Thermal printer support
