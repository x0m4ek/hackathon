import { Module } from '@nestjs/common';
import { AdminMaterialsController } from './controllers/admin-materials.controller';
import { PublicMaterialsController } from './controllers/public-materials.controller';
import { DrizzleMaterialsRepository } from './infrastructure/drizzle-materials.repository';
import { MATERIALS_REPOSITORY } from './ports/materials.repository';
import { MaterialsService } from './services/materials.service';

@Module({
  controllers: [PublicMaterialsController, AdminMaterialsController],
  providers: [
    MaterialsService,
    { provide: MATERIALS_REPOSITORY, useClass: DrizzleMaterialsRepository },
  ],
})
export class MaterialsModule {}
