import { BadRequestException, Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RatesService } from './rates.service';

@ApiTags('Rates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rates')
export class RatesController {
  constructor(private service: RatesService) {}

  @Get('today')
  today(@CurrentUser() user: CurrentUserPayload) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.service.getToday(user.branchId);
  }

  @Put('today')
  upsert(@CurrentUser() user: CurrentUserPayload, @Body() body: Record<string, number>) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.service.upsertToday(user.branchId, body);
  }

  @Get('history')
  history(@CurrentUser() user: CurrentUserPayload) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.service.history(user.branchId);
  }
}
