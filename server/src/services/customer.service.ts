import { prisma } from '../config/database.js';
import { CustomerStatus, CustomerType, PaginatedResult } from '../types/index.js';

export interface CustomerFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  customerType?: CustomerType;
  status?: CustomerStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class CustomerService {
  static async listCustomers(params: CustomerFilterParams): Promise<PaginatedResult<any>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (params.search) {
      const search = params.search.trim();
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { businessName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { gstNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (params.customerType) {
      where.customerType = params.customerType;
    }

    if (params.status) {
      where.status = params.status;
    }

    const orderBy: any = {};
    const validSortFields = ['name', 'businessName', 'createdAt', 'followUpDate', 'status'];
    const sortBy = validSortFields.includes(params.sortBy || '') ? params.sortBy! : 'createdAt';
    orderBy[sortBy] = params.sortOrder || 'desc';

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          _count: {
            select: {
              challans: true,
              followUps: true,
            },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: customers,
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

  static async getCustomerById(id: string) {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        followUps: {
          orderBy: { createdAt: 'desc' },
          include: {
            createdBy: {
              select: { id: true, name: true, role: true },
            },
          },
        },
        challans: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            challanNumber: true,
            status: true,
            totalQuantity: true,
            grandTotal: true,
            createdAt: true,
            confirmedAt: true,
          },
        },
      },
    });

    if (!customer) {
      const error: any = new Error('Customer not found');
      error.statusCode = 404;
      throw error;
    }

    return customer;
  }

  static async createCustomer(data: any) {
    return prisma.customer.create({
      data: {
        name: data.name.trim(),
        businessName: data.businessName.trim(),
        email: data.email ? data.email.trim().toLowerCase() : null,
        phone: data.phone.trim(),
        gstNumber: data.gstNumber ? data.gstNumber.trim().toUpperCase() : null,
        customerType: data.customerType,
        address: data.address.trim(),
        status: data.status || 'ACTIVE',
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
        notes: data.notes ? data.notes.trim() : null,
      },
    });
  }

  static async updateCustomer(id: string, data: any) {
    await this.getCustomerById(id);

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.businessName !== undefined) updateData.businessName = data.businessName.trim();
    if (data.email !== undefined) updateData.email = data.email ? data.email.trim().toLowerCase() : null;
    if (data.phone !== undefined) updateData.phone = data.phone.trim();
    if (data.gstNumber !== undefined) updateData.gstNumber = data.gstNumber ? data.gstNumber.trim().toUpperCase() : null;
    if (data.customerType !== undefined) updateData.customerType = data.customerType;
    if (data.address !== undefined) updateData.address = data.address.trim();
    if (data.status !== undefined) updateData.status = data.status;
    if (data.followUpDate !== undefined) updateData.followUpDate = data.followUpDate ? new Date(data.followUpDate) : null;
    if (data.notes !== undefined) updateData.notes = data.notes ? data.notes.trim() : null;

    return prisma.customer.update({
      where: { id },
      data: updateData,
    });
  }

  static async deleteCustomer(id: string) {
    await this.getCustomerById(id);

    // Check if customer has confirmed challans
    const confirmedChallans = await prisma.challan.count({
      where: { customerId: id, status: 'CONFIRMED' },
    });

    if (confirmedChallans > 0) {
      const error: any = new Error(
        'Cannot delete customer with existing confirmed challans. Please mark the customer as Inactive instead.'
      );
      error.statusCode = 400;
      throw error;
    }

    return prisma.customer.delete({
      where: { id },
    });
  }

  static async addFollowUp(customerId: string, createdById: string, notes: string, nextFollowUpDate?: string | null, status = 'COMPLETED') {
    const customer = await this.getCustomerById(customerId);

    return prisma.$transaction(async (tx) => {
      const followUp = await tx.customerFollowUp.create({
        data: {
          customerId,
          createdById,
          notes: notes.trim(),
          nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
          status,
        },
        include: {
          createdBy: {
            select: { id: true, name: true, role: true },
          },
        },
      });

      // Update customer followUpDate if provided
      if (nextFollowUpDate) {
        await tx.customer.update({
          where: { id: customerId },
          data: { followUpDate: new Date(nextFollowUpDate) },
        });
      }

      return followUp;
    });
  }
}
