'use client';

import { type SessionKind } from '@eventloop/shared';
import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { chipClass, controlClass, iconButtonClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { matchesSearch } from '@/lib/session-search';
import { useEvent } from '../event/event-context';
import { EmptyCard } from './now-next';
import { SessionList } from './session-list';

/**
 * The programme with search and room / type / track filters. Used by My schedule: `onlyIds`
 * narrows it to starred sessions ("Priority"), `highlightStarred` tints them in the full list.
 */
export function AgendaView({
  basePath,
  onlyIds = null,
  highlightStarred = false,
  empty,
}: {
  /** Page the room filter links back to (keeps `?room=` on the right route). */
  basePath?: string;
  onlyIds?: Set<string> | null;
  highlightStarred?: boolean;
  /** Shown instead of "no sessions" when nothing is filtered but the list is empty. */
  empty?: ReactNode;
}) {
  const t = useTranslations('event');
  const localize = useLocalize();
  const { slug, data, roomsById, speakersById } = useEvent();
  const roomKey = useSearchParams().get('room');
  const room = data.rooms.find((r) => r.key === roomKey);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<SessionKind | null>(null);
  const [track, setTrack] = useState<string | null>(null);
  const base = basePath ?? `/e/${slug}/my`;

  const kinds = [...new Set(data.sessions.map((s) => s.kind))];
  const tracks = [...new Set(data.sessions.flatMap((s) => (s.track ? [s.track] : [])))].sort();
  const sessions = data.sessions.filter(
    (s) =>
      (!onlyIds || onlyIds.has(s.id)) &&
      (!room || s.roomId === room.id) &&
      (!kind || s.kind === kind) &&
      (!track || s.track === track) &&
      matchesSearch(s, roomsById, speakersById, query),
  );
  const filtered = Boolean(room || kind || track || query.trim());

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <label className="relative block">
          <span className="sr-only">{t('search')}</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            className={`h-11 pr-10 pl-10 ${controlClass}`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className={`absolute top-1/2 right-1 size-9 -translate-y-1/2 ${iconButtonClass}`}
              aria-label={t('clearSearch')}
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>

        <FilterGroup label={t('filterRoom')}>
          <Link href={base} className={chipClass(!room)} aria-current={!room ? 'true' : undefined}>
            {t('allRooms')}
          </Link>
          {data.rooms.map((r) => (
            <Link
              key={r.id}
              href={`${base}?room=${r.key}`}
              className={chipClass(r.id === room?.id)}
              aria-current={r.id === room?.id ? 'true' : undefined}
            >
              {localize(r.name)}
            </Link>
          ))}
        </FilterGroup>

        {kinds.length > 1 && (
          <FilterGroup label={t('filterKind')}>
            {kinds.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(kind === k ? null : k)}
                className={chipClass(kind === k)}
              >
                {t(`kind.${k}`)}
              </button>
            ))}
          </FilterGroup>
        )}

        {tracks.length > 0 && (
          <FilterGroup label={t('filterTrack')}>
            {tracks.map((tr) => (
              <button
                key={tr}
                type="button"
                aria-pressed={track === tr}
                onClick={() => setTrack(track === tr ? null : tr)}
                className={chipClass(track === tr)}
              >
                {tr}
              </button>
            ))}
          </FilterGroup>
        )}
      </aside>

      <section aria-live="polite" className="min-w-0">
        {filtered && (
          <p className="mb-4 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
            {t('results', { count: sessions.length })}
          </p>
        )}
        {sessions.length ? (
          <SessionList sessions={sessions} highlightStarred={highlightStarred} />
        ) : !filtered && empty ? (
          empty
        ) : (
          <EmptyCard>{t('noSessions')}</EmptyCard>
        )}
      </section>
    </div>
  );
}

/** Phones: one swipeable row. Desktop: wrapping chips under a label in the side column. */
function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 hidden font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase lg:block">
        {label}
      </p>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0">
        {children}
      </div>
    </div>
  );
}
