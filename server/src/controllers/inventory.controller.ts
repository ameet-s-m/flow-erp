import { Request, Response, NextFunction } from 'express';
import { InventoryService } from '../services/inventory.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class InventoryController {
  static async listMovements(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await InventoryService.listMovements(req.query as any);
      return ApiResponse.paginated(res, 'Inventory movements retrieved', result);
    } catch (error) {
      next(error);
    }
  }

  static async adjustStock(req: Request, res: Response, next: NextFunction) {
    try {
      const createdById = req.user!.id;
      const { productId, type, quantity, reason, referenceType, referenceId } = req.body;

      const result = await InventoryService.adjustStock({
        productId,
        type,
        quantity,
        reason,
        referenceType,
        referenceId,
        createdById,
      });

      return ApiResponse.created(res, `Stock successfully updated with ${type} movement`, result);
    } catch (error) {
      next(error);
    }
  }
}
