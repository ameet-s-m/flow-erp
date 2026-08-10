import { Router } from 'express';
import { ChallanController } from '../controllers/challan.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  challanIdParamSchema,
  createChallanSchema,
  listChallansQuerySchema,
} from '../validators/challan.validator.js';

const router = Router();

router.use(authenticate);

// List challans (All roles)
router.get('/', validate(listChallansQuerySchema), ChallanController.list);

// Download PDF (All roles)
router.get('/:id/pdf', validate(challanIdParamSchema), ChallanController.downloadPdf);

// Get single challan (All roles)
router.get('/:id', validate(challanIdParamSchema), ChallanController.getById);

// Create challan (Admin, Sales)
router.post('/', requireRole('ADMIN', 'SALES'), validate(createChallanSchema), ChallanController.create);

// Confirm challan & deduct stock (Admin, Sales)
router.post('/:id/confirm', requireRole('ADMIN', 'SALES'), validate(challanIdParamSchema), ChallanController.confirm);

// Cancel challan (Admin, Accounts)
router.post('/:id/cancel', requireRole('ADMIN', 'ACCOUNTS'), validate(challanIdParamSchema), ChallanController.cancel);

export default router;
