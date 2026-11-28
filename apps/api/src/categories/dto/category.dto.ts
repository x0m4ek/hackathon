import { CategorySchema, CreateCategoryInput, UpdateCategoryInput } from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class CategoryDto extends createZodDto(CategorySchema) {}
export class CreateCategoryDto extends createZodDto(CreateCategoryInput) {}
export class UpdateCategoryDto extends createZodDto(UpdateCategoryInput) {}
