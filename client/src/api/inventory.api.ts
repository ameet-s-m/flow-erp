import { apiClient } from './client';
import { ApiResponse, InventoryMovement, MovementType, PaginationMeta } from '../types';

export interface MovementQueryParams {
  page?: number;
  limit?: number;
  productId?: string;
  type?: MovementType;
  referenceType?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AdjustStockPayload {
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  referenceType?: string;
}

export const inventoryApi = {
  listMovements: async (params?: MovementQueryParams): Promise<{ movements: InventoryMovement[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<ApiResponse<InventoryMovement[]>>('/inventory/movements', { params });
    return {
      movements: res.data.data || [],
      pagination: res.data.pagination!,
    };
  },

  adjustStock: async (data: AdjustStockPayload): Promise<any> => {
    const res = await apiClient.post<ApiResponse<any>>('/inventory/movements', data);
    return res.data.data;
  },
};
