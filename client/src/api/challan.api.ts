import { apiClient } from './client';
import { ApiResponse, Challan, ChallanStatus, PaginationMeta } from '../types';

export interface ChallanQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  customerId?: string;
  status?: ChallanStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateChallanPayload {
  customerId: string;
  items: Array<{ productId: string; quantity: number }>;
  status?: 'DRAFT' | 'CONFIRMED';
  notes?: string | null;
  taxRate?: number;
}

export const challanApi = {
  list: async (params?: ChallanQueryParams): Promise<{ challans: Challan[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<ApiResponse<Challan[]>>('/challans', { params });
    return {
      challans: res.data.data || [],
      pagination: res.data.pagination!,
    };
  },

  getById: async (id: string): Promise<Challan> => {
    const res = await apiClient.get<ApiResponse<{ challan: Challan }>>(`/challans/${id}`);
    return res.data.data!.challan;
  },

  create: async (data: CreateChallanPayload): Promise<Challan> => {
    const res = await apiClient.post<ApiResponse<{ challan: Challan }>>('/challans', data);
    return res.data.data!.challan;
  },

  confirm: async (id: string): Promise<Challan> => {
    const res = await apiClient.post<ApiResponse<{ challan: Challan }>>(`/challans/${id}/confirm`);
    return res.data.data!.challan;
  },

  cancel: async (id: string): Promise<Challan> => {
    const res = await apiClient.post<ApiResponse<{ challan: Challan }>>(`/challans/${id}/cancel`);
    return res.data.data!.challan;
  },

  getPdfUrl: (id: string): string => {
    const baseURL = import.meta.env.VITE_API_URL || '/api';
    const token = localStorage.getItem('flowerp_token');
    return `${baseURL}/challans/${id}/pdf${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },
};
