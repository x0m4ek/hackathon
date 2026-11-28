'use client';

import type { DatePreset } from '@eventloop/shared';
import { ArrowRight, X } from 'lucide-react';

export type RangeValue = { preset: DatePreset } | { from: string; to: string };

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this-week', label: 'This week' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'last-3-months', label: 'Last 3 months' },
];

const dateInput =
  'h-9 w-[8.5rem] min-w-0 rounded-full bg-transparent px-3 font-mono text-sm text-ink tabular-nums outline-none transition-colors hover:bg-surface focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-calendar-picker-indicator]:opacity-50';

/**
 * One row: presets as a segmented control, then a custom start → end range.
 * Picking both dates switches to the custom range; picking a preset clears it.
 */
export function RangeFilter({
  value,
  draft,
  onDraft,
  onChange,
}: {
  value: RangeValue;
  /** Half-filled custom range while the admin picks the second date. */
  draft: { from: string; to: string };
  onDraft: (draft: { from: string; to: string }) => void;
  onChange: (value: RangeValue) => void;
}) {
  const active = 'preset' in value ? value.preset : null;
  const setDate = (side: 'from' | 'to', date: string) => {
    const next = { ...draft, [side]: date };
    if (next.from && next.to && next.from > next.to) next[side === 'from' ? 'to' : 'from'] = date;
    onDraft(next);
    if (next.from && next.to) onChange({ from: next.from, to: next.to });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-[1.5px] border-line bg-card p-1.5">
      <div
        className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]"
        role="radiogroup"
        aria-label="Date range"
      >
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            role="radio"
            aria-checked={active === p.value}
            onClick={() => {
              onDraft({ from: '', to: '' });
              onChange({ preset: p.value });
            }}
            className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-bold whitespace-nowrap transition-colors duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.98] ${
              active === p.value ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-surface hover:text-ink'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div
        className={`flex items-center rounded-full border-[1.5px] transition-colors ${
          active === null ? 'border-ink' : 'border-transparent bg-surface'
        }`}
      >
        <input
          type="date"
          aria-label="Start date"
          value={draft.from}
          max={draft.to || undefined}
          onChange={(e) => setDate('from', e.target.value)}
          className={dateInput}
        />
        <ArrowRight className="size-4 shrink-0 text-ink-3" aria-hidden />
        <input
          type="date"
          aria-label="End date"
          value={draft.to}
          min={draft.from || undefined}
          onChange={(e) => setDate('to', e.target.value)}
          className={dateInput}
        />
        {active === null ? (
          <button
            type="button"
            aria-label="Clear custom range"
            onClick={() => {
              onDraft({ from: '', to: '' });
              onChange({ preset: 'all' });
            }}
            className="mr-1 grid size-7 place-items-center rounded-full text-ink-3 hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : (
          <span className="w-2" aria-hidden />
        )}
      </div>
    </div>
  );
}
