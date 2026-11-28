'use client';

import type { Announcement } from '@eventloop/shared';
import { Megaphone, TriangleAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';

export function AnnouncementBanner({ announcement }: { announcement: Announcement | undefined }) {
  const t = useTranslations('event');
  const localize = useLocalize();
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  if (!announcement || announcement.id === dismissedId) return null;

  const warning = announcement.level === 'warning';
  const Icon = warning ? TriangleAlert : Megaphone;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 rounded-md p-4 ${warning ? 'bg-warn-soft text-warn' : 'bg-accent-soft text-accent-ink'}`}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className="flex-1 text-sm leading-relaxed text-ink">{localize(announcement.message)}</p>
      <button
        type="button"
        onClick={() => setDismissedId(announcement.id)}
        className="-m-1 rounded-full p-1 text-ink-3 hover:text-ink"
        aria-label={t('dismiss')}
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
