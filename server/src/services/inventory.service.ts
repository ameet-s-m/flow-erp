import { prisma } from '../config/database.js';
import { MovementType, PaginatedResult, ReferenceType } from '../types/index.js';

export interface MovementFilterParams {
  page?: number;
  limit?: number;
  productId?: string;
  type?: MovementType;
  referenceType?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class InventoryService {
  static async adjustStock(data: {
    productId: string;
    type: MovementType;
    quantity: number;
    reason: string;
    referenceType?: ReferenceType;
    referenceId?: string;
    createdById: string;
  }) {
    const { productId, type, quantity, reason, referenceType = 'MANUAL_ADJUSTMENT', referenceId, createdById } = data;

    if (quantity <= 0) {
      const error: any = new Error('Movement quantity must be a positive integer');
      error.statusCode = 400;
      throw error;
    }

    return prisma.$transaction(async (tx) => {
      // Lock and fetch current product state
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product || !product.isActive) {
        const error: any = new Error('Product not found or inactive');
        error.statusCode = 404;
        throw error;
      }

      let newStock = product.currentStock;

      if (type === 'IN') {
        newStock += quantity;
      } else if (type === 'OUT') {
        if (product.currentStock < quantity) {
          const error: any = new Error(
            `Insufficient stock for "${product.name}" (${product.sku}). Available: ${product.currentStock}, Requested: ${quantity}.`
          );
          error.statusCode = 400;
          throw error;
        }
        newStock -= quantity;
      }

      // Update product current stock
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { currentStock: newStock },
      });

      // Record movement audit log
      const movement = await tx.inventoryMovement.create({
        data: {
          productId,
          type,
          quantity,
          reason: reason.trim(),
          referenceType: referenceType as any,
          referenceId,
          createdById,
        },
        include: {
          product: {
            select: { id: true, name: true, sku: true, category: true },
          },
          createdBy: {
            select: { id: true, name: true, role: true },
          },
        },
      });

      return {
        product: updatedProduct,
        movement,
      };
    });
  }

  static async listMovements(params: MovementFilterParams): Promise<PaginatedResult<any>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (params.productId) {
      where.productId = params.productId;
    }

    if (params.type) {
      where.type = params.type;
    }

    if (params.referenceType) {
      where.referenceType = params.referenceType;
    }

    const orderBy: any = {};
    const validSortFields = ['createdAt', 'quantity'];
    const sortBy = validSortFields.includes(params.sortBy || '') ? params.sortBy! : 'createdAt';
    orderBy[sortBy] = params.sortOrder || 'desc';

    const [total, movements] = await Promise.all([
      prisma.inventoryMovement.count({ where }),
      prisma.inventoryMovement.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          product: {
            select: { id: true, name: true, sku: true, category: true, unitPrice: true },
          },
          createdBy: {
            select: { id: true, name: true, role: true },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: movements,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }
}
