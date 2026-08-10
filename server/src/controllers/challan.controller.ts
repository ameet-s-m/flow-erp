import { Request, Response, NextFunction } from 'express';
import { ChallanService } from '../services/challan.service.js';
import { PdfService } from '../services/pdf.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class ChallanController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ChallanService.listChallans(req.query as any);
      return ApiResponse.paginated(res, 'Challans retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const challan = await ChallanService.getChallanById(id);
      return ApiResponse.success(res, 'Challan details retrieved', { challan });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const createdById = req.user!.id;
      const challan = await ChallanService.createChallan({
        ...req.body,
        createdById,
      });

      return ApiResponse.created(
        res,
        challan.status === 'CONFIRMED'
          ? 'Challan created and stock deducted successfully'
          : 'Challan saved as Draft',
        { challan }
      );
    } catch (error) {
      next(error);
    }
  }

  static async confirm(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const confirmedById = req.user!.id;

      const challan = await ChallanService.confirmChallan(id, confirmedById);
      return ApiResponse.success(res, `Challan ${challan.challanNumber} confirmed and stock deducted successfully`, {
        challan,
      });
    } catch (error) {
      next(error);
    }
  }

  static async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const cancelledById = req.user!.id;

      const challan = await ChallanService.cancelChallan(id, cancelledById);
      return ApiResponse.success(res, `Challan ${challan.challanNumber} has been cancelled`, { challan });
    } catch (error) {
      next(error);
    }
  }

  static async downloadPdf(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const pdfBuffer = await PdfService.generateChallanPdf(id);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="Challan-${id}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      next(error);
    }
  }
}
