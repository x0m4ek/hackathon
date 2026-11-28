export const ASSETS_REPOSITORY = Symbol('ASSETS_REPOSITORY');

export interface StoredAsset {
  id: string;
  mime: string;
  data: Buffer;
}

export interface AssetsRepository {
  create(mime: string, data: Buffer): Promise<{ id: string }>;
  find(id: string): Promise<StoredAsset | null>;
}
