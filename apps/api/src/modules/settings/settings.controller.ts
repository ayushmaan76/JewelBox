import { BadRequestException, Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SettingsService } from './settings.service';

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(private service: SettingsService) {}

  @Get('company')
  company(@CurrentUser() user: CurrentUserPayload) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.service.getCompany(user.branchId);
  }

  @Put('company')
  @Roles('SUPER_ADMIN', 'ADMIN')
  updateCompany(@CurrentUser() user: CurrentUserPayload, @Body() body: Record<string, unknown>) {
    if (!user.branchId) throw new BadRequestException('Branch required');
    return this.service.updateCompany(user.branchId, body);
  }

  @Get('users')
  @Roles('SUPER_ADMIN', 'ADMIN')
  users() {
    return this.service.listUsers();
  }
}
