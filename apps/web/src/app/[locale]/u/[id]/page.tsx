import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SiteHeader } from '@/components/site-header';
import { ProfilePage } from '@/features/account/profile-page';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/u/[id]'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'account' });
  return { title: t('profile') };
}

export default async function UserProfilePage({ params }: PageProps<'/[locale]/u/[id]'>) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pt-4 pb-20 lg:px-8 lg:pt-8">
        <ProfilePage id={id} />
      </main>
    </div>
  );
}
