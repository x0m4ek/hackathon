'use client';

import { Check, ChevronDown } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { controlClass } from '@/components/ui';

export type SelectOption<T extends string> = { value: T; label: ReactNode; disabled?: boolean };

const MAX_LIST_HEIGHT = 288;

/**
 * Brand dropdown instead of the native <select>: a button plus a listbox in a fixed layer
 * (so side panels with overflow don't clip it). Keyboard: arrows, Home/End, Enter/Space,
 * Escape, Tab, and first-letter typeahead.
 */
export function Select<T extends string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  className = '',
  triggerClassName,
  size = 'md',
  disabled,
  'aria-label': ariaLabel,
  icon,
}: {
  id?: string;
  value: T | '';
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  placeholder?: ReactNode;
  className?: string;
  /** Replaces the default field look (e.g. the ghost event switcher). */
  triggerClassName?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  'aria-label'?: string;
  /** Replaces the chevron; null hides it. */
  icon?: ReactNode;
}) {
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [host, setHost] = useState<Element>();
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number }>();

  const selected = options.find((o) => o.value === value);
  const enabled = (i: number) => !!options[i] && !options[i].disabled;

  function step(from: number, dir: 1 | -1) {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (enabled(i)) return i;
    return from;
  }

  function show() {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    setHost(triggerRef.current?.closest('dialog') ?? document.body);
    const below = window.innerHeight - r.bottom;
    const flip = below < Math.min(MAX_LIST_HEIGHT, options.length * 40 + 12) && r.top > below;
    setPos({
      left: r.left,
      width: r.width,
      ...(flip ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
    });
    const current = options.findIndex((o) => o.value === value);
    setActive(enabled(current) ? current : step(-1, 1));
    setOpen(true);
  }

  function close(refocus = true) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function choose(i: number) {
    if (!enabled(i)) return;
    if (options[i].value !== value) onChange(options[i].value);
    close();
  }

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!listRef.current?.contains(t) && !triggerRef.current?.contains(t)) close(false);
    };
    // Any outer scroll or resize would detach the fixed list from its trigger.
    const onMove = (e: Event) => {
      if (e.target !== listRef.current) close(false);
    };
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);

  useEffect(() => {
    if (open && active >= 0)
      listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function onTriggerKey(e: KeyboardEvent) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      show();
    }
  }

  function onListKey(e: KeyboardEvent) {
    const keys: Record<string, () => void> = {
      ArrowDown: () => setActive((i) => step(i, 1)),
      ArrowUp: () => setActive((i) => step(i, -1)),
      Home: () => setActive(step(-1, 1)),
      End: () => setActive(step(options.length, -1)),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => close(),
      Tab: () => close(),
    };
    if (keys[e.key]) {
      if (e.key !== 'Tab') e.preventDefault();
      keys[e.key]();
      return;
    }
    if (e.key.length === 1) {
      const ch = e.key.toLowerCase();
      const n = options.length;
      for (let k = 1; k <= n; k++) {
        const i = (active + k) % n;
        const text = options[i].label?.toString().toLowerCase() ?? options[i].value;
        if (enabled(i) && text.startsWith(ch)) return setActive(i);
      }
    }
  }

  const height = size === 'sm' ? 'h-8 text-xs' : 'h-11';

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={onTriggerKey}
        className={
          triggerClassName ??
          `flex cursor-pointer items-center gap-2 pr-10 text-left ${height} ${controlClass} ${open ? 'border-ink' : ''}`
        }
      >
        <span className={`min-w-0 flex-1 truncate ${selected ? '' : 'text-ink-3'}`}>
          {selected?.label ?? placeholder}
        </span>
        {icon !== undefined ? (
          icon
        ) : (
          <ChevronDown
            className={`pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        )}
      </button>

      {open &&
        pos &&
        host &&
        // Portal: a blurred/transformed ancestor would make `fixed` relative to it. Inside a modal
        // <dialog> stay in the dialog, or the list would sit under the top layer.
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            onKeyDown={onListKey}
            style={{
              ...pos,
              minWidth: Math.max(pos.width, 180),
              width: 'max-content',
              maxWidth: 'calc(100vw - 32px)',
              maxHeight: MAX_LIST_HEIGHT,
            }}
            className="select-pop fixed z-[1000] overflow-y-auto rounded-sm border-[1.5px] border-line bg-card p-1.5 text-[15px] font-medium text-ink shadow-[0_16px_40px_-12px_rgb(17_20_17/0.3)] outline-none"
          >
            {options.map((o, i) => {
              const isSelected = o.value === value;
              return (
                <li
                  key={o.value}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={o.disabled || undefined}
                  onPointerEnter={() => enabled(i) && setActive(i)}
                  onClick={() => choose(i)}
                  className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1.5 ${
                    o.disabled ? 'cursor-default text-ink-3' : ''
                  } ${i === active ? 'bg-surface' : ''} ${isSelected ? 'font-bold' : ''}`}
                >
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {isSelected && <Check className="size-4 shrink-0 text-accent-ink" aria-hidden />}
                </li>
              );
            })}
          </ul>,
          host,
        )}
    </div>
  );
}
