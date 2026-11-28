import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { MePage } from '@/features/account/me-page';

export async function generateMetadata({ params }: PageProps<'/[locale]/me'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'account' });
  return { title: t('myProfile'), robots: { index: false } };
}

export default async function MyProfilePage({ params }: PageProps<'/[locale]/me'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pt-4 pb-20 lg:px-8 lg:pt-8">
        <Suspense>
          <MePage />
        </Suspense>
      </main>
    </div>
  );
}
