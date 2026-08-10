import { Request, Response, NextFunction } from 'express';
import { CustomerService } from '../services/customer.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export class CustomerController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await CustomerService.listCustomers(req.query as any);
      return ApiResponse.paginated(res, 'Customers retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const customer = await CustomerService.getCustomerById(id);
      return ApiResponse.success(res, 'Customer details retrieved', { customer });
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await CustomerService.createCustomer(req.body);
      return ApiResponse.created(res, 'Customer created successfully', { customer });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const customer = await CustomerService.updateCustomer(id, req.body);
      return ApiResponse.success(res, 'Customer updated successfully', { customer });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await CustomerService.deleteCustomer(id);
      return ApiResponse.success(res, 'Customer deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  static async addFollowUp(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const createdById = req.user!.id;
      const { notes, nextFollowUpDate, status } = req.body;

      const followUp = await CustomerService.addFollowUp(id, createdById, notes, nextFollowUpDate, status);
      return ApiResponse.created(res, 'Follow-up note recorded successfully', { followUp });
    } catch (error) {
      next(error);
    }
  }
}
