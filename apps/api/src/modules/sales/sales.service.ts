import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BillStatus, BillType, MovementType, PaymentStatus } from '@prisma/client';
import { calculateLineItem, reverseCalculateRate } from '../../domain/billing/billing.calculator';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

interface SaleItemInput {
  inventoryId?: string;
  description: string;
  metalType?: string;
  purity?: string;
  grossWeight: number;
  netWeight: number;
  rate: number;
  makingCharge?: number;
  stoneCharge?: number;
  discount?: number;
  gstRate?: number;
  quantity?: number;
  costPrice?: number;
}

interface CreateSaleInput {
  customerId?: string;
  billType?: BillType;
  items: SaleItemInput[];
  discount?: number;
  payments?: { method: string; amount: number; reference?: string }[];
  notes?: string;
}

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async list(branchId: string | undefined, page = 1, pageSize = 20) {
    const where = branchId ? { branchId } : {};
    const [items, total] = await Promise.all([
      this.prisma.sale.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { customer: true, items: true },
      }),
      this.prisma.sale.count({ where }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async create(branchId: string, userId: string, input: CreateSaleInput) {
    if (!input.items?.length) throw new BadRequestException('At least one item required');

    // Validate stock availability before creating invoice
    if (input.billType !== BillType.ESTIMATE && input.billType !== BillType.HOLD) {
      for (const item of input.items) {
        if (!item.inventoryId) continue;
        const inv = await this.prisma.inventory.findUnique({ where: { id: item.inventoryId } });
        if (!inv) throw new BadRequestException(`Inventory item not found: ${item.description}`);
        const qtyNeeded = item.quantity ?? 1;
        if (inv.quantity < qtyNeeded) {
          throw new BadRequestException(
            `Insufficient stock for "${inv.name}" — available: ${inv.quantity}, requested: ${qtyNeeded}`,
          );
        }
      }
    }

    const invoiceNumber = await this.generateInvoiceNumber(branchId);
    let subtotal = 0;
    let gstTotal = 0;
    let profitTotal = 0;

    const lineResults = input.items.map((item) => {
      const calc = calculateLineItem({
        netWeight: item.netWeight,
        rate: item.rate,
        makingCharge: item.makingCharge ?? 0,
        stoneCharge: item.stoneCharge ?? 0,
        discount: item.discount ?? 0,
        gstRate: item.gstRate ?? 3,
        quantity: item.quantity ?? 1,
        costPrice: item.costPrice ?? 0,
      });
      subtotal += calc.subtotal;
      gstTotal += calc.gstAmount;
      profitTotal += calc.profit;
      return { item, calc };
    });

    const billDiscount = input.discount ?? 0;
    const totalAmount = subtotal + gstTotal - billDiscount;
    const paidAmount = (input.payments ?? []).reduce((s, p) => s + p.amount, 0);

    const status =
      input.billType === BillType.HOLD
        ? BillStatus.HOLD
        : input.billType === BillType.ESTIMATE
          ? BillStatus.DRAFT
          : BillStatus.COMPLETED;

    const created = await this.prisma.sale.create({
      data: {
        branchId,
        customerId: input.customerId,
        invoiceNumber,
        billType: input.billType ?? BillType.INVOICE,
        status,
        subtotal,
        discount: billDiscount,
        gstAmount: gstTotal,
        totalAmount,
        paidAmount,
        profit: profitTotal,
        paymentStatus:
          paidAmount >= totalAmount
            ? PaymentStatus.PAID
            : paidAmount > 0
              ? PaymentStatus.PARTIAL
              : PaymentStatus.PENDING,
        notes: input.notes,
        createdById: userId,
        items: {
          create: lineResults.map(({ item, calc }) => ({
            inventoryId: item.inventoryId,
            description: item.description,
            metalType: item.metalType as never,
            purity: item.purity as never,
            grossWeight: item.grossWeight,
            netWeight: item.netWeight,
            rate: item.rate,
            makingCharge: item.makingCharge ?? 0,
            stoneCharge: item.stoneCharge ?? 0,
            discount: item.discount ?? 0,
            gstRate: item.gstRate ?? 3,
            gstAmount: calc.gstAmount,
            quantity: item.quantity ?? 1,
            costPrice: item.costPrice ?? 0,
            amount: calc.total,
            profit: calc.profit,
          })),
        },
      },
      include: { items: true, customer: true },
    });

    if (created.status === BillStatus.COMPLETED) {
      for (const { item } of lineResults) {
        if (!item.inventoryId) continue;
        const inv = await this.prisma.inventory.findUnique({ where: { id: item.inventoryId } });
        if (!inv) continue;
        const newQty = inv.quantity - (item.quantity ?? 1);
        await this.prisma.inventory.update({
          where: { id: item.inventoryId },
          data: {
            quantity: newQty,
            stockStatus: newQty <= 0 ? 'OUT_OF_STOCK' : newQty <= 2 ? 'LOW_STOCK' : 'IN_STOCK',
          },
        });
        await this.prisma.stockMovement.create({
          data: {
            inventoryId: item.inventoryId,
            type: MovementType.SALE,
            quantity: item.quantity ?? 1,
            reference: invoiceNumber,
          },
        });
      }
    }

    for (const payment of input.payments ?? []) {
      await this.prisma.payment.create({
        data: {
          saleId: created.id,
          method: payment.method as never,
          amount: payment.amount,
          reference: payment.reference,
        },
      });
    }

    if (input.customerId && paidAmount < totalAmount) {
      await this.prisma.customerLedger.create({
        data: {
          customerId: input.customerId,
          type: 'DEBIT',
          amount: totalAmount - paidAmount,
          balance: totalAmount - paidAmount,
          reference: invoiceNumber,
          description: `Credit sale ${invoiceNumber}`,
          saleId: created.id,
        },
      });
    }

    return created;
  }

  reverseRate(input: {
    targetTotal: number;
    netWeight: number;
    makingCharge: number;
    stoneCharge: number;
    discount: number;
    gstRate: number;
    quantity: number;
  }) {
    return {
      rate: reverseCalculateRate(
        input.targetTotal,
        input.netWeight,
        input.makingCharge,
        input.stoneCharge,
        input.discount,
        input.gstRate,
        input.quantity,
      ),
    };
  }

  async getById(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: { include: { inventory: { include: { images: { where: { isPrimary: true }, take: 1 } } } } },
        customer: true,
        payments: true,
      },
    });
    if (!sale) throw new NotFoundException('Sale not found');
    return this.serializeSale(sale);
  }

  async collectPayment(
    saleId: string,
    amount: number,
    method: string,
    reference?: string,
  ) {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: { customer: true },
    });
    if (!sale) throw new NotFoundException('Sale not found');

    const due = Number(sale.totalAmount) - Number(sale.paidAmount);
    if (due <= 0) throw new BadRequestException('This bill is already fully paid');
    if (amount <= 0) throw new BadRequestException('Amount must be greater than zero');
    if (amount > due) throw new BadRequestException(`Amount exceeds balance due of ₹${due.toFixed(2)}`);

    const newPaid = Number(sale.paidAmount) + amount;
    const newDue = Number(sale.totalAmount) - newPaid;
    const paymentStatus =
      newDue <= 0 ? PaymentStatus.PAID : newPaid > 0 ? PaymentStatus.PARTIAL : PaymentStatus.PENDING;

    await this.prisma.payment.create({
      data: {
        saleId,
        method: method as never,
        amount,
        reference: reference ?? 'Balance collection',
      },
    });

    await this.prisma.sale.update({
      where: { id: saleId },
      data: { paidAmount: newPaid, paymentStatus },
    });

    if (sale.customerId) {
      await this.prisma.customerLedger.create({
        data: {
          customerId: sale.customerId,
          type: 'CREDIT',
          amount,
          balance: newDue,
          reference: sale.invoiceNumber,
          description: `Payment received for ${sale.invoiceNumber}`,
          saleId,
        },
      });

      await this.prisma.customer.update({
        where: { id: sale.customerId },
        data: { creditBalance: Math.max(0, newDue) },
      });
    }

    return this.getById(saleId);
  }

  private serializeSale(sale: Record<string, unknown>) {
    const items = sale.items as Array<Record<string, unknown>> | undefined;
    return {
      ...sale,
      subtotal: Number(sale.subtotal),
      discount: Number(sale.discount),
      gstAmount: Number(sale.gstAmount),
      totalAmount: Number(sale.totalAmount),
      paidAmount: Number(sale.paidAmount),
      profit: Number(sale.profit),
      dueAmount: Number(sale.totalAmount) - Number(sale.paidAmount),
      items: items?.map((item) => ({
        ...item,
        grossWeight: Number(item.grossWeight),
        netWeight: Number(item.netWeight),
        rate: Number(item.rate),
        makingCharge: Number(item.makingCharge),
        stoneCharge: Number(item.stoneCharge),
        discount: Number(item.discount),
        gstRate: Number(item.gstRate),
        gstAmount: Number(item.gstAmount),
        costPrice: Number(item.costPrice),
        amount: Number(item.amount),
        profit: Number(item.profit),
        imageUrl: (item.inventory as { images?: { url: string }[] })?.images?.[0]?.url,
      })),
      payments: (sale.payments as Array<Record<string, unknown>>)?.map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
    };
  }

  private async generateInvoiceNumber(branchId: string) {
    const count = await this.prisma.sale.count({ where: { branchId } });
    const year = new Date().getFullYear();
    return `INV-${year}-${String(count + 1).padStart(5, '0')}`;
  }
}
