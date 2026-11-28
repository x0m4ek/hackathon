import { setRequestLocale } from 'next-intl/server';
import { EventShell } from '@/features/event/event-shell';

export default async function EventLayout({ children, params }: LayoutProps<'/[locale]/e/[slug]'>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <EventShell slug={slug}>{children}</EventShell>;
}
