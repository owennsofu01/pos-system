export type Role = "admin" | "manager" | "cashier" | "viewer";

export interface Staff {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  mustChangePassword: boolean;
}

export interface CashSession {
  id: number;
  staffId: number;
  staffName: string;
  openedAt: string;
  openingCash: number;
  // Empty until the till is closed.
  closedAt: string | null;
  closedBy: string | null;
  cashSales: number | null;
  cashRefunds: number | null;
  countedCash: number | null;
  note: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  price: number;
  cost: number;
  qty: number;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  points: number;
  visits: number;
  spend: number;
}

export type PaymentMethod = "cash" | "card" | "mobile_money";
export type TransactionStatus = "completed" | "refunded";

export interface TransactionLine {
  id?: number;
  refundedQty: number;
  productId: number | null;
  name: string;
  unitPrice: number;
  qty: number;
  isManual: boolean;
}

export interface Transaction {
  id: number;
  receiptNo: string;
  date: string;
  time: string;
  cashierId: number | null;
  cashierName: string;
  method: PaymentMethod;
  status: TransactionStatus;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  changeDue: number;
  customerId: number | null;
  pointsEarned: number;
  refundedTotal: number;
  refundedDiscount: number;
  refundedTax: number;
  lines: TransactionLine[];
}

export type InventoryLogType = "sale" | "purchase_return" | "adjustment" | "delivery";

export interface InventoryLogEntry {
  id: number;
  productId: number | null;
  productName: string;
  delta: number;
  type: InventoryLogType;
  reference: string;
  occurredAt: string;
}

export interface Settings {
  businessName: string;
  businessType: string;
  taxRate: number;
  currency: string;
  lowStockThreshold: number;
  pointsPerUnit: number;
  receiptFooter: string;
}

export type EmailSecurity = "None" | "TLS" | "SSL";

export interface EmailSettings {
  fromName: string;
  fromAddress: string;
  replyTo: string;
  host: string;
  port: number;
  username: string;
  security: EmailSecurity;
  subjectTemplate: string;
  autoSend: boolean;
}

export type ChannelKind = "channel" | "direct";

export interface Channel {
  id: string;
  name: string;
  kind: ChannelKind;
  memberCount: number;
  unread: number;
}

export interface ChannelSummary extends Channel {
  preview: string;
}

export interface ChatMessage {
  id: number;
  channelId: string;
  from: string;
  body: string;
  occurredAt: string;
}

export const CURRENCIES = [
  { code: "USD", symbol: "$", space: false, quick: [20, 50, 100] },
  { code: "EUR", symbol: "€", space: false, quick: [20, 50, 100] },
  { code: "GBP", symbol: "£", space: false, quick: [20, 50, 100] },
  { code: "NGN", symbol: "₦", space: false, quick: [2000, 5000, 10000] },
  { code: "GHS", symbol: "₵", space: false, quick: [50, 100, 200] },
  { code: "KES", symbol: "KSh", space: true, quick: [500, 1000, 5000] },
  { code: "ZAR", symbol: "R", space: false, quick: [100, 200, 500] },
  { code: "ZMW", symbol: "K", space: false, quick: [50, 100, 200] },
  { code: "INR", symbol: "₹", space: false, quick: [500, 1000, 2000] },
  { code: "JPY", symbol: "¥", space: false, quick: [1000, 5000, 10000] },
  { code: "CAD", symbol: "C$", space: false, quick: [20, 50, 100] },
  { code: "AUD", symbol: "A$", space: false, quick: [20, 50, 100] }
] as const;

export interface DashboardReport {
  revenue: number;
  transactionCount: number;
  refundedCount: number;
  unitsSold: number;
  averageBasket: number;
  hourly: {
    buckets: Array<{ hour: number; label: string; total: number; count: number }>;
    peak: number;
    total: number;
  };
  byCategory: { rows: Array<{ label: string; amount: number }>; peak: number; total: number };
  paymentBreakdown: Array<{ method: PaymentMethod; label: string; amount: number; share: number }>;
  topSellers: Array<{ name: string; units: number; revenue: number }>;
  recentTx: Transaction[];
}

export interface RestockItem {
  id: number; name: string; sku: string; stock: number; sold30: number;
  daysLeft: number | null; order: number; reason: string;
}

export type AnalyticsPeriod = "7d" | "30d" | "12w" | "12m";
export type ActivityKind = "refund" | "discount" | "product" | "stock" | "staff" | "settings" | "till" | "backup";
export interface ActivityEntry { id: number; at: string; staffId: number | null; staffName: string; kind: ActivityKind; summary: string }

export type BackupReason = "daily" | "manual" | "update" | "restore";
export interface BackupStatus { folder: string; lastError: string | null; files: Array<{ name: string; at: string; reason: BackupReason; bytes: number }> }

export interface Delivery { id: number; receivedAt: string; supplier: string; reference: string; staffName: string; units: number; totalCost: number }

export interface AnalyticsFigures { revenue: number; sales: number; averageSale: number; profit: number }
export interface TrendPoint { label: string; value: number; previousLabel: string; previousValue: number }
export interface Analytics {
  period: AnalyticsPeriod;
  from: string; to: string; prevFrom: string; prevTo: string;
  costsGuessed: boolean;
  current: AnalyticsFigures;
  previous: AnalyticsFigures;
  trend: TrendPoint[];
  products: Array<{ name: string; units: number; amount: number }>;
  categories: Array<{ name: string; amount: number }>;
  hours: Array<{ day: number; hour: number; sales: number }>; // Monday is day 0
  payments: Array<{ method: PaymentMethod; amount: number }>;
}

export interface RangeReport {
  range: "Daily" | "Weekly" | "Monthly";
  from: string;
  to: string;
  salesCount: number;
  tax: number;
  discounts: number;
  payments: Array<{ method: PaymentMethod; label: string; amount: number; share: number }>;
  rows: Array<[string, number]>;
  peak: number;
  sum: number;
  average: number;
  topSellers: Array<{ name: string; units: number; revenue: number }>;
  slowMovers: Array<{ name: string; qty: number; value: number }>;
  staffPerformance: Array<{ name: string; count: number; total: number; avg: number }>;
}
