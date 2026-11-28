import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AssetsModule } from '../assets';
import { APP_CONFIG, type AppConfig } from '../config';
import { AdminCheckInController } from './controllers/admin-check-in.controller';
import { AdminUsersController } from './controllers/admin-users.controller';
import { EventParticipationController } from './controllers/event-participation.controller';
import { MeController } from './controllers/me.controller';
import { PublicUsersController } from './controllers/public-users.controller';
import { UserAuthController } from './controllers/user-auth.controller';
import { UserGuard } from './guards/user.guard';
import { DrizzleUsersRepository } from './infrastructure/drizzle-users.repository';
import { USERS_REPOSITORY } from './ports/users.repository';
import { UserAuthService } from './services/user-auth.service';
import { UsersService } from './services/users.service';

/** Public site accounts. Same JWT_SECRET as admins; tokens carry `typ: 'user'`. */
@Module({
  imports: [
    AssetsModule,
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({ secret: config.JWT_SECRET }),
    }),
  ],
  controllers: [
    UserAuthController,
    MeController,
    EventParticipationController,
    PublicUsersController,
    AdminCheckInController,
    AdminUsersController,
  ],
  providers: [
    UserAuthService,
    UsersService,
    UserGuard,
    { provide: USERS_REPOSITORY, useClass: DrizzleUsersRepository },
  ],
  exports: [UserAuthService, UserGuard],
})
export class UsersModule {}
