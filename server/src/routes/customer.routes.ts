import { Router } from 'express';
import { CustomerController } from '../controllers/customer.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  addFollowUpSchema,
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
} from '../validators/customer.validator.js';

const router = Router();

// All customer routes require authentication
router.use(authenticate);

// List customers (All roles)
router.get('/', validate(listCustomersQuerySchema), CustomerController.list);

// Get single customer (All roles)
router.get('/:id', CustomerController.getById);

// Create customer (Admin, Sales)
router.post('/', requireRole('ADMIN', 'SALES'), validate(createCustomerSchema), CustomerController.create);

// Update customer (Admin, Sales)
router.put('/:id', requireRole('ADMIN', 'SALES'), validate(updateCustomerSchema), CustomerController.update);

// Delete customer (Admin only)
router.delete('/:id', requireRole('ADMIN'), CustomerController.delete);

// Add follow-up note (Admin, Sales)
router.post('/:id/follow-ups', requireRole('ADMIN', 'SALES'), validate(addFollowUpSchema), CustomerController.addFollowUp);

export default router;
