import { Module } from '@nestjs/common';
import { AdminCategoriesController } from './controllers/admin-categories.controller';
import { PublicCategoriesController } from './controllers/public-categories.controller';
import { DrizzleCategoriesRepository } from './infrastructure/drizzle-categories.repository';
import { CATEGORIES_REPOSITORY } from './ports/categories.repository';
import { CategoriesService } from './services/categories.service';

@Module({
  controllers: [PublicCategoriesController, AdminCategoriesController],
  providers: [
    CategoriesService,
    { provide: CATEGORIES_REPOSITORY, useClass: DrizzleCategoriesRepository },
  ],
  exports: [CategoriesService],
})
export class CategoriesModule {}
