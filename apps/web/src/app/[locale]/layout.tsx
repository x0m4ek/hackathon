import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { JetBrains_Mono, Manrope } from 'next/font/google';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Providers } from '../providers';
import '../globals.css';

const appFont = Manrope({ variable: '--font-app', subsets: ['latin', 'latin-ext'] });
const dataFont = JetBrains_Mono({
  variable: '--font-data',
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '700'],
});

export const metadata: Metadata = {
  title: { default: 'LinkUp', template: '%s · LinkUp' },
  description: 'Your event in your pocket: live agenda, rooms and your schedule. No app needed.',
  applicationName: 'LinkUp',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f5f0' },
    { media: '(prefers-color-scheme: dark)', color: '#111411' },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} className={`${appFont.variable} ${dataFont.variable} h-full`}>
      <body className="min-h-full">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
