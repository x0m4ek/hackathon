import { Module } from '@nestjs/common';
import { AdminDashboardController } from './controllers/admin-dashboard.controller';
import { DrizzleDashboardReader } from './infrastructure/drizzle-dashboard.reader';
import { DASHBOARD_READER } from './ports/dashboard.reader';
import { DashboardService } from './services/dashboard.service';

@Module({
  controllers: [AdminDashboardController],
  providers: [DashboardService, { provide: DASHBOARD_READER, useClass: DrizzleDashboardReader }],
})
export class DashboardModule {}
