'use client';

import { ChevronDown, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { controlClass, iconButtonClass } from '@/components/ui';
import { countryName, countryOptions, flagEmoji, matchesCountry } from '@/lib/country';

/**
 * Searchable country picker (combobox): type to filter by name in the page language,
 * arrows + Enter to pick, Escape to close. Value is an ISO alpha-2 code or null.
 */
export function CountrySelect({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: string | null;
  onChange: (code: string | null) => void;
}) {
  const t = useTranslations('account');
  const locale = useLocale();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const all = useMemo(() => countryOptions(locale), [locale]);
  const options = useMemo(() => all.filter((o) => matchesCountry(o, query)), [all, query]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const choose = (code: string) => {
    onChange(code);
    setOpen(false);
    setQuery('');
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () =>
        open ? setActive((i) => Math.min(i + 1, options.length - 1)) : setOpen(true),
      ArrowUp: () => setActive((i) => Math.max(i - 1, 0)),
      Enter: () => open && options[active] && choose(options[active].code),
      Escape: () => {
        setOpen(false);
        setQuery('');
      },
    };
    if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    }
  };

  const display = value ? `${flagEmoji(value)}  ${countryName(value, locale)}` : '';

  return (
    <div ref={root} className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder={value ? display : t('countryPlaceholder')}
        value={open ? query : display}
        onFocus={() => {
          setOpen(true);
          setActive(Math.max(0, value ? options.findIndex((o) => o.code === value) : 0));
        }}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKey}
        onBlur={() => {
          setOpen(false);
          setQuery('');
        }}
        className={`h-11 pr-20 ${controlClass} ${open ? 'border-ink' : ''}`}
      />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={t('clearCountry')}
            className={`${iconButtonClass} size-9`}
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
        <ChevronDown
          className={`pointer-events-none mr-2.5 size-4 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </div>
      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-label={t('country')}
          className="select-pop absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-sm border-[1.5px] border-line bg-card p-1.5 text-[15px] font-medium shadow-[0_16px_40px_-12px_rgb(17_20_17/0.3)]"
        >
          {options.length === 0 && <li className="px-2.5 py-2 text-ink-3">{t('noCountry')}</li>}
          {options.map((o, i) => (
            <li
              key={o.code}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.code === value}
              onPointerEnter={() => setActive(i)}
              // mousedown, not click: keeps focus in the input until the pick is made.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(o.code);
              }}
              className={`flex min-h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 ${i === active ? 'bg-surface' : ''} ${o.code === value ? 'font-bold' : ''}`}
            >
              <span aria-hidden className="text-lg leading-none">
                {flagEmoji(o.code)}
              </span>
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
