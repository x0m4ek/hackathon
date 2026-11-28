'use client';

import type { LucideIcon } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { imageSrc } from '@/lib/image-url';

export interface Column<T> {
  key: string;
  header: string;
  icon?: LucideIcon;
  align?: 'left' | 'right';
  /** Applied to the header and every cell of the column. */
  className?: string;
  cell: (row: T) => ReactNode;
}

/**
 * The one admin table: icon headers, hover rows, optional whole-row click, a per-row actions
 * slot and a count footer. Pages describe columns; the look lives here.
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  onRowClick,
  rowMuted,
  actions,
  footer,
}: {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  rowMuted?: (row: T) => boolean;
  actions?: (row: T) => ReactNode;
  /** Left side of the footer, e.g. "12 sessions". */
  footer?: ReactNode;
}) {
  const align = (c: Column<T>) => (c.align === 'right' ? 'text-right' : 'text-left');
  const [lead, ...rest] = columns;
  const click = (row: T) =>
    onRowClick
      ? (e: MouseEvent) => {
          if (!(e.target as HTMLElement).closest('a,button,input')) onRowClick(row);
        }
      : undefined;
  return (
    <div className="overflow-hidden rounded-md border-[1.5px] border-line bg-card">
      {/* Phones: each row becomes a card — lead cell on top, the rest as label/value pairs. */}
      <ul className="divide-y divide-line md:hidden" aria-label={label}>
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            onClick={click(row)}
            className={`space-y-3 p-4 transition-colors active:bg-accent-soft/40 ${
              onRowClick ? 'cursor-pointer' : ''
            } ${rowMuted?.(row) ? 'opacity-70' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">{lead.cell(row)}</div>
              {actions && <div className="-mt-1 -mr-2 flex shrink-0">{actions(row)}</div>}
            </div>
            {rest.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                {rest.map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.06em] text-ink-3 uppercase">
                      {c.icon && <c.icon className="size-3" aria-hidden />}
                      {c.header}
                    </dt>
                    <dd className="mt-0.5 min-w-0 truncate">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] border-collapse text-sm" aria-label={label}>
          <thead className="bg-surface/70">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={`border-b border-line px-4 py-3 font-mono text-[11px] font-bold tracking-[0.06em] whitespace-nowrap text-ink-3 uppercase ${align(c)} ${c.className ?? ''}`}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 ${c.align === 'right' ? 'flex-row-reverse' : ''}`}
                  >
                    {c.icon && <c.icon className="size-3.5" aria-hidden />}
                    {c.header}
                  </span>
                </th>
              ))}
              {actions && (
                <th scope="col" className="w-px border-b border-line px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={click(row)}
                className={`group transition-colors duration-[120ms] hover:bg-accent-soft/40 ${
                  onRowClick ? 'cursor-pointer' : ''
                } ${rowMuted?.(row) ? 'text-ink-3 opacity-70' : ''}`}
              >
                {columns.map((c, i) => (
                  <td
                    key={c.key}
                    className={`relative border-b border-line px-4 py-3 align-middle group-last:border-b-0 ${align(c)} ${c.className ?? ''}`}
                  >
                    {/* Green edge on the hovered row. */}
                    {i === 0 && (
                      <span
                        aria-hidden
                        className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-accent opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    )}
                    {c.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="border-b border-line px-3 py-3 group-last:border-b-0">
                    <div className="flex justify-end gap-0.5 opacity-70 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      {actions(row)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {footer && (
        <div className="border-t border-line bg-surface/50 px-4 py-2.5 font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase">
          {footer}
        </div>
      )}
    </div>
  );
}

/** Lead cell: picture (avatar, icon tile, thumbnail) + title + subtitle. */
export function MediaCell({
  media,
  title,
  subtitle,
  strike = false,
}: {
  media?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  strike?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {media}
      <div className="min-w-0">
        <p className={`truncate font-bold text-ink ${strike ? 'line-through' : ''}`}>{title}</p>
        {subtitle && <div className="truncate text-xs text-ink-3">{subtitle}</div>}
      </div>
    </div>
  );
}

export function Avatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  if (photoUrl)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- uploaded speaker photo
      <img
        src={imageSrc(photoUrl)}
        alt=""
        className="size-10 shrink-0 rounded-full bg-surface object-cover ring-2 ring-card"
      />
    );
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-extrabold text-accent-ink"
    >
      {initials}
    </span>
  );
}

export function IconTile({ icon: Icon, color }: { icon: LucideIcon; color?: string }) {
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent-ink"
      style={color ? { background: `color-mix(in srgb, ${color} 16%, white)`, color } : undefined}
    >
      <Icon className="size-[18px]" />
    </span>
  );
}

export function Thumb({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- uploaded or stock cover
    <img src={src} alt="" className="h-10 w-14 shrink-0 rounded-[10px] bg-surface object-cover" />
  );
}

const BADGE = {
  neutral: 'bg-surface text-ink-2',
  accent: 'bg-accent-soft text-accent-ink',
  danger: 'bg-danger-soft text-danger',
  ink: 'bg-ink text-bg',
  muted: 'bg-surface text-ink-3',
};

export function Badge({
  tone = 'neutral',
  icon: Icon,
  children,
}: {
  tone?: keyof typeof BADGE;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.06em] whitespace-nowrap uppercase ${BADGE[tone]}`}
    >
      {Icon && <Icon className="size-3" aria-hidden />}
      {children}
    </span>
  );
}

/** Number with a small icon, for counts like stars or attendees. */
export function Stat({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-ink-2 tabular-nums">
      <Icon className="size-4 text-ink-3" aria-hidden />
      {children}
    </span>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  tone = 'default',
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid size-9 place-items-center rounded-full transition-colors duration-[120ms] ${
        tone === 'danger'
          ? 'text-ink-3 hover:bg-danger-soft hover:text-danger'
          : 'text-ink-3 hover:bg-surface-2 hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}
