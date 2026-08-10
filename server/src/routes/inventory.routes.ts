import { Router } from 'express';
import { InventoryController } from '../controllers/inventory.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createMovementSchema, listMovementsQuerySchema } from '../validators/inventory.validator.js';

const router = Router();

router.use(authenticate);

// List inventory movements (All roles)
router.get('/movements', validate(listMovementsQuerySchema), InventoryController.listMovements);

// Manual stock adjustment (Admin, Warehouse only)
router.post(
  '/movements',
  requireRole('ADMIN', 'WAREHOUSE'),
  validate(createMovementSchema),
  InventoryController.adjustStock
);

export default router;
