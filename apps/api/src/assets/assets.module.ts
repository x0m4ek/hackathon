import { Module } from '@nestjs/common';
import { AdminAssetsController } from './controllers/admin-assets.controller';
import { AssetsController } from './controllers/assets.controller';
import { DrizzleAssetsRepository } from './infrastructure/drizzle-assets.repository';
import { ASSETS_REPOSITORY } from './ports/assets.repository';
import { AssetsService } from './services/assets.service';

@Module({
  controllers: [AdminAssetsController, AssetsController],
  providers: [AssetsService, { provide: ASSETS_REPOSITORY, useClass: DrizzleAssetsRepository }],
})
export class AssetsModule {}
