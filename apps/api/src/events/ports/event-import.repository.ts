import type { EventConfig } from '@eventloop/shared';

export const EVENT_IMPORT_REPOSITORY = Symbol('EVENT_IMPORT_REPOSITORY');

export interface ImportResult {
  eventId: string;
  created: number;
  updated: number;
  deleted: number;
}

/** A config file with its category slug already resolved to an id. */
export type ResolvedEventConfig = Omit<EventConfig, 'categorySlug'> & { categoryId: string | null };

export interface EventImportRepository {
  /** Upserts the event and its rooms, speakers and sessions by key in one transaction; removes what the file no longer lists. */
  importConfig(config: ResolvedEventConfig): Promise<ImportResult>;
}
