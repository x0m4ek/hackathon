import { NotFoundError } from '../../errors';

export class AnnouncementNotFoundError extends NotFoundError {
  constructor() {
    super('ANNOUNCEMENT_NOT_FOUND', 'Announcement not found');
  }
}
