'use client';

import type { LocalizedText } from '@eventloop/shared';
import { Field, TextArea, TextInput } from './ui/primitives';

/** Two inputs for bilingual content: English required, Slovak optional (falls back to English). */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  rows,
  required = false,
  tip,
}: {
  label: string;
  value: LocalizedText;
  onChange: (value: LocalizedText) => void;
  multiline?: boolean;
  /** Textarea height when `multiline`. */
  rows?: number;
  required?: boolean;
  tip?: string;
}) {
  const Input = multiline ? TextArea : TextInput;
  const field = (locale: 'en' | 'sk', name: string, flag: string) => (
    <Field
      label={`${label} · ${locale.toUpperCase()}`}
      hint={locale === 'sk' ? 'Optional, falls back to English' : undefined}
      tip={locale === 'en' ? tip : 'Slovak translation. Leave empty to show the English text.'}
    >
      {(id) => (
        <div className="relative">
          {/* Tinted flag segment with a divider, like an input addon. */}
          <span
            className={`pointer-events-none absolute inset-y-[1.5px] left-[1.5px] flex w-11 justify-center rounded-l-[calc(var(--radius-sm)-1.5px)] border-r border-field bg-surface ${
              multiline ? 'items-start pt-3' : 'items-center'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
            <img
              src={`/flags/${flag}.svg`}
              alt={name}
              title={name}
              className="size-5 rounded-full ring-1 ring-black/10"
            />
          </span>
          <Input
            id={id}
            required={locale === 'en' && required}
            {...(multiline && rows ? { rows } : {})}
            value={value[locale]}
            onChange={(e) => onChange({ ...value, [locale]: e.target.value })}
            className="pl-14"
          />
        </div>
      )}
    </Field>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {field('en', 'English', 'gb')}
      {field('sk', 'Slovak', 'sk')}
    </div>
  );
}

export const emptyText = (): LocalizedText => ({ en: '', sk: '' });
