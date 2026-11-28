'use client';

import type { Announcement, Locale } from '@eventloop/shared';
import { ArrowRight } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { formatTime } from '@/lib/format';
import { useEvent } from './event-context';

/** "13:00 · Lunch · Catering →": the session an announcement is about, linking to it. */
export function AnnouncementAbout({ announcement }: { announcement: Announcement }) {
  const { slug, data, timeZone, roomsById } = useEvent();
  const localize = useLocalize();
  const locale = useLocale() as Locale;
  const session = announcement.sessionId
    ? data.sessions.find((s) => s.id === announcement.sessionId)
    : undefined;
  if (!session) return null;
  const room = roomsById.get(session.roomId);
  return (
    <Link
      href={`/e/${slug}/sessions/${session.id}`}
      className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border-[1.5px] border-line bg-card px-3 py-1 text-[13px] font-bold text-ink hover:border-ink"
    >
      <span className="font-mono tabular-nums text-ink-3">
        {formatTime(session.startsAt, timeZone, locale)}
      </span>
      <span className="truncate">
        {localize(session.title)}
        {room && <span className="font-medium text-ink-3"> · {localize(room.name)}</span>}
      </span>
      <ArrowRight className="size-3.5 shrink-0" aria-hidden />
    </Link>
  );
}
