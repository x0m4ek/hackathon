import type { AttendanceStatus, PublicUser, UserEvent } from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import {
  DB,
  type Database,
  isForeignKeyViolation,
  isUniqueViolation,
  toEvent,
} from '../../database';
import { attendees, eventAttendance, events, favorites, users } from '../../database/schema';
import type {
  DeviceRecord,
  NewUser,
  ParticipationEvent,
  UserActivity,
  UserPatch,
  UserRecord,
  UsersRepository,
} from '../ports/users.repository';

const participationColumns = {
  id: events.id,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  checkinCode: events.checkinCode,
};

const publicUserColumns = {
  id: users.id,
  firstName: users.firstName,
  lastName: users.lastName,
  country: users.country,
  photoUrl: users.photoUrl,
};

@Injectable()
export class DrizzleUsersRepository implements UsersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  private async one(where: ReturnType<typeof eq>): Promise<UserRecord | null> {
    const [row] = await this.db.select().from(users).where(where);
    return row ?? null;
  }

  findById(id: string) {
    return this.one(eq(users.id, id));
  }

  findByEmail(email: string) {
    return this.one(eq(users.email, email));
  }

  findByGoogleSub(sub: string) {
    return this.one(eq(users.googleSub, sub));
  }

  async create(input: NewUser): Promise<UserRecord | null> {
    try {
      const [row] = await this.db.insert(users).values(input).returning();
      return row!;
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  async update(id: string, patch: UserPatch): Promise<UserRecord | null> {
    if (Object.values(patch).every((v) => v === undefined)) return this.findById(id);
    const [row] = await this.db.update(users).set(patch).where(eq(users.id, id)).returning();
    return row ?? null;
  }

  async findEventBySlug(slug: string): Promise<ParticipationEvent | null> {
    const [row] = await this.db
      .select(participationColumns)
      .from(events)
      .where(eq(events.slug, slug));
    return row ?? null;
  }

  async findEventById(id: string): Promise<ParticipationEvent | null> {
    const [row] = await this.db.select(participationColumns).from(events).where(eq(events.id, id));
    return row ?? null;
  }

  async setCheckinCode(eventId: string, code: string): Promise<void> {
    await this.db.update(events).set({ checkinCode: code }).where(eq(events.id, eventId));
  }

  async addFavorite(userId: string, eventId: string): Promise<boolean> {
    try {
      await this.db.insert(favorites).values({ userId, eventId }).onConflictDoNothing();
      return true;
    } catch (error) {
      if (isForeignKeyViolation(error)) return false;
      throw error;
    }
  }

  async removeFavorite(userId: string, eventId: string): Promise<void> {
    await this.db
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.eventId, eventId)));
  }

  async isFavorite(userId: string, eventId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ userId: favorites.userId })
      .from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.eventId, eventId)));
    return !!row;
  }

  async favoriteEvents(userId: string): Promise<UserEvent[]> {
    const rows = await this.db
      .select({ event: events, status: eventAttendance.status })
      .from(favorites)
      .innerJoin(events, eq(events.id, favorites.eventId))
      .leftJoin(
        eventAttendance,
        and(eq(eventAttendance.eventId, events.id), eq(eventAttendance.userId, userId)),
      )
      .where(and(eq(favorites.userId, userId), eq(events.published, true)))
      .orderBy(desc(favorites.createdAt));
    return rows.map((r) => ({ event: toEvent(r.event), status: r.status }));
  }

  async attendance(userId: string, eventId: string): Promise<AttendanceStatus | null> {
    const [row] = await this.db
      .select({ status: eventAttendance.status })
      .from(eventAttendance)
      .where(and(eq(eventAttendance.userId, userId), eq(eventAttendance.eventId, eventId)));
    return row?.status ?? null;
  }

  async markGoing(userId: string, eventId: string): Promise<void> {
    await this.db
      .insert(eventAttendance)
      .values({ userId, eventId, status: 'going' })
      .onConflictDoNothing();
  }

  async unmarkGoing(userId: string, eventId: string): Promise<void> {
    await this.db
      .delete(eventAttendance)
      .where(
        and(
          eq(eventAttendance.userId, userId),
          eq(eventAttendance.eventId, eventId),
          eq(eventAttendance.status, 'going'),
        ),
      );
  }

  async markAttended(userId: string, eventId: string): Promise<void> {
    await this.db
      .insert(eventAttendance)
      .values({ userId, eventId, status: 'attended' })
      .onConflictDoUpdate({
        target: [eventAttendance.userId, eventAttendance.eventId],
        set: { status: 'attended', updatedAt: sql`now()` },
      });
  }

  async attendedEvents(userId: string): Promise<UserEvent[]> {
    const rows = await this.db
      .select({ event: events, status: eventAttendance.status })
      .from(eventAttendance)
      .innerJoin(events, eq(events.id, eventAttendance.eventId))
      .where(and(eq(eventAttendance.userId, userId), eq(events.published, true)))
      .orderBy(desc(events.startsAt));
    return rows.map((r) => ({ event: toEvent(r.event), status: r.status }));
  }

  async attendanceCounts(eventId: string): Promise<{ going: number; attended: number }> {
    const rows = await this.db
      .select({ status: eventAttendance.status, n: count() })
      .from(eventAttendance)
      .where(eq(eventAttendance.eventId, eventId))
      .groupBy(eventAttendance.status);
    const of = (status: AttendanceStatus) => rows.find((r) => r.status === status)?.n ?? 0;
    // Devices that scanned without an account; once a user owns one it counts as that user.
    const [devices] = await this.db
      .select({ n: count() })
      .from(attendees)
      .where(
        and(
          eq(attendees.eventId, eventId),
          isNotNull(attendees.checkedInAt),
          isNull(attendees.userId),
        ),
      );
    return { going: of('going'), attended: of('attended') + (devices?.n ?? 0) };
  }

  async findDevice(eventId: string, tokenHash: string): Promise<DeviceRecord | null> {
    const [row] = await this.db
      .select({ id: attendees.id, checkedInAt: attendees.checkedInAt, userId: attendees.userId })
      .from(attendees)
      .where(and(eq(attendees.eventId, eventId), eq(attendees.tokenHash, tokenHash)));
    return row ?? null;
  }

  async checkInDevice(deviceId: string): Promise<boolean> {
    const rows = await this.db
      .update(attendees)
      .set({ checkedInAt: sql`now()` })
      .where(and(eq(attendees.id, deviceId), isNull(attendees.checkedInAt)))
      .returning({ id: attendees.id });
    return rows.length > 0;
  }

  async linkDevice(deviceId: string, userId: string): Promise<void> {
    await this.db
      .update(attendees)
      .set({ userId, checkedInAt: sql`coalesce(${attendees.checkedInAt}, now())` })
      .where(eq(attendees.id, deviceId));
  }

  participants(
    eventId: string,
    limit: number,
  ): Promise<Array<PublicUser & { status: AttendanceStatus }>> {
    return this.db
      .select({ ...publicUserColumns, status: eventAttendance.status })
      .from(eventAttendance)
      .innerJoin(users, eq(users.id, eventAttendance.userId))
      .where(eq(eventAttendance.eventId, eventId))
      .orderBy(desc(eventAttendance.updatedAt))
      .limit(limit);
  }

  async listWithActivity(): Promise<Array<UserRecord & UserActivity>> {
    const rows = await this.db
      .select({
        user: users,
        going: sql<number>`(select count(*)::int from ${eventAttendance} where ${eventAttendance.userId} = ${users.id} and ${eventAttendance.status} = 'going')`,
        attended: sql<number>`(select count(*)::int from ${eventAttendance} where ${eventAttendance.userId} = ${users.id} and ${eventAttendance.status} = 'attended')`,
        favorites: sql<number>`(select count(*)::int from ${favorites} where ${favorites.userId} = ${users.id})`,
      })
      .from(users)
      .orderBy(desc(users.createdAt));
    return rows.map((r) => ({
      ...r.user,
      going: r.going,
      attended: r.attended,
      favorites: r.favorites,
    }));
  }

  async activity(userId: string): Promise<UserActivity> {
    const rows = await this.db
      .select({ status: eventAttendance.status, n: count() })
      .from(eventAttendance)
      .where(eq(eventAttendance.userId, userId))
      .groupBy(eventAttendance.status);
    const [fav] = await this.db
      .select({ n: count() })
      .from(favorites)
      .where(eq(favorites.userId, userId));
    const of = (status: AttendanceStatus) => rows.find((r) => r.status === status)?.n ?? 0;
    return { going: of('going'), attended: of('attended'), favorites: fav?.n ?? 0 };
  }

  async allAttendance(userId: string): Promise<UserEvent[]> {
    const rows = await this.db
      .select({ event: events, status: eventAttendance.status })
      .from(eventAttendance)
      .innerJoin(events, eq(events.id, eventAttendance.eventId))
      .where(eq(eventAttendance.userId, userId))
      .orderBy(desc(events.startsAt));
    return rows.map((r) => ({ event: toEvent(r.event), status: r.status }));
  }

  async allFavorites(userId: string): Promise<UserEvent[]> {
    const rows = await this.db
      .select({ event: events, status: eventAttendance.status })
      .from(favorites)
      .innerJoin(events, eq(events.id, favorites.eventId))
      .leftJoin(
        eventAttendance,
        and(eq(eventAttendance.userId, userId), eq(eventAttendance.eventId, events.id)),
      )
      .where(eq(favorites.userId, userId))
      .orderBy(desc(favorites.createdAt));
    return rows.map((r) => ({ event: toEvent(r.event), status: r.status ?? null }));
  }

  async remove(userId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return deleted.length > 0;
  }
}
