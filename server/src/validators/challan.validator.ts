import { z } from 'zod';

export const challanItemInputSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be at least 1'),
});

export const createChallanSchema = z.object({
  body: z.object({
    customerId: z.string().uuid('Invalid customer ID'),
    items: z.array(challanItemInputSchema).min(1, 'Challan must contain at least one product item'),
    status: z.enum(['DRAFT', 'CONFIRMED']).default('DRAFT'),
    notes: z.string().optional().nullable(),
    taxRate: z.number().min(0).max(100).default(18.0),
  }),
});

export const updateChallanSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid challan ID'),
  }),
  body: z.object({
    customerId: z.string().uuid('Invalid customer ID').optional(),
    items: z.array(challanItemInputSchema).min(1).optional(),
    notes: z.string().optional().nullable(),
    taxRate: z.number().min(0).max(100).optional(),
  }),
});

export const challanIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid challan ID'),
  }),
});

export const listChallansQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 10)),
    search: z.string().optional(),
    customerId: z.string().uuid().optional(),
    status: z.enum(['DRAFT', 'CONFIRMED', 'CANCELLED']).optional(),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});
