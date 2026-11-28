'use client';

import {
  EMAIL_KINDS,
  EVENT_EMAIL_KINDS,
  type EmailDraft,
  type EmailKind,
  type LocalizedText,
  type SendResult,
} from '@eventloop/shared';
import { RotateCcw, Send, TestTube2 } from 'lucide-react';
import { type FocusEvent, type FormEvent, type ReactNode, useRef, useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { emptyText, LocalizedField } from '../localized-field';
import { Button, ErrorNote, Field, FieldLabel } from '../ui/primitives';
import { Select } from '../ui/select';
import { Skeleton } from '../ui/skeleton';
import { useToast } from '../ui/toast';
import { describeSendResult, insertAt, PLACEHOLDERS } from './draft-text';
import {
  useAdminEvents,
  useDebounced,
  useEmailPreview,
  useEmailTemplate,
  useSendEmail,
} from './use-email';

const KIND_LABELS: Record<EmailKind, string> = {
  invitation: 'Invitation',
  reminder: 'Reminder',
  thanks: 'Thank you',
  custom: 'Custom message',
};

type Text = { subject: LocalizedText; body: LocalizedText };
type Target = {
  field: keyof Text;
  locale: 'en' | 'sk';
  el: HTMLInputElement | HTMLTextAreaElement;
};

/**
 * Write an email from a kind's default template, with a live preview. `eventId` pins the event
 * (event page); without it, event kinds get an event picker. `send` does the real send.
 */
export function EmailComposer({
  eventId: fixedEventId,
  defaultKind = 'custom',
  previewUserId,
  sendLabel,
  canSend = true,
  send,
  extra,
}: {
  eventId?: string;
  defaultKind?: EmailKind;
  previewUserId?: string;
  sendLabel: string;
  canSend?: boolean;
  /** Resolves to the result, or null when the admin cancelled (e.g. a confirm). */
  send: (draft: EmailDraft) => Promise<SendResult | null>;
  /** Rendered above the form (e.g. the audience picker). */
  extra?: ReactNode;
}) {
  const localize = useLocalize();
  const toast = useToast();
  const sendEmail = useSendEmail();
  const form = useRef<HTMLFormElement>(null);
  const target = useRef<Target | null>(null);
  const [kind, setKind] = useState<EmailKind>(defaultKind);
  const [pickedEvent, setPickedEvent] = useState<string | null>(null);
  // null until the admin types; until then the text follows the kind's template.
  const [edits, setEdits] = useState<Text | null>(null);
  const [lang, setLang] = useState<'auto' | 'en' | 'sk'>('auto');
  const [busy, setBusy] = useState<'test' | 'send' | null>(null);
  const [error, setError] = useState<unknown>(null);

  const isEventKind = EVENT_EMAIL_KINDS.includes(kind);
  const eventId = fixedEventId ?? (isEventKind ? pickedEvent : null);
  const ready = !isEventKind || eventId !== null;
  const events = useAdminEvents();
  const template = useEmailTemplate(kind, eventId, ready);
  const text: Text = edits ?? template.data ?? { subject: emptyText(), body: emptyText() };
  const draft: EmailDraft | null =
    ready && text.subject.en.trim() && text.body.en.trim()
      ? { kind, eventId, ...text, locale: lang === 'auto' ? null : lang }
      : null;
  const previewDraft = useDebounced(JSON.stringify(draft), 400);
  const preview = useEmailPreview(JSON.parse(previewDraft) as EmailDraft | null, previewUserId);

  const edit = (field: keyof Text) => (value: LocalizedText) =>
    setEdits({ ...text, [field]: value });

  // Remember the last focused subject/body input so the chips know where to insert.
  const track = (field: keyof Text, e: FocusEvent<HTMLDivElement>) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
    const index = [...e.currentTarget.querySelectorAll('input,textarea')].indexOf(el);
    target.current = { field, locale: index === 1 ? 'sk' : 'en', el };
  };

  function insert(name: string) {
    const t = target.current;
    const field = t?.field ?? 'body';
    const locale = t?.locale ?? 'en';
    const current = text[field][locale];
    const start = t?.el.selectionStart ?? current.length;
    const end = t?.el.selectionEnd ?? current.length;
    const next = insertAt(current, start, end, `{{${name}}}`);
    setEdits({ ...text, [field]: { ...text[field], [locale]: next.text } });
    requestAnimationFrame(() => {
      t?.el.focus();
      t?.el.setSelectionRange(next.caret, next.caret);
    });
  }

  async function run(which: 'test' | 'send') {
    if (!form.current?.reportValidity() || !draft) return;
    setBusy(which);
    setError(null);
    try {
      if (which === 'test') {
        await sendEmail('/admin/email/test', { draft });
        toast.success('Test sent to your inbox');
      } else {
        const result = await send(draft);
        if (result) toast.success(describeSendResult(result));
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run('send');
  };

  return (
    <div className="space-y-5">
      {extra}
      <div className="grid gap-6">
        <form ref={form} onSubmit={submit} className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Kind" tip="Each kind starts from its own default text.">
              {(id) => (
                <Select
                  id={id}
                  value={kind}
                  onChange={(k) => {
                    setKind(k);
                    setEdits(null);
                  }}
                  options={EMAIL_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
                />
              )}
            </Field>
            <Field
              label="Language"
              tip="Auto sends each person the version in their own language. English or Slovak sends that version to everyone."
            >
              {(id) => (
                <Select
                  id={id}
                  value={lang}
                  onChange={setLang}
                  options={[
                    { value: 'auto', label: 'Auto (each person’s language)' },
                    { value: 'en', label: 'English' },
                    { value: 'sk', label: 'Slovak' },
                  ]}
                />
              )}
            </Field>
            {!fixedEventId && isEventKind && (
              <Field label="Event">
                {(id) => (
                  <Select
                    id={id}
                    value={pickedEvent ?? ''}
                    placeholder={events.isPending ? 'Loading…' : 'Pick an event'}
                    onChange={(v) => {
                      setPickedEvent(v);
                      setEdits(null);
                    }}
                    options={(events.data ?? []).map((e) => ({
                      value: e.id,
                      label: localize(e.name),
                    }))}
                  />
                )}
              </Field>
            )}
          </div>

          {!ready ? (
            <p className="text-sm font-medium text-ink-3">Pick an event to load the template.</p>
          ) : template.isPending && !edits ? (
            <Skeleton className="h-64 rounded-md" />
          ) : (
            <>
              <ErrorNote error={template.error} />
              <div onFocus={(e) => track('subject', e)}>
                <LocalizedField
                  label="Subject"
                  value={text.subject}
                  onChange={edit('subject')}
                  required
                />
              </div>
              <div onFocus={(e) => track('body', e)}>
                <LocalizedField
                  label="Body"
                  value={text.body}
                  onChange={edit('body')}
                  multiline
                  rows={7}
                  required
                  tip="Plain text. Leave a blank line between paragraphs."
                />
              </div>
              <div className="space-y-2">
                <FieldLabel
                  label="Insert"
                  tip="Filled in per recipient. Inserted where the cursor is."
                />
                <div className="flex flex-wrap gap-1.5">
                  {PLACEHOLDERS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      // Keep focus (and the caret) in the field being edited.
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insert(p)}
                      className="h-8 rounded-full border-[1.5px] border-line bg-surface px-3 font-mono text-xs font-bold text-ink-2 transition-colors hover:border-ink hover:text-ink"
                    >
                      {`{{${p}}}`}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <ErrorNote error={error} />
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
            <Button
              type="submit"
              variant="primary"
              loading={busy === 'send'}
              disabled={!draft || !canSend || busy !== null}
            >
              <Send className="size-4" aria-hidden /> {sendLabel}
            </Button>
            <Button
              onClick={() => void run('test')}
              loading={busy === 'test'}
              disabled={!draft || busy !== null}
            >
              <TestTube2 className="size-4" aria-hidden /> Send test to me
            </Button>
            {edits && (
              <Button variant="ghost" onClick={() => setEdits(null)}>
                <RotateCcw className="size-4" aria-hidden /> Reset to template
              </Button>
            )}
          </div>
        </form>

        <section aria-label="Preview" className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <FieldLabel
              label="Preview"
              tip={
                previewUserId
                  ? 'As this person will get it, in their language.'
                  : 'With sample data, in English.'
              }
            />
            {preview.isFetching && (
              <span className="text-xs font-semibold text-ink-3">Updating…</span>
            )}
          </div>
          {preview.data ? (
            <div className="overflow-hidden rounded-md border-[1.5px] border-line bg-surface">
              <p className="truncate border-b border-line bg-card px-4 py-2.5 text-sm font-bold">
                {preview.data.subject}
              </p>
              <iframe
                title="Email preview"
                sandbox=""
                srcDoc={preview.data.html}
                className="block h-[640px] w-full bg-white"
              />
            </div>
          ) : preview.error ? (
            <ErrorNote error={preview.error} />
          ) : (
            <div className="grid h-[600px] place-items-center rounded-md border-[1.5px] border-dashed border-line px-6 text-center text-sm font-medium text-ink-3">
              {draft ? 'Rendering…' : 'Fill in the subject and body to see the email.'}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
