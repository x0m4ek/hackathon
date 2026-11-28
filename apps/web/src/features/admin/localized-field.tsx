'use client';

import type { LocalizedText } from '@eventloop/shared';
import { Field, TextArea, TextInput } from './ui/primitives';

/** Two inputs for bilingual content: English required, Slovak optional (falls back to English). */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  required = false,
}: {
  label: string;
  value: LocalizedText;
  onChange: (value: LocalizedText) => void;
  multiline?: boolean;
  required?: boolean;
}) {
  const Input = multiline ? TextArea : TextInput;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={`${label} · EN`}>
        {(id) => (
          <Input
            id={id}
            required={required}
            value={value.en}
            onChange={(e) => onChange({ ...value, en: e.target.value })}
          />
        )}
      </Field>
      <Field label={`${label} · SK`} hint="Optional, falls back to English">
        {(id) => (
          <Input
            id={id}
            value={value.sk}
            onChange={(e) => onChange({ ...value, sk: e.target.value })}
          />
        )}
      </Field>
    </div>
  );
}

export const emptyText = (): LocalizedText => ({ en: '', sk: '' });
