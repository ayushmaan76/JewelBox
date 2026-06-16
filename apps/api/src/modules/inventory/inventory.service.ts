import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateInventoryDto } from './dto/inventory.dto';
import { InventoryRepository } from './inventory.repository';

@Injectable()
export class InventoryService {
  constructor(private repo: InventoryRepository) {}

  async list(
    branchId: string | undefined,
    page = 1,
    pageSize = 20,
    search?: string,
    inStockOnly?: boolean,
  ) {
    const [items, total] = await this.repo.findMany(branchId, page, pageSize, search, inStockOnly);
    return {
      items: items.map(this.serialize),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getById(id: string) {
    const item = await this.repo.findById(id);
    if (!item) throw new NotFoundException('Inventory item not found');
    return this.serialize(item);
  }

  async scanBarcode(barcode: string, branchId?: string) {
    const item = await this.repo.findByBarcode(barcode, branchId);
    if (!item) throw new NotFoundException('Item not found for barcode');
    return this.serialize(item);
  }

  create(branchId: string, dto: CreateInventoryDto) {
    return this.repo.create(branchId, dto).then(this.serialize);
  }

  async update(id: string, dto: Partial<CreateInventoryDto>) {
    await this.getById(id);
    return this.repo.update(id, dto).then(this.serialize);
  }

  async remove(id: string) {
    await this.getById(id);
    return this.repo.softDelete(id);
  }

  private serialize(item: Record<string, unknown>) {
    const images = item.images as Array<{ url: string }> | undefined;
    return {
      ...item,
      grossWeight: Number(item.grossWeight),
      netWeight: Number(item.netWeight),
      stoneWeight: Number(item.stoneWeight),
      makingCharge: Number(item.makingCharge),
      stoneCharge: Number(item.stoneCharge),
      costPrice: Number(item.costPrice),
      sellingPrice: Number(item.sellingPrice),
      imageUrl: images?.[0]?.url ?? null,
    };
  }
}
