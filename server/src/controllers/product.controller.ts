import { Request, Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class ProductController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ProductService.listProducts(req.query as any);
      return ApiResponse.paginated(res, 'Products retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const product = await ProductService.getProductById(id);
      return ApiResponse.success(res, 'Product details retrieved', { product });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const createdById = req.user!.id;
      const product = await ProductService.createProduct(req.body, createdById);
      return ApiResponse.created(res, 'Product created successfully', { product });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const product = await ProductService.updateProduct(id, req.body);
      return ApiResponse.success(res, 'Product updated successfully', { product });
    } catch (error) {
      next(error);
    }
  }

  static async getCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await ProductService.getCategories();
      return ApiResponse.success(res, 'Categories retrieved', { categories });
    } catch (error) {
      next(error);
    }
  }
}
