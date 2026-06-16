import { BadRequestException, Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SalesService } from './sales.service';

@ApiTags('Sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sales')
export class SalesController {
  constructor(private salesService: SalesService) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload, @Query() query: PaginationDto) {
    return this.salesService.list(user.branchId, query.page, query.pageSize);
  }

  @Post('reverse-rate')
  @ApiOperation({ summary: 'Reverse calculate metal rate from target price' })
  reverseRate(@Body() body: Record<string, unknown>) {
    return this.salesService.reverseRate(body as never);
  }

  @Post(':id/collect-payment')
  @ApiOperation({ summary: 'Collect pending balance on a bill' })
  collectPayment(
    @Param('id') id: string,
    @Body() body: { amount: number; method?: string; reference?: string },
  ) {
    return this.salesService.collectPayment(
      id,
      body.amount,
      body.method ?? 'CASH',
      body.reference,
    );
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.salesService.getById(id);
  }

  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() body: Record<string, unknown>) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.salesService.create(user.branchId, user.sub, body as never);
  }
}
