import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { DEMO_EVENT_SLUG } from '@/lib/config';

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-4 py-12">
      <p className="text-sm font-medium tracking-wide text-ink-3 uppercase">EventLoop</p>
      <h1 className="text-h2">{t('title')}</h1>
      <p className="text-lead text-ink-2">{t('lead')}</p>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/e/${DEMO_EVENT_SLUG}`}
          className="rounded-full bg-accent px-5 py-3 font-medium text-on-accent transition-transform duration-200 ease-smooth active:scale-[0.98]"
        >
          {t('openDemo')}
        </Link>
        <Link
          href="/admin"
          className="rounded-full border border-line px-5 py-3 font-medium text-ink-2"
        >
          {t('organizers')}
        </Link>
      </div>
    </main>
  );
}
