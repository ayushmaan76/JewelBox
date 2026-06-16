import { Injectable } from '@nestjs/common';
import { BillStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async dailySales(branchId: string | undefined, date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const sales = await this.prisma.sale.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        saleDate: { gte: start, lt: end },
        status: BillStatus.COMPLETED,
      },
    });

    return {
      count: sales.length,
      totalSales: sales.reduce((s, sale) => s + Number(sale.totalAmount), 0),
      totalProfit: sales.reduce((s, sale) => s + Number(sale.profit), 0),
      totalGst: sales.reduce((s, sale) => s + Number(sale.gstAmount), 0),
    };
  }

  async monthlySummary(branchId: string | undefined, year: number, month: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const [sales, purchases, expenses] = await Promise.all([
      this.prisma.sale.aggregate({
        where: {
          ...(branchId ? { branchId } : {}),
          saleDate: { gte: start, lt: end },
          status: BillStatus.COMPLETED,
        },
        _sum: { totalAmount: true, profit: true },
        _count: true,
      }),
      this.prisma.purchase.aggregate({
        where: { ...(branchId ? { branchId } : {}), purchaseDate: { gte: start, lt: end } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      this.prisma.expense.aggregate({
        where: { ...(branchId ? { branchId } : {}), expenseDate: { gte: start, lt: end } },
        _sum: { amount: true },
      }),
    ]);

    const revenue = Number(sales._sum.totalAmount ?? 0);
    const costOfGoods = Number(purchases._sum.totalAmount ?? 0);
    const expenseTotal = Number(expenses._sum.amount ?? 0);
    const grossProfit = revenue - costOfGoods;

    return {
      revenue,
      costOfGoods,
      expenses: expenseTotal,
      grossProfit,
      netProfit: grossProfit - expenseTotal,
      salesCount: sales._count,
    };
  }

  async inventoryReport(branchId?: string) {
    const items = await this.prisma.inventory.findMany({
      where: { ...(branchId ? { branchId } : {}), isActive: true },
      include: { category: true },
      orderBy: { stockStatus: 'asc' },
    });

    const metalMap = new Map<string, number>();
    let totalStockValue = 0;
    let totalCostValue = 0;

    for (const item of items) {
      totalStockValue += Number(item.sellingPrice ?? 0) * item.quantity;
      totalCostValue += Number(item.costPrice ?? 0) * item.quantity;
      const key = item.metalType;
      metalMap.set(key, (metalMap.get(key) ?? 0) + Number(item.netWeight) * item.quantity);
    }

    return {
      totalItems: items.length,
      totalStockValue,
      totalCostValue,
      metalWeights: [...metalMap.entries()].map(([metalType, totalWeight]) => ({
        metalType,
        totalWeight,
      })),
    };
  }
}
