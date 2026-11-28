'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { useEvent } from '../event/event-context';
import { EmptyCard } from './now-next';
import { SessionList } from './session-list';

export function AgendaView() {
  const t = useTranslations('event');
  const localize = useLocalize();
  const { slug, data } = useEvent();
  const roomKey = useSearchParams().get('room');
  const room = data.rooms.find((r) => r.key === roomKey);
  const sessions = room ? data.sessions.filter((s) => s.roomId === room.id) : data.sessions;
  const base = `/e/${slug}/agenda`;

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors duration-200 ${
      active ? 'bg-ink text-bg' : 'bg-surface text-ink-2 hover:text-ink'
    }`;

  return (
    <div className="space-y-5">
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label={t('allRooms')}>
        <Link href={base} className={chip(!room)} aria-current={!room ? 'true' : undefined}>
          {t('allRooms')}
        </Link>
        {data.rooms.map((r) => (
          <Link
            key={r.id}
            href={`${base}?room=${r.key}`}
            className={chip(r.id === room?.id)}
            aria-current={r.id === room?.id ? 'true' : undefined}
          >
            {localize(r.name)}
          </Link>
        ))}
      </nav>
      {sessions.length ? (
        <SessionList sessions={sessions} />
      ) : (
        <EmptyCard>{t('noSessions')}</EmptyCard>
      )}
    </div>
  );
}
