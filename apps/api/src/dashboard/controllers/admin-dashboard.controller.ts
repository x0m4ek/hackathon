import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../admins';
import { DashboardDto, DashboardQueryDto } from '../dto/dashboard.dto';
import { DashboardService } from '../services/dashboard.service';

@ApiTags('admin · dashboard')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  /** Cross-event stats for a date preset or a custom range, counted in the admin's time zone. */
  @Get()
  @ApiOkResponse({ type: DashboardDto })
  get(@Query() query: DashboardQueryDto): Promise<DashboardDto> {
    return this.dashboard.get(query);
  }
}
