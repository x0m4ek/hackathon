'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '@/lib/api';
import { useAdminApi } from './use-admin-api';
import { Button, ErrorNote, TextArea } from './ui/primitives';

interface ImportResult {
  eventId: string;
  created: number;
  updated: number;
  deleted: number;
}

/** Paste or upload a whole event config — the fastest way to set up the next event. */
export function ImportPanel({ onImported }: { onImported?: (result: ImportResult) => void }) {
  const adminApi = useAdminApi();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);

  const importEvent = useMutation({
    mutationFn: (config: unknown) =>
      adminApi<ImportResult>('/admin/events/import', { method: 'POST', body: config }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries();
      onImported?.(result);
    },
  });

  const submit = () => {
    setParseError(null);
    try {
      importEvent.mutate(JSON.parse(text));
    } catch {
      setParseError('This is not valid JSON.');
    }
  };

  const issues = importEvent.error instanceof ApiError ? importEvent.error : null;

  return (
    <div className="space-y-3">
      <TextArea
        rows={8}
        className="font-mono text-xs"
        placeholder='{ "slug": "my-event", "name": { "en": "…" }, … }'
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer text-sm font-medium text-ink-2 underline-offset-4 hover:underline">
          Upload .json
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setText(await file.text());
            }}
          />
        </label>
        <Button variant="primary" onClick={submit} disabled={!text.trim() || importEvent.isPending}>
          {importEvent.isPending ? 'Importing…' : 'Import event'}
        </Button>
      </div>
      {parseError && <ErrorNote error={new Error(parseError)} />}
      {issues && <ErrorNote error={issues} />}
      {importEvent.data && (
        <p className="rounded-sm bg-ok-soft px-3 py-2 text-sm text-ok">
          Imported: {importEvent.data.created} created, {importEvent.data.updated} updated,{' '}
          {importEvent.data.deleted} removed.
        </p>
      )}
    </div>
  );
}
