import { Router } from 'express';
import { ProductController } from '../controllers/product.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from '../validators/product.validator.js';

const router = Router();

router.use(authenticate);

// Get distinct categories
router.get('/categories', ProductController.getCategories);

// List products (All roles)
router.get('/', validate(listProductsQuerySchema), ProductController.list);

// Get single product (All roles)
router.get('/:id', ProductController.getById);

// Create product (Admin, Warehouse)
router.post('/', requireRole('ADMIN', 'WAREHOUSE'), validate(createProductSchema), ProductController.create);

// Update product (Admin, Warehouse)
router.put('/:id', requireRole('ADMIN', 'WAREHOUSE'), validate(updateProductSchema), ProductController.update);

export default router;
