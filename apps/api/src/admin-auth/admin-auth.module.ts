import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_CONFIG, type AppConfig } from '../config';
import { AdminAuthController } from './controllers/admin-auth.controller';
import { AdminGuard } from './guards/admin.guard';
import { AdminAuthService } from './services/admin-auth.service';

/** Global so any module can put `@UseGuards(AdminGuard)` on its admin controllers. */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({ secret: config.JWT_SECRET }),
    }),
  ],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminGuard],
  exports: [AdminAuthService, AdminGuard],
})
export class AdminAuthModule {}
