import { prisma } from '../config/database.js';
import { PaginatedResult } from '../types/index.js';

export interface ProductFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  lowStock?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class ProductService {
  static async listProducts(params: ProductFilterParams): Promise<PaginatedResult<any>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (params.search) {
      const search = params.search.trim();
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (params.category) {
      where.category = params.category;
    }

    // For low stock: currentStock <= minStockAlert
    // Prisma PostgreSQL allows field comparison via Prisma.sql or raw, or we filter in memory/Prisma
    // In Prisma, we can do query or filter
    let products: any[];
    let total: number;

    if (params.lowStock) {
      // Fetch matching low-stock products
      const allMatching = await prisma.product.findMany({
        where,
        orderBy: { currentStock: 'asc' },
      });
      const lowStockProducts = allMatching.filter((p) => p.currentStock <= p.minStockAlert);
      total = lowStockProducts.length;
      products = lowStockProducts.slice(skip, skip + limit);
    } else {
      const orderBy: any = {};
      const validSortFields = ['name', 'sku', 'category', 'unitPrice', 'currentStock', 'createdAt'];
      const sortBy = validSortFields.includes(params.sortBy || '') ? params.sortBy! : 'createdAt';
      orderBy[sortBy] = params.sortOrder || 'desc';

      [total, products] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: {
            _count: {
              select: {
                movements: true,
                challanItems: true,
              },
            },
          },
        }),
      ]);
    }

    const totalPages = Math.ceil(total / limit);

    return {
      data: products.map((p) => ({
        ...p,
        isLowStock: p.currentStock <= p.minStockAlert,
      })),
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

  static async getProductById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            createdBy: {
              select: { id: true, name: true, role: true },
            },
          },
        },
      },
    });

    if (!product) {
      const error: any = new Error('Product not found');
      error.statusCode = 404;
      throw error;
    }

    return {
      ...product,
      isLowStock: product.currentStock <= product.minStockAlert,
    };
  }

  static async createProduct(data: any, createdById: string) {
    const existing = await prisma.product.findUnique({
      where: { sku: data.sku.trim().toUpperCase() },
    });

    if (existing) {
      const error: any = new Error(`A product with SKU "${data.sku}" already exists`);
      error.statusCode = 409;
      throw error;
    }

    return prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: data.name.trim(),
          sku: data.sku.trim().toUpperCase(),
          category: data.category.trim(),
          unitPrice: data.unitPrice,
          currentStock: data.currentStock || 0,
          minStockAlert: data.minStockAlert ?? 10,
          location: data.location?.trim() || 'Main Warehouse',
        },
      });

      // If initial stock is positive, record an initial IN inventory movement
      if (product.currentStock > 0) {
        await tx.inventoryMovement.create({
          data: {
            productId: product.id,
            type: 'IN',
            quantity: product.currentStock,
            reason: 'Initial stock intake upon product creation',
            referenceType: 'RESTOCK',
            createdById,
          },
        });
      }

      return product;
    });
  }

  static async updateProduct(id: string, data: any) {
    await this.getProductById(id);

    if (data.sku) {
      const existing = await prisma.product.findFirst({
        where: {
          sku: data.sku.trim().toUpperCase(),
          NOT: { id },
        },
      });
      if (existing) {
        const error: any = new Error(`A product with SKU "${data.sku}" already exists`);
        error.statusCode = 409;
        throw error;
      }
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.sku !== undefined) updateData.sku = data.sku.trim().toUpperCase();
    if (data.category !== undefined) updateData.category = data.category.trim();
    if (data.unitPrice !== undefined) updateData.unitPrice = data.unitPrice;
    if (data.minStockAlert !== undefined) updateData.minStockAlert = data.minStockAlert;
    if (data.location !== undefined) updateData.location = data.location.trim();
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.product.update({
      where: { id },
      data: updateData,
    });
  }

  static async getCategories() {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ['category'],
    });
    return products.map((p) => p.category);
  }
}
