'use client';

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { controlClass } from '@/components/ui';

/** Value is a `datetime-local` string ("2026-11-28T18:11") in the event's wall-clock time. */
type Parts = { y: number; m: number; d: number; h: number; min: number };

const pad = (n: number) => String(n).padStart(2, '0');
const parse = (v: string): Parts | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v);
  return m ? { y: +m[1], m: +m[2] - 1, d: +m[3], h: +(m[4] ?? 0), min: +(m[5] ?? 0) } : null;
};
const format = (p: Parts, dateOnly: boolean) =>
  `${p.y}-${pad(p.m + 1)}-${pad(p.d)}` + (dateOnly ? '' : `T${pad(p.h)}:${pad(p.min)}`);
/** Wall-clock parts as a UTC instant, so Intl formatting never shifts them. */
const utc = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(Date.UTC(y, m, d, h, min));

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/**
 * Brand date + time picker replacing `<input type="datetime-local">`: month grid, hour and minute
 * columns. A hidden input keeps `required` and the Field error state working.
 * `mode="date"` replaces `<input type="date">`: value "2026-11-28", no time columns, picking a
 * day closes it. `min`/`max` (same format as the value) grey out days outside the range.
 */
export function DateTimePicker({
  id,
  value,
  onChange,
  required,
  className = '',
  'aria-label': ariaLabel,
  mode = 'datetime',
  min,
  max,
  placeholder,
  triggerClassName,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  'aria-label'?: string;
  mode?: 'datetime' | 'date';
  min?: string;
  max?: string;
  placeholder?: string;
  /** Replaces the default field look (e.g. a compact pill). */
  triggerClassName?: string;
}) {
  const dateOnly = mode === 'date';
  const locale = useLocale();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  // A picked value is set from code, which fires no `input` event, so the surrounding Field would
  // keep showing "required" until some other field was typed into. Announce real changes.
  const shownValue = useRef(value);
  useEffect(() => {
    if (shownValue.current === value) return;
    shownValue.current = value;
    hiddenRef.current?.dispatchEvent(new Event('input', { bubbles: true }));
  }, [value]);
  const popRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number }>();
  const [host, setHost] = useState<Element>();

  const parts = parse(value);
  const today = new Date();
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });

  function show() {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    setHost(triggerRef.current?.closest('dialog') ?? document.body);
    const height = 380;
    const flip = window.innerHeight - r.bottom < height && r.top > window.innerHeight - r.bottom;
    setPos({
      // Clamp into the viewport; on phones the popover spans the screen minus a gutter.
      left: Math.max(
        8,
        Math.min(r.left, window.innerWidth - Math.min(440, window.innerWidth - 16) - 8),
      ),
      ...(flip ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
    });
    setView(parts ? { y: parts.y, m: parts.m } : { y: today.getFullYear(), m: today.getMonth() });
    setOpen(true);
  }

  function emit(next: Parts) {
    onChange(format(next, dateOnly));
    // Lets the surrounding Field re-check validity and clear its error.
    requestAnimationFrame(() =>
      hiddenRef.current?.dispatchEvent(new Event('input', { bubbles: true })),
    );
  }

  const base: Parts = parts ?? {
    y: view.y,
    m: view.m,
    d: today.getDate(),
    h: 9,
    min: 0,
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!popRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Close only the picker, not the modal around it.
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScroll = (e: Event) => {
      if (!popRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  // Keep the selected hour/minute in view when the columns open.
  useEffect(() => {
    if (open)
      popRef.current
        ?.querySelectorAll('[aria-selected="true"]')
        .forEach((el) => el.scrollIntoView({ block: 'center' }));
  }, [open]);

  const label = parts
    ? new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(dateOnly ? {} : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
        timeZone: 'UTC',
      }).format(utc(parts.y, parts.m, parts.d, parts.h, parts.min))
    : (placeholder ?? (dateOnly ? 'Pick a date' : 'Pick date and time'));

  // Monday-first month grid, always 6 weeks so the popover keeps one height across months.
  const first = utc(view.y, view.m, 1);
  const offset = (first.getUTCDay() + 6) % 7;
  const daysIn = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = i - offset + 1;
    return d >= 1 && d <= daysIn ? d : null;
  });
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' }).format(
      utc(2024, 0, 1 + i), // 1 Jan 2024 is a Monday
    ),
  );
  const monthTitle = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(first);
  const step = (dir: 1 | -1) =>
    setView((v) => {
      const m = v.m + dir;
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });
  const minutes =
    parts && !MINUTES.includes(parts.min) ? [...MINUTES, parts.min].sort((a, b) => a - b) : MINUTES;

  const isToday = (d: number) =>
    view.y === today.getFullYear() && view.m === today.getMonth() && d === today.getDate();
  const key = (d: number) => `${view.y}-${pad(view.m + 1)}-${pad(d)}`;
  const outside = (d: number) =>
    (!!min && key(d) < min.slice(0, 10)) || (!!max && key(d) > max.slice(0, 10));
  const isSel = (d: number) => parts?.y === view.y && parts.m === view.m && parts.d === d;

  return (
    <div className={`relative ${className}`}>
      {/* Carries `required` + the id for <label htmlFor> and the Field error state. */}
      <input
        ref={hiddenRef}
        id={id}
        tabIndex={-1}
        aria-hidden
        required={required}
        value={value}
        onChange={() => {}}
        onFocus={() => triggerRef.current?.focus()}
        className="peer pointer-events-none absolute inset-0 opacity-0"
      />
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        className={
          triggerClassName ??
          `flex h-11 cursor-pointer items-center gap-2.5 text-left peer-aria-invalid:border-danger ${controlClass} ${open ? 'border-ink' : ''}`
        }
      >
        <CalendarDays className="size-4 shrink-0 text-ink-3" aria-hidden />
        <span className={`truncate first-letter:uppercase ${parts ? '' : 'text-ink-3'}`}>
          {label}
        </span>
      </button>

      {open &&
        pos &&
        host &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label="Choose date and time"
            style={pos}
            className="select-pop fixed z-[1000] flex w-max max-w-[calc(100vw-16px)] gap-3 rounded-md border-[1.5px] border-line bg-card p-3 text-ink shadow-[0_16px_40px_-12px_rgb(17_20_17/0.3)]"
          >
            <div className="min-w-0 flex-1 sm:w-[17rem] sm:flex-none">
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous month"
                  className="grid size-8 place-items-center rounded-full text-ink-2 hover:bg-surface"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </button>
                <p className="text-sm font-extrabold first-letter:uppercase">{monthTitle}</p>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next month"
                  className="grid size-8 place-items-center rounded-full text-ink-2 hover:bg-surface"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-0.5 text-center">
                {weekdays.map((w, i) => (
                  <span key={i} className="py-1 font-mono text-[11px] font-bold text-ink-3">
                    {w}
                  </span>
                ))}
                {cells.map((d, i) =>
                  d ? (
                    <button
                      key={i}
                      type="button"
                      disabled={outside(d)}
                      onClick={() => {
                        emit({ ...base, y: view.y, m: view.m, d });
                        if (dateOnly) {
                          setOpen(false);
                          triggerRef.current?.focus();
                        }
                      }}
                      aria-pressed={isSel(d)}
                      className={`grid h-9 place-items-center rounded-full text-sm font-semibold tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-30 ${
                        isSel(d)
                          ? 'bg-accent text-on-accent'
                          : isToday(d)
                            ? 'text-accent-ink ring-1 ring-accent ring-inset hover:bg-accent-soft'
                            : 'hover:bg-surface'
                      }`}
                    >
                      {d}
                    </button>
                  ) : (
                    <span key={i} />
                  ),
                )}
              </div>
              <div className="mt-2 flex justify-between border-t border-line pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setView({ y: today.getFullYear(), m: today.getMonth() });
                    emit({
                      ...base,
                      y: today.getFullYear(),
                      m: today.getMonth(),
                      d: today.getDate(),
                    });
                  }}
                  className="rounded-full px-3 py-1.5 text-xs font-bold text-accent-ink hover:bg-accent-soft"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-bg hover:opacity-90"
                >
                  Done
                </button>
              </div>
            </div>

            {!dateOnly && (
              <div className="flex shrink-0 gap-1 border-l border-line pl-2 sm:pl-3">
                {(
                  [
                    ['Hr', HOURS, 'h'],
                    ['Min', minutes, 'min'],
                  ] as const
                ).map(([name, list, field]) => (
                  <div key={name} className="flex w-11 flex-col sm:w-12">
                    <p className="pb-1 text-center font-mono text-[10px] font-bold text-ink-3 uppercase">
                      {name}
                    </p>
                    <div
                      role="listbox"
                      aria-label={field === 'h' ? 'Hour' : 'Minute'}
                      className="h-[17rem] space-y-0.5 overflow-y-auto [scrollbar-width:none]"
                    >
                      {list.map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="option"
                          aria-selected={!!parts && n === base[field]}
                          onClick={() => emit({ ...base, [field]: n })}
                          className={`block h-8 w-full rounded-[8px] text-sm font-semibold tabular-nums transition-colors ${
                            parts && n === base[field]
                              ? 'bg-accent text-on-accent'
                              : 'hover:bg-surface'
                          }`}
                        >
                          {pad(n)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>,
          host,
        )}
    </div>
  );
}
