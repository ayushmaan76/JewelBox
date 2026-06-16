import { Injectable } from '@nestjs/common';
import { Prisma, StockStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { CreateInventoryDto } from './dto/inventory.dto';

@Injectable()
export class InventoryRepository {
  constructor(private prisma: PrismaService) {}

  findMany(
    branchId: string | undefined,
    page: number,
    pageSize: number,
    search?: string,
    inStockOnly?: boolean,
  ) {
    const where: Prisma.InventoryWhereInput = {
      isActive: true,
      ...(branchId ? { branchId } : {}),
      ...(inStockOnly ? { quantity: { gt: 0 }, stockStatus: { not: StockStatus.SOLD } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
              { barcode: { contains: search, mode: 'insensitive' } },
              { huid: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return Promise.all([
      this.prisma.inventory.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { category: true, images: { where: { isPrimary: true }, take: 1 } },
      }),
      this.prisma.inventory.count({ where }),
    ]);
  }

  findById(id: string) {
    return this.prisma.inventory.findUnique({
      where: { id },
      include: { category: true, images: true, movements: { take: 10, orderBy: { createdAt: 'desc' } } },
    });
  }

  findByBarcode(barcode: string, branchId?: string) {
    return this.prisma.inventory.findFirst({
      where: { barcode, isActive: true, ...(branchId ? { branchId } : {}) },
      include: { category: true, images: { where: { isPrimary: true }, take: 1 } },
    });
  }

  create(branchId: string, dto: CreateInventoryDto) {
    const qty = dto.quantity ?? 1;
    const huid = dto.huid?.trim() || null;
    const barcode = dto.barcode?.trim() || null;

    return this.prisma.inventory.create({
      data: {
        branchId,
        sku: dto.sku.trim(),
        name: dto.name.trim(),
        description: dto.description?.trim() || undefined,
        categoryId: dto.categoryId,
        metalType: dto.metalType,
        purity: dto.purity,
        grossWeight: dto.grossWeight,
        netWeight: dto.netWeight,
        stoneWeight: dto.stoneWeight ?? 0,
        makingCharge: dto.makingCharge ?? 0,
        stoneCharge: dto.stoneCharge ?? 0,
        costPrice: dto.costPrice ?? 0,
        sellingPrice: dto.sellingPrice ?? 0,
        barcode,
        qrCode: barcode ? `QR-${barcode}` : undefined,
        huid,
        quantity: qty,
        stockStatus: qty <= 2 ? StockStatus.LOW_STOCK : StockStatus.IN_STOCK,
        hsnCode: dto.hsnCode ?? '7113',
        ...(dto.imageUrl?.trim()
          ? {
              images: {
                create: { url: dto.imageUrl.trim(), isPrimary: true, sortOrder: 0 },
              },
            }
          : {}),
      },
      include: { category: true, images: { where: { isPrimary: true }, take: 1 } },
    });
  }

  update(id: string, dto: Partial<CreateInventoryDto>) {
    const { imageUrl, huid, barcode, sku, name, description, ...rest } = dto;
    const qty = rest.quantity;
    return this.prisma.inventory.update({
      where: { id },
      data: {
        ...rest,
        ...(sku !== undefined ? { sku: sku.trim() } : {}),
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(barcode !== undefined ? { barcode: barcode?.trim() || null, qrCode: barcode?.trim() ? `QR-${barcode.trim()}` : null } : {}),
        ...(huid !== undefined ? { huid: huid?.trim() || null } : {}),
        stockStatus:
          qty !== undefined
            ? qty <= 0
              ? StockStatus.OUT_OF_STOCK
              : qty <= 2
                ? StockStatus.LOW_STOCK
                : StockStatus.IN_STOCK
            : undefined,
        ...(imageUrl?.trim()
          ? {
              images: {
                deleteMany: { isPrimary: true },
                create: { url: imageUrl.trim(), isPrimary: true, sortOrder: 0 },
              },
            }
          : {}),
      },
      include: { category: true, images: { where: { isPrimary: true }, take: 1 } },
    });
  }

  softDelete(id: string) {
    return this.prisma.inventory.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
