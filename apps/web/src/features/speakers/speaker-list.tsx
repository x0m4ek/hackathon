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
      <h2 className="text-xl font-extrabold tracking-[-0.02em]">{t('nav.speakers')}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.speakers.map((speaker) => {
          const sessions = data.sessions.filter((s) => s.speakerIds.includes(speaker.id));
          const bio = localize(speaker.bio);
          return (
            <li
              key={speaker.id}
              className="flex flex-col rounded-md border-[1.5px] border-line bg-card p-5"
            >
              <div className="mb-4 flex items-center gap-4">
                <Avatar name={speaker.name} photoUrl={speaker.photoUrl} size="lg" />
                <div className="min-w-0">
                  <p className="text-[17px] font-bold tracking-[-0.01em]">{speaker.name}</p>
                  <p className="text-sm font-medium text-ink-3">
                    {[localize(speaker.title), speaker.company].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              {bio && <p className="mb-4 text-sm leading-relaxed text-ink-2">{bio}</p>}
              {sessions.length > 0 && (
                <ul className="mt-auto space-y-1 border-t border-line pt-3">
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
