import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_MODEL_BYTES,
  MODEL_MIME,
  MAX_PDF_BYTES,
  PDF_MIME,
  type UploadAssetInput,
  type UploadAssetResult,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import {
  AssetNotFoundError,
  ImageTooLargeError,
  ModelTooLargeError,
  PdfTooLargeError,
  UnsupportedImageError,
  UnsupportedModelError,
  UnsupportedPdfError,
} from '../errors/asset.errors';
import { ASSET_STORAGE, type AssetStorage } from '../ports/asset-storage';
import {
  ASSETS_REPOSITORY,
  type AssetsRepository,
  type StoredAsset,
} from '../ports/assets.repository';

@Injectable()
export class AssetsService {
  constructor(
    @Inject(ASSETS_REPOSITORY) private readonly assets: AssetsRepository,
    @Inject(ASSET_STORAGE) private readonly storage: AssetStorage,
  ) {}

  async upload({ mime, data }: UploadAssetInput): Promise<UploadAssetResult> {
    if (mime === MODEL_MIME) return this.uploadModel(Buffer.from(data, 'base64'));
    if (mime === PDF_MIME) return this.uploadPdf(Buffer.from(data, 'base64'));
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(mime))
      throw new UnsupportedImageError();
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length === 0) throw new UnsupportedImageError();
    if (bytes.length > MAX_IMAGE_BYTES) throw new ImageTooLargeError();
    return this.storage.put(mime, bytes);
  }

  private uploadModel(bytes: Buffer): Promise<UploadAssetResult> {
    if (bytes.subarray(0, 4).toString('latin1') !== 'glTF') throw new UnsupportedModelError();
    if (bytes.length > MAX_MODEL_BYTES) throw new ModelTooLargeError();
    return this.storage.put(MODEL_MIME, bytes);
  }

  private uploadPdf(bytes: Buffer): Promise<UploadAssetResult> {
    if (bytes.subarray(0, 5).toString('latin1') !== '%PDF-') throw new UnsupportedPdfError();
    if (bytes.length > MAX_PDF_BYTES) throw new PdfTooLargeError();
    return this.storage.put(PDF_MIME, bytes);
  }

  async get(id: string): Promise<StoredAsset> {
    const asset = await this.assets.find(id);
    if (!asset) throw new AssetNotFoundError();
    return asset;
  }
}
