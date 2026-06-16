import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateInventoryDto } from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'List inventory items' })
  list(@CurrentUser() user: CurrentUserPayload, @Query() query: PaginationDto) {
    const inStockOnly = query.inStock === 'true';
    return this.inventoryService.list(user.branchId, query.page, query.pageSize, query.search, inStockOnly);
  }

  @Get('scan/:barcode')
  @ApiOperation({ summary: 'Lookup item by barcode' })
  scan(@CurrentUser() user: CurrentUserPayload, @Param('barcode') barcode: string) {
    return this.inventoryService.scanBarcode(barcode, user.branchId);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.inventoryService.getById(id);
  }

  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreateInventoryDto) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.inventoryService.create(user.branchId, dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateInventoryDto>) {
    return this.inventoryService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.inventoryService.remove(id);
  }
}
