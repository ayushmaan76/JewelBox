import { Injectable } from '@nestjs/common';
import { ExpenseCategory } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class ExpensesService {
  constructor(private prisma: PrismaService) {}

  list(branchId: string | undefined, page = 1, pageSize = 20) {
    const where = branchId ? { branchId } : {};
    return Promise.all([
      this.prisma.expense.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { expenseDate: 'desc' },
      }),
      this.prisma.expense.count({ where }),
    ]).then(([items, total]) => ({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }));
  }

  create(
    branchId: string,
    data: { category: ExpenseCategory; description: string; amount: number; reference?: string },
  ) {
    return this.prisma.expense.create({
      data: { branchId, ...data },
    });
  }
}
