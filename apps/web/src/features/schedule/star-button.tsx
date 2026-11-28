'use client';

import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function StarButton({
  starred,
  onToggle,
  size = 'md',
}: {
  starred: boolean;
  onToggle: () => void;
  size?: 'md' | 'lg';
}) {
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
      className={`grid shrink-0 place-items-center rounded-full transition-[transform,color,background-color] duration-200 ease-spring active:scale-90 ${
        size === 'lg' ? 'size-12 bg-surface' : 'size-9'
      } ${starred ? 'text-accent-ink' : 'text-ink-3 hover:text-ink-2'}`}
    >
      <Star
        className={size === 'lg' ? 'size-6' : 'size-5'}
        fill={starred ? 'currentColor' : 'none'}
        strokeWidth={1.8}
        aria-hidden
      />
    </button>
  );
}
