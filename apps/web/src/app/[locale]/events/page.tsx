import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { EventsDirectory } from '@/features/events/events-directory';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/events'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'events' });
  return { title: t('title') };
}

export default async function EventsPage({ params }: PageProps<'/[locale]/events'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('events');

  return (
    <div className="relative min-h-dvh">
      {/* Faint dot grid that fades out down the page — texture without colour. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(var(--color-line)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:22px_22px]"
      />
      <SiteHeader />
      <main className="relative mx-auto max-w-7xl px-4 pt-6 pb-20 lg:px-8 lg:pt-10">
        <h1 className="text-[36px] leading-none font-extrabold tracking-[-0.04em] text-ink-2 sm:text-[48px]">
          {t('title')}
        </h1>
        <p className="mt-3 max-w-xl text-lead font-medium text-ink-3">{t('lead')}</p>
        <div className="mt-10">
          <Suspense>
            <EventsDirectory />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
