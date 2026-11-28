import type { EventConfig } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { CategoriesService } from '../../categories';
import { REALTIME_PUBLISHER, type RealtimePublisher } from '../../realtime';
import {
  EVENT_IMPORT_REPOSITORY,
  type EventImportRepository,
  type ImportResult,
} from '../ports/event-import.repository';

/** Turns one JSON file into a full event — the "reuse for the next event" path. */
@Injectable()
export class EventImportService {
  constructor(
    @Inject(EVENT_IMPORT_REPOSITORY) private readonly repository: EventImportRepository,
    @Inject(REALTIME_PUBLISHER) private readonly realtime: RealtimePublisher,
    private readonly categories: CategoriesService,
  ) {}

  async import(config: EventConfig): Promise<ImportResult> {
    const { categorySlug, ...rest } = config;
    const categoryId = await this.categories.idForSlug(categorySlug);
    const result = await this.repository.importConfig({ ...rest, categoryId });
    this.realtime.toEvent(result.eventId, 'event.updated', { eventId: result.eventId });
    return result;
  }
}
