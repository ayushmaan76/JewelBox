import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async list(page = 1, pageSize = 20, search?: string) {
    const where = search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { phone: { contains: search } },
            { code: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({
        where: { ...where, isActive: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customer.count({ where: { ...where, isActive: true } }),
    ]);
    return {
      items: items.map((c) => ({
        ...c,
        creditBalance: Number(c.creditBalance),
        creditLimit: Number(c.creditLimit),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getById(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        sales: { take: 10, orderBy: { createdAt: 'desc' } },
        ledgerEntries: { take: 20, orderBy: { date: 'desc' } },
      },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return {
      ...customer,
      creditBalance: Number(customer.creditBalance),
      creditLimit: Number(customer.creditLimit),
      sales: customer.sales.map((s) => ({
        ...s,
        totalAmount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
      })),
      ledgerEntries: customer.ledgerEntries.map((e) => ({
        ...e,
        amount: Number(e.amount),
        balance: Number(e.balance),
      })),
    };
  }

  async create(data: Record<string, unknown>) {
    const count = await this.prisma.customer.count();
    return this.prisma.customer.create({
      data: {
        code: `CUST-${String(count + 1).padStart(4, '0')}`,
        firstName: data.firstName as string,
        lastName: data.lastName as string | undefined,
        email: data.email as string | undefined,
        phone: data.phone as string,
        address: data.address as string | undefined,
        city: data.city as string | undefined,
        gstin: data.gstin as string | undefined,
        creditLimit: (data.creditLimit as number) ?? 0,
      },
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    await this.getById(id);
    return this.prisma.customer.update({ where: { id }, data: data as never });
  }
}
