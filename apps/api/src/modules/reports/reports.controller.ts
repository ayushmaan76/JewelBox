import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private service: ReportsService) {}

  @Get('daily-sales')
  dailySales(@CurrentUser() user: CurrentUserPayload, @Query('date') date?: string) {
    return this.service.dailySales(user.branchId, date ? new Date(date) : new Date());
  }

  @Get('monthly')
  monthly(
    @CurrentUser() user: CurrentUserPayload,
    @Query('year') year: string,
    @Query('month') month: string,
  ) {
    return this.service.monthlySummary(user.branchId, Number(year), Number(month));
  }

  @Get('inventory')
  inventory(@CurrentUser() user: CurrentUserPayload) {
    return this.service.inventoryReport(user.branchId);
  }
}
