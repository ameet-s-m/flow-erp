import { apiClient } from './client';
import { ApiResponse, DashboardMetrics } from '../types';

export const dashboardApi = {
  getMetrics: async (): Promise<DashboardMetrics> => {
    const res = await apiClient.get<ApiResponse<{ metrics: DashboardMetrics }>>('/dashboard/metrics');
    return res.data.data!.metrics;
  },
};
