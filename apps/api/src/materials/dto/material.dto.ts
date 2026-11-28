import {
  AddPhotosInput,
  CreateMaterialInput,
  EventPhotoSchema,
  MaterialSchema,
  UpdateMaterialInput,
  UpdatePhotoInput,
} from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class MaterialDto extends createZodDto(MaterialSchema) {}
export class CreateMaterialDto extends createZodDto(CreateMaterialInput) {}
export class UpdateMaterialDto extends createZodDto(UpdateMaterialInput) {}
export class EventPhotoDto extends createZodDto(EventPhotoSchema) {}
export class AddPhotosDto extends createZodDto(AddPhotosInput) {}
export class UpdatePhotoDto extends createZodDto(UpdatePhotoInput) {}
