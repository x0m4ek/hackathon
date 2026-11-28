'use client';

import type { Announcement } from '@eventloop/shared';
import { Megaphone, TriangleAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { iconButtonClass } from '@/components/ui';
import { useLocalize } from '@/i18n/use-localize';
import { AnnouncementAbout } from './announcement-about';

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
      className={`flex items-start gap-3 rounded-md p-4 ${warning ? 'border-[1.5px] border-warn/40 bg-warn-soft text-warn' : 'border-[1.5px] border-accent/60 bg-accent-soft text-accent-ink'}`}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed font-semibold text-ink">
          {localize(announcement.message)}
        </p>
        <AnnouncementAbout announcement={announcement} />
      </div>
      <button
        type="button"
        onClick={() => setDismissedId(announcement.id)}
        className={`-m-2 size-9 ${iconButtonClass}`}
        aria-label={t('dismiss')}
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
