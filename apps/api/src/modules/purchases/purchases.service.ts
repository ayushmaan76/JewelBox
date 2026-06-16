import { Injectable } from '@nestjs/common';
import { MovementType, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class PurchasesService {
  constructor(private prisma: PrismaService) {}

  list(branchId: string | undefined, page = 1, pageSize = 20) {
    const where = branchId ? { branchId } : {};
    return Promise.all([
      this.prisma.purchase.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { supplier: true, items: true },
      }),
      this.prisma.purchase.count({ where }),
    ]).then(([items, total]) => ({ items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) }));
  }

  async create(branchId: string, userId: string, input: Record<string, unknown>) {
    const count = await this.prisma.purchase.count({ where: { branchId } });
    const purchaseNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
    const items = input.items as Array<Record<string, unknown>>;
    const subtotal = items.reduce((s, i) => s + Number(i.amount), 0);
    const gstAmount = items.reduce((s, i) => s + Number(i.gstAmount ?? 0), 0);

    const purchase = await this.prisma.purchase.create({
      data: {
        branchId,
        supplierId: input.supplierId as string,
        purchaseNumber,
        subtotal,
        gstAmount,
        totalAmount: subtotal + gstAmount,
        paymentStatus: PaymentStatus.PENDING,
        createdById: userId,
        items: {
          create: items.map((i) => ({
            description: i.description as string,
            metalType: i.metalType as never,
            purity: i.purity as never,
            grossWeight: Number(i.grossWeight),
            netWeight: Number(i.netWeight),
            rate: Number(i.rate),
            makingCharge: Number(i.makingCharge ?? 0),
            gstRate: Number(i.gstRate ?? 3),
            gstAmount: Number(i.gstAmount ?? 0),
            quantity: Number(i.quantity ?? 1),
            amount: Number(i.amount),
            inventoryId: i.inventoryId as string | undefined,
          })),
        },
      },
      include: { items: true, supplier: true },
    });

    for (const item of items) {
      if (!item.inventoryId) continue;
      await this.prisma.inventory.update({
        where: { id: item.inventoryId as string },
        data: { quantity: { increment: Number(item.quantity ?? 1) } },
      });
      await this.prisma.stockMovement.create({
        data: {
          inventoryId: item.inventoryId as string,
          type: MovementType.PURCHASE,
          quantity: Number(item.quantity ?? 1),
          reference: purchaseNumber,
        },
      });
    }

    await this.prisma.supplierLedger.create({
      data: {
        supplierId: input.supplierId as string,
        type: 'CREDIT',
        amount: subtotal + gstAmount,
        balance: subtotal + gstAmount,
        reference: purchaseNumber,
        description: `Purchase ${purchaseNumber}`,
        purchaseId: purchase.id,
      },
    });

    return purchase;
  }
}
