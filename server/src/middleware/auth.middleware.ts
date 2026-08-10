import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { JwtUserPayload } from '../types/index.js';
import { prisma } from '../config/database.js';

export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query.token && typeof req.query.token === 'string') {
      token = req.query.token;
    }

    if (!token) {
      return ApiResponse.error(res, 'Authentication token missing or invalid', 401);
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtUserPayload;

    // Verify user is still active in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return ApiResponse.error(res, 'User account is inactive or not found', 401);
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as any,
    };

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.error(res, 'Authentication token has expired. Please log in again.', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      return ApiResponse.error(res, 'Invalid authentication token', 401);
    }
    return ApiResponse.error(res, 'Authentication failed', 401);
  }
};
