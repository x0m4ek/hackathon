import { UploadAssetInput, UploadAssetResult } from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class UploadAssetDto extends createZodDto(UploadAssetInput) {}
export class UploadAssetResultDto extends createZodDto(UploadAssetResult) {}
