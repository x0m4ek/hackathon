import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** A single real number with its label. Pass `null` while loading — never a made-up placeholder value. */
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number | string | null;
  hint?: ReactNode;
  icon: LucideIcon;
}) {
  return (
    <div className="min-w-0 rounded-md border-[1.5px] border-line bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2 text-ink-3">
        <span className="font-mono text-[11px] font-bold tracking-[0.06em] uppercase sm:text-xs">
          {label}
        </span>
        <Icon className="size-4 shrink-0" aria-hidden />
      </div>
      {value === null ? (
        <div className="mt-3 h-9 w-16 animate-pulse rounded-sm bg-surface" aria-label="Loading" />
      ) : (
        <p className="mt-2 font-mono text-[28px] leading-none sm:text-[34px] font-bold tracking-[-0.03em] tabular-nums">
          {value}
        </p>
      )}
      {hint && <p className="mt-2 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}
