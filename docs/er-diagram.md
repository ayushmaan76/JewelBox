# Entity Relationship Diagram

```mermaid
erDiagram
    Branch ||--o{ User : has
    Branch ||--o{ Inventory : stocks
    Branch ||--o{ Sale : processes
    Branch ||--o{ Purchase : receives
    Branch ||--o{ GoldRate : sets
    Branch ||--o{ Expense : tracks

    User ||--o{ Sale : creates
    User ||--o{ RefreshToken : has
    Role ||--o{ User : assigns
    Role ||--o{ RolePermission : has
    Permission ||--o{ RolePermission : grants

    Category ||--o{ Inventory : categorizes
    Inventory ||--o{ InventoryImage : has
    Inventory ||--o{ StockMovement : tracks
    Inventory ||--o{ SaleItem : sold_in
    Inventory ||--o{ PurchaseItem : purchased_in

    Customer ||--o{ Sale : buys
    Customer ||--o{ CustomerLedger : has
    Customer ||--o{ Repair : requests
    Customer ||--o{ OldGold : exchanges

    Supplier ||--o{ Purchase : supplies
    Supplier ||--o{ SupplierLedger : has

    Sale ||--o{ SaleItem : contains
    Sale ||--o{ Payment : receives
    Sale ||--o| Invoice : generates

    Purchase ||--o{ PurchaseItem : contains
    Purchase ||--o{ Payment : pays

    User ||--o{ AuditLog : performs
    User ||--o{ Notification : receives
```

## Relationship Summary

| Parent | Child | Relationship |
|--------|-------|-------------|
| Branch | Inventory, Sale, Purchase | One-to-many |
| Customer | Sale, Ledger | One-to-many |
| Supplier | Purchase, Ledger | One-to-many |
| Sale | SaleItem, Payment | One-to-many |
| Inventory | StockMovement | One-to-many |
| Role | Permission | Many-to-many |
