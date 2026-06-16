// Auth
export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'CASHIER' | 'STAFF';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  branchId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Dashboard
export interface DashboardStats {
  todaySales: number;
  todayProfit: number;
  stockValue: number;
  expenses: number;
  pendingPayments: number;
  lowStockCount: number;
  salesChart: { date: string; amount: number }[];
  recentBills: RecentBill[];
  pendingOrders: PendingOrder[];
  featuredItems: FeaturedItem[];
}

export interface PendingOrder {
  saleId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  createdAt: string;
}

export interface FeaturedItem {
  id: string;
  name: string;
  sku: string;
  sellingPrice: number;
  imageUrl?: string;
  netWeight: number;
}

export interface RecentBill {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: string;
  type: string;
  createdAt: string;
}

// Inventory
export type MetalType = 'GOLD' | 'SILVER' | 'PLATINUM' | 'DIAMOND' | 'OTHER';
export type Purity = 'K24' | 'K22' | 'K18' | 'K14' | 'S925' | 'S999' | 'OTHER';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category?: string;
  metalType: MetalType;
  purity: Purity;
  grossWeight: number;
  netWeight: number;
  stoneWeight?: number;
  makingCharge: number;
  stoneCharge: number;
  sellingPrice?: number;
  costPrice?: number;
  barcode?: string;
  qrCode?: string;
  huid?: string;
  quantity: number;
  stockStatus: string;
  imageUrl?: string;
}

// Billing
export type BillType = 'INVOICE' | 'ESTIMATE' | 'HOLD';
export type PaymentMethod = 'CASH' | 'CARD' | 'UPI' | 'BANK_TRANSFER' | 'CREDIT' | 'MIXED';

export interface SaleLineItem {
  inventoryId: string;
  quantity: number;
  rate: number;
  makingCharge: number;
  discount: number;
  gstRate: number;
  amount: number;
}

// Ledger
export type LedgerEntryType = 'DEBIT' | 'CREDIT';

export interface LedgerEntry {
  id: string;
  date: string;
  type: LedgerEntryType;
  amount: number;
  balance: number;
  reference: string;
  description: string;
}
