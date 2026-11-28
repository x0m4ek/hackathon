import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_CONFIG, type AppConfig } from '../config';
import { AdminAuthController } from './controllers/admin-auth.controller';
import { AdminsController } from './controllers/admins.controller';
import { MeController } from './controllers/me.controller';
import { AdminGuard } from './guards/admin.guard';
import { DrizzleAdminsRepository } from './infrastructure/drizzle-admins.repository';
import { ADMINS_REPOSITORY } from './ports/admins.repository';
import { AdminAuthService } from './services/admin-auth.service';
import { AdminBootstrapService } from './services/admin-bootstrap.service';
import { AdminsService } from './services/admins.service';

/** Global so any module can protect admin routes with `@UseGuards(AdminGuard)`. */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({ secret: config.JWT_SECRET }),
    }),
  ],
  controllers: [AdminAuthController, MeController, AdminsController],
  providers: [
    AdminAuthService,
    AdminsService,
    AdminBootstrapService,
    AdminGuard,
    { provide: ADMINS_REPOSITORY, useClass: DrizzleAdminsRepository },
  ],
  exports: [AdminAuthService, AdminGuard],
})
export class AdminsModule {}
