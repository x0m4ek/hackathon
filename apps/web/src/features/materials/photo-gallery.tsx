'use client';

import type { EventPhoto } from '@eventloop/shared';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { imageSrc } from '@/lib/image-url';
import { wrapIndex } from '@/lib/materials';

const SWIPE_PX = 50;

/** Grid of thumbnails (row order matches the lightbox order); a tap opens the lightbox (← → Esc, swipe on phones). */
export function PhotoGallery({ photos }: { photos: EventPhoto[] }) {
  const t = useTranslations('event');
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {photos.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={photo.caption ?? t('openPhoto', { n: i + 1 })}
              className="block w-full overflow-hidden rounded-md bg-surface transition-transform duration-200 hover:scale-[1.015] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded photos from R2 or the API */}
              <img
                src={imageSrc(photo.url)}
                alt=""
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox photos={photos} index={open} onIndex={setOpen} />
    </>
  );
}

function Lightbox({
  photos,
  index,
  onIndex,
}: {
  photos: EventPhoto[];
  index: number | null;
  onIndex: (index: number | null) => void;
}) {
  const t = useTranslations('event');
  const ref = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) dialog.showModal();
    if (index === null && dialog.open) dialog.close();
  }, [index]);

  const photo = index === null ? undefined : photos[index];
  const step = (by: number) => index !== null && onIndex(wrapIndex(index, by, photos.length));

  return (
    <dialog
      ref={ref}
      onClose={() => onIndex(null)}
      onClick={(e) => e.target === e.currentTarget && onIndex(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > SWIPE_PX) step(dx < 0 ? 1 : -1);
      }}
      aria-label={photo?.caption ?? t('photos')}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 p-0"
    >
      {photo && index !== null && (
        <div
          className="flex h-full flex-col text-white"
          onClick={(e) => e.target === e.currentTarget && onIndex(null)}
        >
          <div className="flex items-center justify-between gap-2 p-3">
            <span className="px-2 font-mono text-xs font-bold tabular-nums text-white/70">
              {t('photoOf', { n: index + 1, total: photos.length })}
            </span>
            <div className="flex gap-1">
              <a
                href={imageSrc(photo.url)}
                download
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('download')}
                title={t('download')}
                className="grid size-11 place-items-center rounded-full hover:bg-white/10"
              >
                <Download className="size-5" aria-hidden />
              </a>
              <button
                type="button"
                autoFocus
                onClick={() => onIndex(null)}
                aria-label={t('closePhoto')}
                className="grid size-11 place-items-center rounded-full hover:bg-white/10"
              >
                <X className="size-6" aria-hidden />
              </button>
            </div>
          </div>
          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
            onClick={(e) => e.target === e.currentTarget && onIndex(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- uploaded photos from R2 or the API */}
            <img
              key={photo.id}
              src={imageSrc(photo.url)}
              alt={photo.caption ?? ''}
              className="max-h-full max-w-full rounded-md object-contain select-none"
              draggable={false}
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={t('previousPhoto')}
                  className="absolute left-3 grid size-11 place-items-center rounded-full bg-black/40 hover:bg-white/15"
                >
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={t('nextPhoto')}
                  className="absolute right-3 grid size-11 place-items-center rounded-full bg-black/40 hover:bg-white/15"
                >
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}
          </div>
          <p className="min-h-14 px-5 py-4 text-center text-sm font-medium text-white/85">
            {photo.caption}
          </p>
        </div>
      )}
    </dialog>
  );
}
