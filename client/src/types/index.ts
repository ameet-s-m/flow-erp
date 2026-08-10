export type Role = 'ADMIN' | 'SALES' | 'WAREHOUSE' | 'ACCOUNTS';

export type CustomerType = 'RETAIL' | 'WHOLESALE' | 'DISTRIBUTOR';
export type CustomerStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE';

export type MovementType = 'IN' | 'OUT';
export type ReferenceType = 
  | 'MANUAL_ADJUSTMENT' 
  | 'CHALLAN_CONFIRMATION' 
  | 'CHALLAN_CANCELLATION' 
  | 'RESTOCK' 
  | 'RETURN';

export type ChallanStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface CustomerFollowUp {
  id: string;
  customerId: string;
  notes: string;
  nextFollowUpDate: string | null;
  status: string;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
    role: Role;
  };
}

export interface Customer {
  id: string;
  name: string;
  businessName: string;
  email: string | null;
  phone: string;
  gstNumber: string | null;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    challans: number;
    followUps: number;
  };
  followUps?: CustomerFollowUp[];
  challans?: Array<{
    id: string;
    challanNumber: string;
    status: ChallanStatus;
    totalQuantity: number;
    grandTotal: number;
    createdAt: string;
    confirmedAt: string | null;
  }>;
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
  isActive: boolean;
  isLowStock?: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    movements: number;
    challanItems: number;
  };
  movements?: InventoryMovement[];
}

export interface InventoryMovement {
  id: string;
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  referenceType: ReferenceType;
  referenceId: string | null;
  createdById: string;
  createdAt: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    category: string;
    unitPrice?: number;
  };
  createdBy?: {
    id: string;
    name: string;
    role: Role;
  };
}

export interface ChallanItem {
  id: string;
  challanId: string;
  productId: string;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  createdAt: string;
  product?: Product;
}

export interface Challan {
  id: string;
  challanNumber: string;
  customerId: string;
  status: ChallanStatus;
  totalQuantity: number;
  subTotal: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  notes: string | null;
  createdById: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer: Customer;
  createdBy: {
    id: string;
    name: string;
    role: Role;
    email: string;
  };
  items: ChallanItem[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  pagination?: PaginationMeta;
  errors?: any;
}

export interface DashboardMetrics {
  customers: {
    total: number;
    active: number;
    leads: number;
    inactive: number;
  };
  inventory: {
    totalProducts: number;
    totalUnitsInStock: number;
    totalInventoryValue: number;
    lowStockCount: number;
  };
  challans: {
    total: number;
    draftCount: number;
    confirmedCount: number;
    cancelledCount: number;
    confirmedRevenue: number;
  };
  recentMovements: InventoryMovement[];
  recentCustomers: Array<{
    id: string;
    name: string;
    businessName: string;
    customerType: CustomerType;
    status: CustomerStatus;
    createdAt: string;
  }>;
  pendingFollowUps: Array<{
    id: string;
    name: string;
    businessName: string;
    phone: string;
    followUpDate: string;
    notes: string | null;
  }>;
}
