import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  async list(page = 1, pageSize = 20, search?: string) {
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { code: { contains: search, mode: 'insensitive' as const } },
            { gstin: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where: { ...where, isActive: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.supplier.count({ where: { ...where, isActive: true } }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async getById(id: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: {
        purchases: { take: 10, orderBy: { createdAt: 'desc' } },
        ledgerEntries: { take: 20, orderBy: { date: 'desc' } },
      },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');
    return supplier;
  }

  async create(data: Record<string, unknown>) {
    const count = await this.prisma.supplier.count();
    return this.prisma.supplier.create({
      data: {
        code: `SUP-${String(count + 1).padStart(4, '0')}`,
        name: data.name as string,
        contactPerson: data.contactPerson as string | undefined,
        phone: data.phone as string,
        email: data.email as string | undefined,
        address: data.address as string | undefined,
        city: data.city as string | undefined,
        gstin: data.gstin as string | undefined,
      },
    });
  }
}
