import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  type UploadAssetInput,
  type UploadAssetResult,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import {
  AssetNotFoundError,
  ImageTooLargeError,
  UnsupportedImageError,
} from '../errors/asset.errors';
import {
  ASSETS_REPOSITORY,
  type AssetsRepository,
  type StoredAsset,
} from '../ports/assets.repository';

@Injectable()
export class AssetsService {
  constructor(@Inject(ASSETS_REPOSITORY) private readonly assets: AssetsRepository) {}

  async upload({ mime, data }: UploadAssetInput): Promise<UploadAssetResult> {
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(mime))
      throw new UnsupportedImageError();
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length === 0) throw new UnsupportedImageError();
    if (bytes.length > MAX_IMAGE_BYTES) throw new ImageTooLargeError();
    const { id } = await this.assets.create(mime, bytes);
    return { id, url: `/assets/${id}` };
  }

  async get(id: string): Promise<StoredAsset> {
    const asset = await this.assets.find(id);
    if (!asset) throw new AssetNotFoundError();
    return asset;
  }
}
