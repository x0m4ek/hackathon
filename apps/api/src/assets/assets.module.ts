import { Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig, r2Config } from '../config';
import { AdminAssetsController } from './controllers/admin-assets.controller';
import { AssetsController } from './controllers/assets.controller';
import { DrizzleAssetsRepository } from './infrastructure/drizzle-assets.repository';
import { R2AssetStorage } from './infrastructure/r2-asset-storage';
import { ASSET_STORAGE } from './ports/asset-storage';
import { ASSETS_REPOSITORY } from './ports/assets.repository';
import { AssetsService } from './services/assets.service';

@Module({
  controllers: [AdminAssetsController, AssetsController],
  providers: [
    AssetsService,
    DrizzleAssetsRepository,
    { provide: ASSETS_REPOSITORY, useExisting: DrizzleAssetsRepository },
    {
      provide: ASSET_STORAGE,
      inject: [APP_CONFIG, DrizzleAssetsRepository],
      useFactory: (config: AppConfig, postgres: DrizzleAssetsRepository) => {
        const r2 = r2Config(config);
        return r2 ? new R2AssetStorage(r2) : postgres;
      },
    },
  ],
  exports: [AssetsService],
})
export class AssetsModule {}
