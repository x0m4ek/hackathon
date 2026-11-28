'use client';

import type { Material } from '@eventloop/shared';
import { Download, ExternalLink, FileText, ImageIcon, Link2, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cardClass } from '@/components/ui';
import { imageSrc } from '@/lib/image-url';
import { type MaterialType, formatBytes, linkDomain, materialType } from '@/lib/materials';

export const MATERIAL_ICON: Record<MaterialType, LucideIcon> = {
  pdf: FileText,
  image: ImageIcon,
  link: Link2,
};

/** "PDF · 2.3 MB" for files, the domain for links. */
export function materialMeta(m: Material, typeLabel: string): string {
  if (m.kind === 'link') return linkDomain(m.url) || typeLabel;
  return [typeLabel, m.sizeBytes != null && formatBytes(m.sizeBytes)].filter(Boolean).join(' · ');
}

/** Cards for a session's materials: open in a new tab (PDFs use the browser viewer), files also download. */
export function MaterialList({ materials }: { materials: Material[] }) {
  const t = useTranslations('event');
  return (
    <ul className="space-y-2">
      {materials.map((m) => {
        const type = materialType(m);
        const Icon = MATERIAL_ICON[type];
        const href = imageSrc(m.url);
        return (
          <li key={m.id} className={`${cardClass} flex items-center gap-3 p-3 pr-2`}>
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent-ink"
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{m.title}</p>
              <p className="truncate text-xs font-medium text-ink-3">
                {materialMeta(m, t(`materialType.${type}`))}
              </p>
            </div>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t('open')}: ${m.title}`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 max-sm:w-9 max-sm:justify-center max-sm:px-0 text-[13px] font-bold text-accent-ink transition-colors hover:bg-surface"
            >
              <span className="max-sm:sr-only">{t('open')}</span>{' '}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
            {m.kind === 'file' && (
              <a
                href={href}
                download
                aria-label={`${t('download')}: ${m.title}`}
                title={t('download')}
                className="grid size-9 shrink-0 place-items-center rounded-full text-ink-3 transition-colors hover:bg-surface hover:text-ink"
              >
                <Download className="size-4" aria-hidden />
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
