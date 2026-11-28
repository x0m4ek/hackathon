import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const appFont = Inter({ variable: '--font-app', subsets: ['latin', 'latin-ext'] });

export const metadata: Metadata = {
  title: 'EventLoop',
  description: 'Your event in your pocket: live agenda, rooms and your schedule. No app needed.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${appFont.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
