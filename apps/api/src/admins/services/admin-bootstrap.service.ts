import { Inject, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../../config';
import { hashPassword } from '../domain/password';
import { ADMINS_REPOSITORY, type AdminsRepository } from '../ports/admins.repository';

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD when there are none yet. */
@Injectable()
export class AdminBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    @Inject(ADMINS_REPOSITORY) private readonly admins: AdminsRepository,
    @Inject(APP_CONFIG) private readonly config: Pick<AppConfig, 'ADMIN_EMAIL' | 'ADMIN_PASSWORD'>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if ((await this.admins.count()) > 0) return;
    const email = this.config.ADMIN_EMAIL.trim().toLowerCase();
    await this.admins.create({
      email,
      name: 'Organizer',
      passwordHash: await hashPassword(this.config.ADMIN_PASSWORD),
    });
    this.logger.log(`Created the first admin account: ${email}`);
  }
}
