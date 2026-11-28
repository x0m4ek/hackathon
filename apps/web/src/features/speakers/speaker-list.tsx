'use client';

import { useTranslations } from 'next-intl';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { EmptyCard } from '../agenda/now-next';
import { useEvent } from '../event/event-context';
import { Avatar } from '../session/session-detail';

export function SpeakerList() {
  const t = useTranslations('event');
  const localize = useLocalize();
  const { slug, data } = useEvent();
  if (!data.speakers.length) return <EmptyCard>{t('noSpeakers')}</EmptyCard>;

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-medium tracking-[-0.01em]">{t('nav.speakers')}</h2>
      <ul className="space-y-3">
        {data.speakers.map((speaker) => {
          const sessions = data.sessions.filter((s) => s.speakerIds.includes(speaker.id));
          const bio = localize(speaker.bio);
          return (
            <li key={speaker.id} className="rounded-md border border-line p-5">
              <div className="flex items-center gap-3">
                <Avatar name={speaker.name} />
                <div className="min-w-0">
                  <p className="font-medium">{speaker.name}</p>
                  <p className="truncate text-sm font-light text-ink-2">
                    {[localize(speaker.title), speaker.company].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              {bio && <p className="mt-3 text-sm leading-relaxed text-ink-2">{bio}</p>}
              {sessions.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {sessions.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/e/${slug}/sessions/${s.id}`}
                        className="text-sm font-medium text-accent-ink underline-offset-4 hover:underline"
                      >
                        {localize(s.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
