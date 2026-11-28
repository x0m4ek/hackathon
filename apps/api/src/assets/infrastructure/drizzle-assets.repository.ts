import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DB, type Database } from '../../database';
import { assets } from '../../database/schema';
import type { AssetsRepository, StoredAsset } from '../ports/assets.repository';

@Injectable()
export class DrizzleAssetsRepository implements AssetsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(mime: string, data: Buffer): Promise<{ id: string }> {
    const [row] = await this.db
      .insert(assets)
      .values({ mime, data, size: data.length })
      .returning({ id: assets.id });
    return row!;
  }

  async find(id: string): Promise<StoredAsset | null> {
    const [row] = await this.db
      .select({ id: assets.id, mime: assets.mime, data: assets.data })
      .from(assets)
      .where(eq(assets.id, id));
    return row ?? null;
  }
}
