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

export interface JwtUserPayload {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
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
  recentMovements: any[];
  recentCustomers: any[];
  pendingFollowUps: any[];
}
