import { apiClient } from './client';
import { ApiResponse, PaginationMeta, Product } from '../types';

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  lowStock?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const productApi = {
  list: async (params?: ProductQueryParams): Promise<{ products: Product[]; pagination: PaginationMeta }> => {
    const res = await apiClient.get<ApiResponse<Product[]>>('/products', { params });
    return {
      products: res.data.data || [],
      pagination: res.data.pagination!,
    };
  },

  getById: async (id: string): Promise<Product> => {
    const res = await apiClient.get<ApiResponse<{ product: Product }>>(`/products/${id}`);
    return res.data.data!.product;
  },

  create: async (data: Partial<Product>): Promise<Product> => {
    const res = await apiClient.post<ApiResponse<{ product: Product }>>('/products', data);
    return res.data.data!.product;
  },

  update: async (id: string, data: Partial<Product>): Promise<Product> => {
    const res = await apiClient.put<ApiResponse<{ product: Product }>>(`/products/${id}`, data);
    return res.data.data!.product;
  },

  getCategories: async (): Promise<string[]> => {
    const res = await apiClient.get<ApiResponse<{ categories: string[] }>>('/products/categories');
    return res.data.data!.categories;
  },
};
