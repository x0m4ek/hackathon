'use client';

import type { Material } from '@eventloop/shared';
import { Camera, FolderOpen, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { Link } from '@/i18n/navigation';
import { useEvent } from '../event/event-context';
import { MaterialList } from './material-list';
import { PhotoGallery } from './photo-gallery';
import { useEventMaterials, useEventPhotos } from './use-materials';

/**
 * Event-level materials (grouped by session) and the photo gallery. After the event it sits right
 * under the hero as one "Materials & photos" block; before/during it's below the program.
 */
export function EventMaterials({ ended }: { ended: boolean }) {
  const t = useTranslations('event');
  const localize = useLocalize();
  const { slug, data } = useEvent();
  const materials = useEventMaterials(slug).data ?? [];
  const photos = useEventPhotos(slug).data ?? [];
  if (materials.length === 0 && photos.length === 0) return null;

  const bySession = new Map<string, Material[]>();
  for (const m of materials) bySession.set(m.sessionId, [...(bySession.get(m.sessionId) ?? []), m]);
  const sessions = data.sessions.filter((s) => bySession.has(s.id));

  const materialsBlock = sessions.length > 0 && (
    <Section title={t('materials')} icon={FolderOpen}>
      <div className="grid gap-5 md:grid-cols-2">
        {sessions.map((s) => (
          <div key={s.id} className="min-w-0 space-y-2">
            <Link
              href={`/e/${slug}/sessions/${s.id}`}
              className="block truncate text-sm font-bold text-ink-2 underline-offset-4 hover:text-ink hover:underline"
            >
              {localize(s.title)}
            </Link>
            <MaterialList materials={bySession.get(s.id) ?? []} />
          </div>
        ))}
      </div>
    </Section>
  );
  const photosBlock = photos.length > 0 && (
    <Section
      title={t('photos')}
      icon={Camera}

      meta={t('photoCount', { count: photos.length })}
    >
      <PhotoGallery photos={photos} />
    </Section>
  );

  if (!ended)
    return (
      <div className="space-y-8 lg:space-y-10">
        {photosBlock}
        {materialsBlock}
      </div>
    );

  return (
    <section
      aria-labelledby="materials-and-photos"
      className="space-y-6 rounded-lg border-[1.5px] border-lime/60 bg-card p-5 sm:p-7"
    >
      <header>
        <h2 id="materials-and-photos" className="text-h3 font-extrabold tracking-[-0.02em]">
          {t('materialsAndPhotos')}
        </h2>
        <p className="mt-1 text-sm font-medium text-ink-3">{t('materialsAfter')}</p>
      </header>
      {materialsBlock}
      {photosBlock}
    </section>
  );
}

/** Same mono label as the "Happening now" blocks. */
function Section({
  title,
  icon: Icon,
  meta,
  children,
}: {
  title: string;
  icon: LucideIcon;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
        <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-accent-ink">
          <Icon className="size-3.5" aria-hidden />
        </span>
        {title}
        {meta && <span className="font-medium">· {meta}</span>}
      </h3>
      {children}
    </section>
  );
}
