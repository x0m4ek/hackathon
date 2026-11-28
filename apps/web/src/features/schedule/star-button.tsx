'use client';

import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function StarButton({ starred, onToggle }: { starred: boolean; onToggle: () => void }) {
  const t = useTranslations('event');
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={starred}
      aria-label={starred ? t('unstar') : t('star')}
      className={`grid size-10 shrink-0 place-items-center rounded-full transition-[transform,color,background-color] duration-200 ease-spring active:scale-90 ${starred ? 'bg-accent-soft text-accent-ink' : 'text-ink-3 hover:bg-surface hover:text-ink'}`}
    >
      <Star
        className="size-5"
        fill={starred ? 'currentColor' : 'none'}
        strokeWidth={2}
        aria-hidden
      />
    </button>
  );
}
