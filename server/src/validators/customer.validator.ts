import { z } from 'zod';

export const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Contact person name must be at least 2 characters'),
    businessName: z.string().min(2, 'Business name must be at least 2 characters'),
    email: z.string().email('Invalid email address').optional().or(z.literal('')),
    phone: z.string().min(10, 'Phone number must be at least 10 digits').max(15, 'Phone number too long'),
    gstNumber: z.string().optional().or(z.literal('')),
    customerType: z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']).default('WHOLESALE'),
    address: z.string().min(5, 'Address must be at least 5 characters'),
    status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE']).default('ACTIVE'),
    followUpDate: z.string().datetime().optional().nullable().or(z.literal('')),
    notes: z.string().optional().nullable(),
  }),
});

export const updateCustomerSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid customer ID'),
  }),
  body: createCustomerSchema.shape.body.partial(),
});

export const addFollowUpSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid customer ID'),
  }),
  body: z.object({
    notes: z.string().min(3, 'Follow-up note must be at least 3 characters'),
    nextFollowUpDate: z.string().datetime().optional().nullable().or(z.literal('')),
    status: z.string().optional().default('COMPLETED'),
  }),
});

export const listCustomersQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 10)),
    search: z.string().optional(),
    customerType: z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']).optional(),
    status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE']).optional(),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});
