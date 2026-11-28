'use client';

import { type Locale } from '@eventloop/shared';
import { useLocale, useTranslations } from 'next-intl';
import { Suspense, type ReactNode } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { ApiError } from '@/lib/api';
import { formatDay } from '@/lib/format';
import { AnnouncementBanner } from './announcement-banner';
import { BottomNav } from './bottom-nav';
import { EventProvider } from './event-context';
import { LocaleSwitch } from './locale-switch';
import { useLiveEvent } from './use-live-event';
import { usePublicEvent } from './use-public-event';

export function EventShell({ slug, children }: { slug: string; children: ReactNode }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const query = usePublicEvent(slug);
  const { connected } = useLiveEvent(slug, query.data?.event.id);

  if (query.isPending) {
    return <CenteredMessage>{t('common.loading')}</CenteredMessage>;
  }
  if (query.isError && !query.data) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <CenteredMessage>
        <p>{notFound ? t('common.notFound') : t('common.offline')}</p>
        {!notFound && (
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="mt-4 rounded-full border border-line px-4 py-2 text-sm"
          >
            {t('common.retry')}
          </button>
        )}
      </CenteredMessage>
    );
  }

  const data = query.data;
  return (
    <EventProvider slug={slug} data={data}>
      <div className="mx-auto min-h-dvh max-w-xl px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-28">
        <header className="flex items-start justify-between gap-4 pb-5">
          <div className="min-w-0">
            <h1 className="truncate text-[22px] leading-tight font-medium tracking-[-0.02em]">
              {localize(data.event.name)}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm font-light text-ink-2">
              <span className="first-letter:uppercase">
                {formatDay(data.event.startsAt, data.event.timezone, locale)}
              </span>
              <span aria-hidden>·</span>
              <LiveDot
                connected={connected}
                label={connected ? t('event.live') : t('event.reconnecting')}
              />
            </p>
          </div>
          <Suspense>
            <LocaleSwitch />
          </Suspense>
        </header>
        <div className="space-y-5">
          <AnnouncementBanner announcement={data.announcements[0]} />
          {children}
        </div>
      </div>
      <BottomNav slug={slug} />
    </EventProvider>
  );
}

function LiveDot({ connected, label }: { connected: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`relative flex size-2 ${connected ? 'text-ok' : 'text-ink-3'}`}>
        {connected && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
        )}
        <span className="relative inline-flex size-2 rounded-full bg-current" />
      </span>
      {label}
    </span>
  );
}

function CenteredMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center text-ink-2">
      {children}
    </div>
  );
}
