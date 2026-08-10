import { Request, Response, NextFunction } from 'express';
import { DashboardService } from '../services/dashboard.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class DashboardController {
  static async getMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const metrics = await DashboardService.getMetrics();
      return ApiResponse.success(res, 'Dashboard metrics retrieved', { metrics });
    } catch (error) {
      next(error);
    }
  }
}
