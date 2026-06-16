import { Injectable } from '@nestjs/common';
import { BillStatus, PaymentStatus, StockStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { calculateStockValue } from '../../domain/billing/billing.calculator';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats(branchId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const branchFilter = branchId ? { branchId } : {};

    const [
      todaySales,
      todayExpenses,
      pendingSales,
      lowStock,
      inventory,
      recentSales,
      featuredInventory,
    ] = await Promise.all([
      this.prisma.sale.aggregate({
        where: {
          ...branchFilter,
          saleDate: { gte: today, lt: tomorrow },
          status: BillStatus.COMPLETED,
        },
        _sum: { totalAmount: true, profit: true },
      }),
      this.prisma.expense.aggregate({
        where: { ...branchFilter, expenseDate: { gte: today, lt: tomorrow } },
        _sum: { amount: true },
      }),
      this.prisma.sale.findMany({
        where: {
          ...branchFilter,
          paymentStatus: { in: [PaymentStatus.PENDING, PaymentStatus.PARTIAL] },
          status: BillStatus.COMPLETED,
        },
        include: { customer: { select: { id: true, firstName: true, lastName: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.inventory.count({
        where: {
          ...branchFilter,
          stockStatus: { in: [StockStatus.LOW_STOCK, StockStatus.OUT_OF_STOCK] },
          isActive: true,
        },
      }),
      this.prisma.inventory.findMany({
        where: { ...branchFilter, isActive: true },
        select: {
          netWeight: true,
          sellingPrice: true,
          makingCharge: true,
          stoneCharge: true,
          quantity: true,
          costPrice: true,
        },
      }),
      this.prisma.sale.findMany({
        where: { ...branchFilter, status: BillStatus.COMPLETED },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { customer: { select: { firstName: true, lastName: true } } },
      }),
      this.prisma.inventory.findMany({
        where: { ...branchFilter, isActive: true, quantity: { gt: 0 } },
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { images: { where: { isPrimary: true }, take: 1 } },
      }),
    ]);

    const rates = await this.getLatestRates(branchId);
    const stockValue = rates
      ? calculateStockValue(
          inventory.map((i) => ({
            netWeight: Number(i.netWeight),
            rate: Number(rates.gold22k),
            makingCharge: Number(i.makingCharge),
            stoneCharge: Number(i.stoneCharge),
            quantity: i.quantity,
          })),
        )
      : inventory.reduce((s, i) => s + Number(i.sellingPrice) * i.quantity, 0);

    const salesChart = await this.getSalesChart(branchId, 7);

    const pendingTotal = pendingSales.reduce(
      (s, sale) => s + (Number(sale.totalAmount) - Number(sale.paidAmount)),
      0,
    );

    return {
      todaySales: Number(todaySales._sum.totalAmount ?? 0),
      todayProfit: Number(todaySales._sum.profit ?? 0),
      stockValue,
      expenses: Number(todayExpenses._sum.amount ?? 0),
      pendingPayments: pendingTotal,
      lowStockCount: lowStock,
      salesChart,
      pendingOrders: pendingSales.map((s) => ({
        saleId: s.id,
        invoiceNumber: s.invoiceNumber,
        customerId: s.customerId ?? '',
        customerName: s.customer
          ? `${s.customer.firstName} ${s.customer.lastName ?? ''}`.trim()
          : 'Walk-in',
        customerPhone: s.customer?.phone ?? '',
        totalAmount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
        dueAmount: Number(s.totalAmount) - Number(s.paidAmount),
        createdAt: s.createdAt.toISOString(),
      })),
      featuredItems: featuredInventory.map((i) => ({
        id: i.id,
        name: i.name,
        sku: i.sku,
        sellingPrice: Number(i.sellingPrice),
        imageUrl: i.images[0]?.url,
        netWeight: Number(i.netWeight),
      })),
      recentBills: recentSales.map((s) => ({
        id: s.id,
        invoiceNumber: s.invoiceNumber,
        customerName: s.customer
          ? `${s.customer.firstName} ${s.customer.lastName ?? ''}`.trim()
          : 'Walk-in',
        amount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
        dueAmount: Number(s.totalAmount) - Number(s.paidAmount),
        paymentStatus: s.paymentStatus,
        type: s.billType,
        createdAt: s.createdAt.toISOString(),
      })),
    };
  }

  private async getSalesChart(branchId: string | undefined, days: number) {
    const result: { date: string; amount: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);

      const agg = await this.prisma.sale.aggregate({
        where: {
          ...(branchId ? { branchId } : {}),
          saleDate: { gte: d, lt: next },
          status: BillStatus.COMPLETED,
        },
        _sum: { totalAmount: true },
      });
      result.push({
        date: d.toISOString().split('T')[0],
        amount: Number(agg._sum.totalAmount ?? 0),
      });
    }
    return result;
  }

  private async getLatestRates(branchId?: string) {
    return this.prisma.goldRate.findFirst({
      where: branchId ? { branchId } : {},
      orderBy: { date: 'desc' },
    });
  }
}
