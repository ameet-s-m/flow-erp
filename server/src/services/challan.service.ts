import { prisma } from '../config/database.js';
import { ChallanStatus, PaginatedResult } from '../types/index.js';
import { generateChallanNumber } from '../utils/challanNumber.js';

export interface ChallanItemInput {
  productId: string;
  quantity: number;
}

export interface CreateChallanDTO {
  customerId: string;
  items: ChallanItemInput[];
  status?: 'DRAFT' | 'CONFIRMED';
  notes?: string | null;
  taxRate?: number;
  createdById: string;
}

export interface ChallanFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  customerId?: string;
  status?: ChallanStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class ChallanService {
  static async listChallans(params: ChallanFilterParams): Promise<PaginatedResult<any>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (params.search) {
      const search = params.search.trim();
      where.OR = [
        { challanNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
        { customer: { businessName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    if (params.customerId) {
      where.customerId = params.customerId;
    }

    if (params.status) {
      where.status = params.status;
    }

    const orderBy: any = {};
    const validSortFields = ['challanNumber', 'createdAt', 'grandTotal', 'status', 'totalQuantity'];
    const sortBy = validSortFields.includes(params.sortBy || '') ? params.sortBy! : 'createdAt';
    orderBy[sortBy] = params.sortOrder || 'desc';

    const [total, challans] = await Promise.all([
      prisma.challan.count({ where }),
      prisma.challan.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          customer: {
            select: { id: true, name: true, businessName: true, phone: true, email: true },
          },
          createdBy: {
            select: { id: true, name: true, role: true },
          },
          items: {
            include: {
              product: {
                select: { id: true, name: true, sku: true },
              },
            },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: challans,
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

  static async getChallanById(id: string) {
    const challan = await prisma.challan.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: {
          select: { id: true, name: true, role: true, email: true },
        },
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!challan) {
      const error: any = new Error('Challan not found');
      error.statusCode = 404;
      throw error;
    }

    return challan;
  }

  static async createChallan(data: CreateChallanDTO) {
    const { customerId, items, status = 'DRAFT', notes, taxRate = 18.0, createdById } = data;

    if (!items || items.length === 0) {
      const error: any = new Error('A challan must contain at least one item');
      error.statusCode = 400;
      throw error;
    }

    // Verify customer exists
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      const error: any = new Error('Selected customer not found');
      error.statusCode = 404;
      throw error;
    }

    // Fetch product details for snapshot
    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    if (products.length !== productIds.length) {
      const error: any = new Error('One or more selected products are invalid or inactive');
      error.statusCode = 400;
      throw error;
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Calculate line items with historical snapshot
    let totalQuantity = 0;
    let subTotal = 0;

    const preparedItems = items.map((item) => {
      const prod = productMap.get(item.productId)!;
      const lineTotal = prod.unitPrice * item.quantity;
      totalQuantity += item.quantity;
      subTotal += lineTotal;

      return {
        productId: prod.id,
        productNameSnapshot: prod.name,
        skuSnapshot: prod.sku,
        unitPriceSnapshot: prod.unitPrice,
        quantity: item.quantity,
        lineTotal,
      };
    });

    const taxAmount = (subTotal * taxRate) / 100;
    const grandTotal = subTotal + taxAmount;
    const challanNumber = await generateChallanNumber();

    // If status is CONFIRMED, run atomic stock deduction check in transaction
    if (status === 'CONFIRMED') {
      return prisma.$transaction(async (tx) => {
        // Stock verification
        for (const item of items) {
          const currentProd = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (!currentProd) {
            throw new Error(`Product not found`);
          }

          if (currentProd.currentStock < item.quantity) {
            const error: any = new Error(
              `Insufficient stock for "${currentProd.name}" (${currentProd.sku}). Available: ${currentProd.currentStock}, Requested: ${item.quantity}.`
            );
            error.statusCode = 400;
            throw error;
          }

          // Decrement stock
          await tx.product.update({
            where: { id: item.productId },
            data: {
              currentStock: currentProd.currentStock - item.quantity,
            },
          });
        }

        // Create challan
        const createdChallan = await tx.challan.create({
          data: {
            challanNumber,
            customerId,
            status: 'CONFIRMED',
            totalQuantity,
            subTotal,
            taxRate,
            taxAmount,
            grandTotal,
            notes: notes ? notes.trim() : null,
            createdById,
            confirmedAt: new Date(),
            items: {
              create: preparedItems,
            },
          },
          include: {
            customer: true,
            items: true,
          },
        });

        // Record OUT inventory movements
        for (const item of preparedItems) {
          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              type: 'OUT',
              quantity: item.quantity,
              reason: `Sales delivery via Challan ${challanNumber}`,
              referenceType: 'CHALLAN_CONFIRMATION',
              referenceId: createdChallan.id,
              createdById,
            },
          });
        }

        return createdChallan;
      });
    }

    // Save as DRAFT (no stock changes)
    return prisma.challan.create({
      data: {
        challanNumber,
        customerId,
        status: 'DRAFT',
        totalQuantity,
        subTotal,
        taxRate,
        taxAmount,
        grandTotal,
        notes: notes ? notes.trim() : null,
        createdById,
        items: {
          create: preparedItems,
        },
      },
      include: {
        customer: true,
        items: true,
      },
    });
  }

  static async confirmChallan(id: string, confirmedById: string) {
    const challan = await prisma.challan.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!challan) {
      const error: any = new Error('Challan not found');
      error.statusCode = 404;
      throw error;
    }

    if (challan.status === 'CONFIRMED') {
      const error: any = new Error('Challan is already confirmed');
      error.statusCode = 400;
      throw error;
    }

    if (challan.status === 'CANCELLED') {
      const error: any = new Error('Cannot confirm a cancelled challan');
      error.statusCode = 400;
      throw error;
    }

    // Atomic transaction: verify stock, decrement, create OUT movements, update challan
    return prisma.$transaction(async (tx) => {
      for (const item of challan.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product || !product.isActive) {
          const error: any = new Error(`Product "${item.productNameSnapshot}" is no longer available.`);
          error.statusCode = 400;
          throw error;
        }

        if (product.currentStock < item.quantity) {
          const error: any = new Error(
            `Insufficient stock for "${product.name}" (${product.sku}). Available: ${product.currentStock}, Requested: ${item.quantity}.`
          );
          error.statusCode = 400;
          throw error;
        }

        // Deduct stock
        await tx.product.update({
          where: { id: item.productId },
          data: {
            currentStock: product.currentStock - item.quantity,
          },
        });

        // Record OUT movement
        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            type: 'OUT',
            quantity: item.quantity,
            reason: `Sales delivery via Challan ${challan.challanNumber}`,
            referenceType: 'CHALLAN_CONFIRMATION',
            referenceId: challan.id,
            createdById: confirmedById,
          },
        });
      }

      // Mark challan as CONFIRMED
      const confirmed = await tx.challan.update({
        where: { id },
        data: {
          status: 'CONFIRMED',
          confirmedAt: new Date(),
        },
        include: {
          customer: true,
          items: true,
        },
      });

      return confirmed;
    });
  }

  static async cancelChallan(id: string, cancelledById: string) {
    const challan = await prisma.challan.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!challan) {
      const error: any = new Error('Challan not found');
      error.statusCode = 404;
      throw error;
    }

    if (challan.status === 'CANCELLED') {
      const error: any = new Error('Challan is already cancelled');
      error.statusCode = 400;
      throw error;
    }

    // If DRAFT, just update status
    if (challan.status === 'DRAFT') {
      return prisma.challan.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
        include: {
          customer: true,
          items: true,
        },
      });
    }

    // If CONFIRMED, restore stock via transaction and create IN movements
    return prisma.$transaction(async (tx) => {
      for (const item of challan.items) {
        // Increment stock back
        await tx.product.update({
          where: { id: item.productId },
          data: {
            currentStock: {
              increment: item.quantity,
            },
          },
        });

        // Record IN movement (cancellation rollback)
        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            type: 'IN',
            quantity: item.quantity,
            reason: `Restocked due to cancellation of Challan ${challan.challanNumber}`,
            referenceType: 'CHALLAN_CANCELLATION',
            referenceId: challan.id,
            createdById: cancelledById,
          },
        });
      }

      const cancelled = await tx.challan.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
        include: {
          customer: true,
          items: true,
        },
      });

      return cancelled;
    });
  }
}
