'use client';

import { NAME_MAX_LENGTH } from '@eventloop/shared';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { controlClass, labelClass } from '@/components/ui';
import { isValidName, NAME_COUNTER_FROM } from '@/lib/name';

/**
 * First/last name input: length cap with a counter near the limit, and the API's character rule
 * checked as you type. An invalid value blocks the form (custom validity) and shows the reason
 * inline; `serverError` shows what the API said about this field.
 */
export function NameField({
  label,
  name,
  defaultValue = '',
  onChange,
  required,
  autoComplete,
  serverError,
}: {
  label: string;
  name?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  autoComplete?: string;
  serverError?: string;
}) {
  const t = useTranslations('account');
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue);
  const invalid = !isValidName(value);
  const error = invalid ? t('errors.nameChars') : serverError;

  useEffect(() => {
    ref.current?.setCustomValidity(invalid ? t('errors.nameChars') : '');
  }, [invalid, t]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
        {value.length >= NAME_COUNTER_FROM && (
          <span className="font-mono text-[11px] font-bold text-ink-3 tabular-nums">
            {value.length}/{NAME_MAX_LENGTH}
          </span>
        )}
      </div>
      <input
        ref={ref}
        id={id}
        name={name}
        value={value}
        required={required}
        maxLength={NAME_MAX_LENGTH}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        // The message is already inline; skip the browser bubble.
        onInvalid={(e) => invalid && e.preventDefault()}
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e.target.value);
        }}
        className={`h-11 ${controlClass}`}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[13px] font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
