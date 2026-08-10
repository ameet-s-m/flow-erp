import { Response } from 'express';
import { PaginatedResult } from '../types/index.js';

export class ApiResponse {
  static success<T>(res: Response, message: string, data?: T, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  static created<T>(res: Response, message: string, data?: T) {
    return this.success(res, message, data, 201);
  }

  static paginated<T>(res: Response, message: string, result: PaginatedResult<T>, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data: result.data,
      pagination: result.pagination,
    });
  }

  static error(res: Response, message: string, statusCode = 400, errors?: any) {
    return res.status(statusCode).json({
      success: false,
      message,
      errors,
    });
  }
}
