export const ASSET_STORAGE = Symbol('ASSET_STORAGE');

/** Where uploaded images go: Postgres (default) or Cloudflare R2. */
export interface AssetStorage {
  /** Stores the bytes; `url` is what entities keep (`/assets/<id>` or an absolute public URL). */
  put(mime: string, data: Buffer): Promise<{ id: string; url: string }>;
}
