import { z } from 'zod';

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Product name must be at least 2 characters'),
    sku: z.string().min(2, 'SKU must be at least 2 characters').toUpperCase(),
    category: z.string().min(2, 'Category is required'),
    unitPrice: z.number().positive('Unit price must be greater than 0'),
    currentStock: z.number().int().min(0, 'Initial stock cannot be negative').default(0),
    minStockAlert: z.number().int().min(0, 'Minimum alert stock cannot be negative').default(10),
    location: z.string().min(2, 'Warehouse location is required').default('Main Warehouse'),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID'),
  }),
  body: createProductSchema.shape.body.omit({ currentStock: true }).partial(),
});

export const listProductsQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 10)),
    search: z.string().optional(),
    category: z.string().optional(),
    lowStock: z
      .string()
      .optional()
      .transform((v) => v === 'true'),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});
