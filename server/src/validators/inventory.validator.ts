import { z } from 'zod';

export const createMovementSchema = z.object({
  body: z.object({
    productId: z.string().uuid('Invalid product ID'),
    type: z.enum(['IN', 'OUT'], { required_error: 'Movement type must be IN or OUT' }),
    quantity: z.number().int().positive('Quantity must be a positive integer'),
    reason: z.string().min(3, 'Audit reason is required (minimum 3 characters)'),
    referenceType: z
      .enum(['MANUAL_ADJUSTMENT', 'RESTOCK', 'RETURN', 'CHALLAN_CONFIRMATION', 'CHALLAN_CANCELLATION'])
      .default('MANUAL_ADJUSTMENT'),
    referenceId: z.string().optional(),
  }),
});

export const listMovementsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 10)),
    productId: z.string().uuid().optional(),
    type: z.enum(['IN', 'OUT']).optional(),
    referenceType: z.string().optional(),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});
