import { apiClient } from './client';
import { ApiResponse, Customer, CustomerStatus, CustomerType, PaginationMeta } from '../types';

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  customerType?: CustomerType;
  status?: CustomerStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const customerApi = {
  list: async (params?: CustomerQueryParams): Promise<{ customers: Customer[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<ApiResponse<Customer[]>>('/customers', { params });
    return {
      customers: res.data.data || [],
      pagination: res.data.pagination!,
    };
  },

  getById: async (id: string): Promise<Customer> => {
    const res = await apiClient.get<ApiResponse<{ customer: Customer }>>(`/customers/${id}`);
    return res.data.data!.customer;
  },

  create: async (data: Partial<Customer>): Promise<Customer> => {
    const res = await apiClient.post<ApiResponse<{ customer: Customer }>>('/customers', data);
    return res.data.data!.customer;
  },

  update: async (id: string, data: Partial<Customer>): Promise<Customer> => {
    const res = await apiClient.put<ApiResponse<{ customer: Customer }>>(`/customers/${id}`, data);
    return res.data.data!.customer;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/customers/${id}`);
  },

  addFollowUp: async (id: string, data: { notes: string; nextFollowUpDate?: string | null; status?: string }): Promise<any> => {
    const res = await apiClient.post<ApiResponse<{ followUp: any }>>(`/customers/${id}/follow-ups`, data);
    return res.data.data!.followUp;
  },
};
