export const ASSETS_REPOSITORY = Symbol('ASSETS_REPOSITORY');

export interface StoredAsset {
  id: string;
  mime: string;
  data: Buffer;
}

/** Reads images kept in Postgres (served at `/assets/:id`), whichever storage takes new uploads. */
export interface AssetsRepository {
  find(id: string): Promise<StoredAsset | null>;
}
