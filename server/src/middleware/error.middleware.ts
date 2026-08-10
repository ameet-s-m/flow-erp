import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';
import { Prisma } from '@prisma/client';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction): any => {
  logger.error(`Unhandled Error at ${req.method} ${req.originalUrl}:`, err);

  // Prisma unique constraint violation (P2002)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = (err.meta?.target as string[]) || ['Field'];
      return ApiResponse.error(
        res,
        `A record with this ${Array.isArray(target) ? target.join(', ') : target} already exists.`,
        409
      );
    }
    if (err.code === 'P2025') {
      return ApiResponse.error(res, 'Record not found in the database.', 404);
    }
    if (err.code === 'P2003') {
      return ApiResponse.error(res, 'Foreign key constraint failed. Related record does not exist.', 400);
    }
  }

  // Handle generic custom errors with status codes
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error. Please try again later.';

  return ApiResponse.error(
    res,
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'An unexpected internal server error occurred.'
      : message,
    statusCode
  );
};
