import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

// Get aggregated operational metrics (All authenticated roles)
router.get('/metrics', DashboardController.getMetrics);

export default router;
