# API Documentation

Base URL: `http://localhost:3001/api/v1`

Interactive Swagger: `http://localhost:3001/api/docs`

## Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Login with email/password |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Invalidate refresh token |

## Dashboard

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/dashboard/stats` | ✓ | Today's KPIs, chart, recent bills |

## Inventory

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/inventory` | ✓ | List with pagination & search |
| GET | `/inventory/:id` | ✓ | Item detail with movements |
| GET | `/inventory/scan/:barcode` | ✓ | Barcode lookup for POS |
| POST | `/inventory` | ✓ | Create item |
| PATCH | `/inventory/:id` | ✓ | Update item |
| DELETE | `/inventory/:id` | ✓ | Soft delete |

## Sales / Billing

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/sales` | ✓ | List sales |
| GET | `/sales/:id` | ✓ | Sale detail |
| POST | `/sales` | ✓ | Create sale (updates stock) |
| POST | `/sales/reverse-rate` | ✓ | Reverse calculate metal rate |

## Customers & Suppliers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/customers` | List / create customers |
| GET/PATCH | `/customers/:id` | Detail / update |
| GET/POST | `/suppliers` | List / create suppliers |

## Purchases

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/purchases` | List purchases |
| POST | `/purchases` | Create purchase (updates stock + ledger) |

## Rates

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/rates/today` | Today's metal rates |
| PUT | `/rates/today` | Set today's rates |
| GET | `/rates/history` | Rate history |

## Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/reports/daily-sales?date=` | Daily sales report |
| GET | `/reports/monthly?year=&month=` | Monthly P&L summary |
| GET | `/reports/inventory` | Inventory valuation report |

## Settings (Admin)

| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET/PUT | `/settings/company` | Admin | Company profile |
| GET | `/settings/users` | Admin | User list |

## Response Format

```json
{
  "items": [],
  "total": 100,
  "page": 1,
  "pageSize": 20,
  "totalPages": 5
}
```

## Error Format

```json
{
  "statusCode": 400,
  "message": ["validation error"],
  "error": "Bad Request"
}
```
