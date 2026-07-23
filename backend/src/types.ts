export type Role = "Admin" | "Sales" | "Warehouse" | "Accounts";
export type CustomerStatus = "Lead" | "Active" | "Inactive";
export type CustomerType = "Retail" | "Wholesale" | "Distributor";
export type ChallanStatus = "Draft" | "Confirmed" | "Cancelled";
export type MovementType = "IN" | "OUT";

export interface User {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: Role;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  gstNumber?: string;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate: string;
  notes: string;
  createdAt: string;
  followUpHistory: FollowUpEntry[];
}

export interface FollowUpEntry {
  id: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlert: number;
  location: string;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  quantityChanged: number;
  movementType: MovementType;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface ChallanItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SalesChallan {
  id: string;
  challanNumber: string;
  customerId: string;
  customerName: string;
  products: ChallanItem[];
  totalQuantity: number;
  status: ChallanStatus;
  createdBy: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  performedBy: string;
  userRole: Role;
  details: string;
  timestamp: string;
}

export interface RevenueSummary {
  totalRevenue: number;
  totalChallans: number;
  confirmedChallans: number;
  draftChallans: number;
  revenueByCustomer: { customerName: string; totalAmount: number }[];
}
