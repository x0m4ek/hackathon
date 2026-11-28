import { ArrowLeft, MailX, Settings } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SiteHeader } from '@/components/site-header';
import { buttonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/unsubscribed'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'unsubscribed' });
  return { title: t('title'), robots: { index: false } };
}

/** Where the unsubscribe link in every email lands (the API already turned the emails off). */
export default async function UnsubscribedPage({ params }: PageProps<'/[locale]/unsubscribed'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('unsubscribed');
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-lime text-on-lime shadow-[0_20px_50px_-20px_rgb(123_209_15/0.9)]">
          <MailX className="size-10" aria-hidden />
        </span>
        <h1 className="mt-8 text-[32px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[44px]">
          {t('title')}
        </h1>
        <p className="mt-4 text-lead font-medium text-ink-3">{t('lead')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/me" className={buttonClass('primary', 'lg')}>
            <Settings className="size-4" aria-hidden /> {t('manage')}
          </Link>
          <Link href="/" className={buttonClass('secondary', 'lg')}>
            <ArrowLeft className="size-4" aria-hidden /> {t('home')}
          </Link>
        </div>
      </main>
    </div>
  );
}
