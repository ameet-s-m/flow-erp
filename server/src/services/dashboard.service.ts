import { prisma } from '../config/database.js';
import { DashboardMetrics } from '../types/index.js';

export class DashboardService {
  static async getMetrics(): Promise<DashboardMetrics> {
    const [
      totalCustomers,
      activeCustomers,
      leadCustomers,
      inactiveCustomers,
      products,
      totalChallans,
      draftChallans,
      confirmedChallans,
      cancelledChallans,
      confirmedAgg,
      recentMovements,
      recentCustomers,
      pendingFollowUps,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { status: 'ACTIVE' } }),
      prisma.customer.count({ where: { status: 'LEAD' } }),
      prisma.customer.count({ where: { status: 'INACTIVE' } }),

      prisma.product.findMany({
        where: { isActive: true },
        select: { unitPrice: true, currentStock: true, minStockAlert: true },
      }),

      prisma.challan.count(),
      prisma.challan.count({ where: { status: 'DRAFT' } }),
      prisma.challan.count({ where: { status: 'CONFIRMED' } }),
      prisma.challan.count({ where: { status: 'CANCELLED' } }),

      prisma.challan.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { grandTotal: true },
      }),

      prisma.inventoryMovement.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { name: true, sku: true } },
          createdBy: { select: { name: true, role: true } },
        },
      }),

      prisma.customer.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          businessName: true,
          customerType: true,
          status: true,
          createdAt: true,
        },
      }),

      prisma.customer.findMany({
        where: {
          followUpDate: {
            not: null,
          },
        },
        take: 5,
        orderBy: { followUpDate: 'asc' },
        select: {
          id: true,
          name: true,
          businessName: true,
          phone: true,
          followUpDate: true,
          notes: true,
        },
      }),
    ]);

    // Calculate inventory metrics
    let totalUnitsInStock = 0;
    let totalInventoryValue = 0;
    let lowStockCount = 0;

    for (const p of products) {
      totalUnitsInStock += p.currentStock;
      totalInventoryValue += p.currentStock * p.unitPrice;
      if (p.currentStock <= p.minStockAlert) {
        lowStockCount++;
      }
    }

    return {
      customers: {
        total: totalCustomers,
        active: activeCustomers,
        leads: leadCustomers,
        inactive: inactiveCustomers,
      },
      inventory: {
        totalProducts: products.length,
        totalUnitsInStock,
        totalInventoryValue: Math.round(totalInventoryValue * 100) / 100,
        lowStockCount,
      },
      challans: {
        total: totalChallans,
        draftCount: draftChallans,
        confirmedCount: confirmedChallans,
        cancelledCount: cancelledChallans,
        confirmedRevenue: Math.round((confirmedAgg._sum.grandTotal || 0) * 100) / 100,
      },
      recentMovements,
      recentCustomers,
      pendingFollowUps,
    };
  }
}
