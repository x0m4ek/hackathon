'use client';

import { type Locale } from '@eventloop/shared';
import { useLocale, useTranslations } from 'next-intl';
import { Suspense, type ReactNode } from 'react';
import { LogoMark } from '@/components/logo';
import { NotFoundView } from '@/components/not-found-view';
import { buttonClass } from '@/components/ui';
import { Link, usePathname } from '@/i18n/navigation';
import { useLocalize } from '@/i18n/use-localize';
import { ApiError } from '@/lib/api';
import { formatDay } from '@/lib/format';
import { AccountButton } from '../account/account-button';
import { CheckInHandler } from '../account/check-in';
import { AnnouncementBanner } from './announcement-banner';
import { BottomNav, TopNav } from './bottom-nav';
import { EventProvider, useEvent } from './event-context';
import { LocaleSwitch } from './locale-switch';
import { useLiveEvent } from './use-live-event';
import { usePublicEvent } from './use-public-event';

export function EventShell({ slug, children }: { slug: string; children: ReactNode }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const localize = useLocalize();
  const query = usePublicEvent(slug);
  const { connected } = useLiveEvent(slug, query.data?.event.id);
  // On desktop the Now page lists every announcement in its side column, so the banner would repeat it.
  const onNowPage = usePathname() === `/e/${slug}`;

  if (query.isPending) {
    return <CenteredMessage>{t('common.loading')}</CenteredMessage>;
  }
  if (query.isError && !query.data) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    if (notFound)
      return (
        <div className="relative flex min-h-dvh flex-col overflow-hidden">
          <header className="mx-auto flex w-full max-w-6xl items-center px-4 py-4 sm:px-6">
            <Link href="/" aria-label="LinkUp">
              <LogoMark size={32} className="text-ink" />
            </Link>
          </header>
          <NotFoundView event />
        </div>
      );
    return (
      <CenteredMessage>
        <p>{notFound ? t('common.notFound') : t('common.offline')}</p>
        {!notFound && (
          <button
            type="button"
            onClick={() => void query.refetch()}
            className={`mt-4 ${buttonClass('secondary')}`}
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
      <header className="lg:sticky lg:top-0 lg:z-20 lg:border-b lg:border-line lg:bg-bg/90 lg:backdrop-blur-md">
        <div className="mx-auto flex max-w-xl items-start justify-between gap-4 px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-5 lg:max-w-6xl lg:items-center lg:px-8 lg:py-3">
          <div className="flex min-w-0 items-start gap-3 lg:items-center">
            <Link href="/" aria-label="LinkUp" className="mt-0.5 shrink-0 rounded-sm lg:mt-0">
              <LogoMark size={32} className="text-ink" />
            </Link>
            <Link href={`/e/${slug}`} className="group min-w-0 rounded-sm">
              <h1 className="truncate text-[22px] leading-tight font-extrabold tracking-[-0.02em] transition-colors group-hover:text-accent-ink lg:text-lg">
                {localize(data.event.name)}
              </h1>
              <p className="mt-1 flex min-w-0 items-center gap-2 overflow-hidden text-sm font-medium whitespace-nowrap text-ink-3 lg:mt-0 lg:text-[13px]">
                {/* Phones get the short date so the status never runs under the language switch. */}
                <span className="truncate first-letter:uppercase sm:hidden">
                  {new Intl.DateTimeFormat(locale, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    timeZone: data.event.timezone,
                  }).format(Date.parse(data.event.startsAt))}
                </span>
                <span className="hidden truncate first-letter:uppercase sm:inline">
                  {formatDay(data.event.startsAt, data.event.timezone, locale)}
                </span>
                <span aria-hidden>·</span>
                <EventStatus connected={connected} />
              </p>
            </Link>
          </div>
          <TopNav slug={slug} />
          <div className="flex shrink-0 items-center gap-2">
            <Suspense>
              <LocaleSwitch />
            </Suspense>
            <AccountButton />
          </div>
        </div>
      </header>
      <main className="mx-auto min-h-[60dvh] max-w-xl space-y-5 px-4 pb-28 lg:max-w-6xl lg:px-8 lg:pt-8 lg:pb-16">
        {data.announcements[0] && (
          <div className={onNowPage ? 'lg:hidden' : ''}>
            <AnnouncementBanner announcement={data.announcements[0]} />
          </div>
        )}
        {children}
      </main>
      <Suspense>
        <CheckInHandler slug={slug} />
      </Suspense>
      <BottomNav slug={slug} />
    </EventProvider>
  );
}

/**
 * Header status: the event's phase (upcoming / live / ended, by the event clock), and while it runs
 * whether the live connection is up. "Live" used to show after the end too, which read as a lie.
 */
function EventStatus({ connected }: { connected: boolean }) {
  const t = useTranslations('event');
  const { data, now } = useEvent();
  if (now.getTime() < Date.parse(data.event.startsAt))
    return <LiveDot connected={false} label={t('statusUpcoming')} />;
  if (now.getTime() >= Date.parse(data.event.endsAt))
    return <LiveDot connected={false} label={t('statusEnded')} />;
  return <LiveDot connected={connected} label={connected ? t('live') : t('reconnecting')} />;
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
