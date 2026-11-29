import {
  type AdminUser,
  type AdminUserDetail,
  CHECK_IN_EARLY_HOURS,
  type EventCheckInAdmin,
  type EventParticipants,
  type MyEventState,
  type PublicProfile,
  type UpdateProfileInput,
  type User,
  type UserEvent,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { hashToken } from '../../attendees/domain/token';
import { CLOCK, type Clock } from '../../common/clock';
import { UnauthorizedError } from '../../errors';
import { EventNotFoundError } from '../../events';
import { CheckInClosedError, CheckInInvalidError, UserNotFoundError } from '../errors/user.errors';
import {
  type ParticipationEvent,
  USERS_REPOSITORY,
  type UsersRepository,
} from '../ports/users.repository';
import { toAdminUser, toPublicUser, toUser } from './user-mapper';

const PARTICIPANTS_LIMIT = 24;
const HOUR_MS = 60 * 60 * 1000;

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async me(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw new UserNotFoundError();
    return toUser(user);
  }

  /** `input` is already parsed by UpdateProfileInput: photoUrl '' arrives as null. */
  async updateProfile(userId: string, input: UpdateProfileInput): Promise<User> {
    const user = await this.users.update(userId, {
      firstName: input.firstName,
      lastName: input.lastName,
      country: input.country,
      photoUrl: input.photoUrl,
      locale: input.locale,
      remindersEnabled: input.remindersEnabled,
      marketingOptIn: input.marketingOptIn,
    });
    if (!user) throw new UserNotFoundError();
    return toUser(user);
  }

  favorites(userId: string): Promise<UserEvent[]> {
    return this.users.favoriteEvents(userId);
  }

  events(userId: string): Promise<UserEvent[]> {
    return this.users.attendedEvents(userId);
  }

  async addFavorite(userId: string, eventId: string): Promise<void> {
    if (!(await this.users.addFavorite(userId, eventId))) throw new EventNotFoundError();
  }

  removeFavorite(userId: string, eventId: string): Promise<void> {
    return this.users.removeFavorite(userId, eventId);
  }

  async eventState(userId: string, slug: string): Promise<MyEventState> {
    return this.state(userId, (await this.event(slug)).id);
  }

  async rsvp(userId: string, slug: string): Promise<MyEventState> {
    const { id } = await this.event(slug);
    await this.users.markGoing(userId, id);
    return this.state(userId, id);
  }

  async cancelRsvp(userId: string, slug: string): Promise<MyEventState> {
    const { id } = await this.event(slug);
    await this.users.unmarkGoing(userId, id);
    return this.state(userId, id);
  }

  /**
   * Valid from CHECK_IN_EARLY_HOURS before the start until the end. With `attendeeToken` the
   * device's earlier anonymous scan moves onto the account, so the person is counted once.
   */
  async checkIn(
    userId: string,
    slug: string,
    code: string,
    attendeeToken?: string,
  ): Promise<MyEventState> {
    const event = await this.openCheckIn(slug, code);
    await this.users.markAttended(userId, event.id);
    const device = attendeeToken
      ? await this.users.findDevice(event.id, hashToken(attendeeToken))
      : null;
    if (device) await this.users.linkDevice(device.id, userId);
    return this.state(userId, event.id);
  }

  /** QR scan without an account: counts this device once, whatever it does next. */
  async checkInDevice(slug: string, code: string, attendeeToken: string): Promise<boolean> {
    const event = await this.openCheckIn(slug, code);
    const device = await this.users.findDevice(event.id, hashToken(attendeeToken));
    if (!device) throw new UnauthorizedError('Unknown attendee for this event');
    return this.users.checkInDevice(device.id);
  }

  private async openCheckIn(slug: string, code: string): Promise<ParticipationEvent> {
    const event = await this.event(slug);
    if (code.trim() !== event.checkinCode) throw new CheckInInvalidError();
    const now = this.clock.now().getTime();
    const opensAt = event.startsAt.getTime() - CHECK_IN_EARLY_HOURS * HOUR_MS;
    if (now < opensAt || now > event.endsAt.getTime()) throw new CheckInClosedError();
    return event;
  }

  async participants(slug: string): Promise<EventParticipants> {
    const { id } = await this.event(slug);
    const [counts, people] = await Promise.all([
      this.users.attendanceCounts(id),
      this.users.participants(id, PARTICIPANTS_LIMIT),
    ]);
    return { ...counts, people };
  }

  async publicProfile(userId: string): Promise<PublicProfile> {
    const user = await this.users.findById(userId);
    if (!user) throw new UserNotFoundError();
    return {
      user: toPublicUser(user),
      memberSince: user.createdAt.toISOString(),
      events: await this.users.attendedEvents(userId),
    };
  }

  async adminCheckIn(eventId: string): Promise<EventCheckInAdmin> {
    const event = await this.users.findEventById(eventId);
    if (!event) throw new EventNotFoundError();
    return { code: event.checkinCode, ...(await this.users.attendanceCounts(eventId)) };
  }

  async adminList(): Promise<AdminUser[]> {
    const rows = await this.users.listWithActivity();
    return rows.map(({ going, attended, favorites, ...user }) =>
      toAdminUser(user, { going, attended, favorites }),
    );
  }

  async adminDetail(userId: string): Promise<AdminUserDetail> {
    const user = await this.users.findById(userId);
    if (!user) throw new UserNotFoundError();
    const [activity, events, favorites] = await Promise.all([
      this.users.activity(userId),
      this.users.allAttendance(userId),
      this.users.allFavorites(userId),
    ]);
    return { user: toAdminUser(user, activity), events, favorites };
  }

  async adminRemove(userId: string): Promise<void> {
    if (!(await this.users.remove(userId))) throw new UserNotFoundError();
  }

  /** New secret for the entrance QR; printed codes stop working. */
  async rotateCheckInCode(eventId: string): Promise<EventCheckInAdmin> {
    if (!(await this.users.findEventById(eventId))) throw new EventNotFoundError();
    await this.users.setCheckinCode(eventId, randomBytes(8).toString('hex'));
    return this.adminCheckIn(eventId);
  }

  private async event(slug: string): Promise<ParticipationEvent> {
    const event = await this.users.findEventBySlug(slug);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  private async state(userId: string, eventId: string): Promise<MyEventState> {
    const [favorite, attendance] = await Promise.all([
      this.users.isFavorite(userId, eventId),
      this.users.attendance(userId, eventId),
    ]);
    return { favorite, attendance };
  }
}
