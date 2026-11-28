'use client';

import {
  type EmailAudience,
  type EmailAutomation,
  type EmailAutomationInput,
  type EmailTrigger,
} from '@eventloop/shared';
import {
  Check,
  Clock,
  Hourglass,
  PartyPopper,
  Plus,
  Trash2,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { LocalizedField } from '../localized-field';
import { useAdminEvent } from '../shell/admin-event-context';
import { useConfirm } from '../ui/confirm';
import { EmptyState } from '../ui/empty-state';
import { PageHeader } from '../ui/page-header';
import { chipClass } from '@/components/ui';
import { Button, Card, ErrorNote, Field, FieldLabel, TextInput } from '../ui/primitives';
import { Select } from '../ui/select';
import { Skeleton } from '../ui/skeleton';
import { useToast } from '../ui/toast';
import { useAutomations, useSaveAutomation } from './use-email';

const TRIGGERS: Record<EmailTrigger, { label: string; icon: LucideIcon }> = {
  before_start: { label: 'Before it starts', icon: Hourglass },
  at_start: { label: 'When it starts', icon: Clock },
  after_end: { label: 'After it ends', icon: PartyPopper },
};

const AUDIENCES: Record<EmailAudience, string> = {
  favorites: 'Saved it (favorites)',
  going: 'Said “I’m going”',
  attended: 'Checked in (scanned the QR)',
};

/** Starting points for the "Add" buttons. */
const PRESETS: Record<EmailTrigger, EmailAutomationInput> = {
  before_start: {
    trigger: 'before_start',
    offsetMinutes: 120,
    audiences: ['favorites'],
    enabled: true,
    subject: { en: '{{eventName}} starts in 2 hours', sk: '{{eventName}} začína o 2 hodiny' },
    body: {
      en: 'Hi {{firstName}},\n\n{{eventName}} starts soon at {{eventVenue}}. The live agenda and the venue map are ready for you.',
      sk: 'Ahoj {{firstName}},\n\n{{eventName}} čoskoro začína v {{eventVenue}}. Živý program a mapa sú pripravené.',
    },
  },
  at_start: {
    trigger: 'at_start',
    offsetMinutes: 0,
    audiences: ['favorites'],
    enabled: true,
    subject: { en: '{{eventName}} has started', sk: '{{eventName}} práve začalo' },
    body: {
      en: 'Hi {{firstName}},\n\n{{eventName}} is live now. Open the agenda to see what’s on and where.',
      sk: 'Ahoj {{firstName}},\n\n{{eventName}} práve beží. Otvor program a pozri, čo sa deje a kde.',
    },
  },
  after_end: {
    trigger: 'after_end',
    offsetMinutes: 60,
    audiences: ['attended'],
    enabled: true,
    subject: { en: 'Thanks for coming to {{eventName}}', sk: 'Ďakujeme za účasť na {{eventName}}' },
    body: {
      en: 'Hi {{firstName}},\n\nThank you for being part of {{eventName}}. Slides, photos and what comes next are on the event page.',
      sk: 'Ahoj {{firstName}},\n\nďakujeme, že si bol(a) súčasťou {{eventName}}. Prezentácie, fotky a ďalšie novinky nájdeš na stránke.',
    },
  },
};

/** Emails the clock sends for this event: before the start, at the start, after the end. */
export function AutomationsPage() {
  const { event } = useAdminEvent();
  const list = useAutomations(event.id);
  const [draft, setDraft] = useState<EmailAutomationInput | null>(null);

  const add = (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(PRESETS) as EmailTrigger[]).map((t) => {
        const Icon = TRIGGERS[t].icon;
        return (
          <Button key={t} size="sm" onClick={() => setDraft(PRESETS[t])}>
            <Plus className="size-4" aria-hidden /> <Icon className="size-4" aria-hidden />
            {TRIGGERS[t].label}
          </Button>
        );
      })}
    </div>
  );

  return (
    <>
      <PageHeader
        title="Automations"
        description="Emails that go out on their own, once per person: before the event, when it starts and after it ends. Reminders reach people with reminders on, the thank-you those who agreed to organizer emails."
      />
      <div className="space-y-5">
        {add}
        {draft && (
          <AutomationCard
            key="new"
            initial={draft}
            onDone={() => setDraft(null)}
            timeZone={event.timezone}
          />
        )}
        {list.isPending ? (
          <Skeleton className="h-40 rounded-md" />
        ) : !list.data ? (
          <ErrorNote error={list.error} />
        ) : list.data.length === 0 && !draft ? (
          <Card>
            <EmptyState
              icon={Zap}
              title="No automations yet."
              body="Add one above, e.g. a reminder 2 hours before the start."
            />
          </Card>
        ) : (
          list.data.map((a) => (
            <AutomationCard key={a.id} automation={a} initial={a} timeZone={event.timezone} />
          ))
        )}
      </div>
    </>
  );
}

function AutomationCard({
  automation,
  initial,
  timeZone,
  onDone,
}: {
  automation?: EmailAutomation;
  initial: EmailAutomationInput;
  timeZone: string;
  onDone?: () => void;
}) {
  const { event } = useAdminEvent();
  const save = useSaveAutomation(event.id);
  const confirm = useConfirm();
  const toast = useToast();
  const locale = useLocale();
  const [value, setValue] = useState<EmailAutomationInput>(() => pick(initial));
  const [busy, setBusy] = useState(false);
  // Real time on purpose: the job ignores the simulated event clock.
  const [mountedAt] = useState(() => Date.now());
  const [error, setError] = useState<unknown>(null);
  const set = <K extends keyof EmailAutomationInput>(k: K, v: EmailAutomationInput[K]) =>
    setValue((s) => ({ ...s, [k]: v }));
  const Icon = TRIGGERS[value.trigger].icon;
  const hours = value.offsetMinutes / 60;

  async function run(input: EmailAutomationInput | null) {
    setBusy(true);
    setError(null);
    try {
      await save(automation?.id ?? null, input);
      toast.success(input ? 'Automation saved' : 'Automation deleted');
      onDone?.();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.audiences.length) void run(value);
  };

  async function remove() {
    if (!automation) return onDone?.();
    const ok = await confirm({
      title: 'Delete this automation?',
      body: 'Emails it already sent stay in the log.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (ok) void run(null);
  }

  const when = automation
    ? new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone,
      }).format(Date.parse(automation.fireAt))
    : null;
  const past = automation ? Date.parse(automation.fireAt) < mountedAt : false;

  return (
    <Card>
      <form onSubmit={submit} className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent-ink">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-bold text-ink">{summary(value)}</p>
              <p className="text-[13px] font-medium text-ink-3">
                {automation
                  ? `${past ? 'Fired' : 'Fires'} ${when} · ${automation.sent} sent`
                  : 'Not saved yet'}
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-bold text-ink">
            <input
              type="checkbox"
              role="switch"
              checked={value.enabled}
              onChange={(e) => set('enabled', e.target.checked)}
              className="size-5 accent-accent"
            />
            Enabled
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="When">
            {(id) => (
              <Select
                id={id}
                value={value.trigger}
                onChange={(t) => set('trigger', t)}
                options={(Object.keys(TRIGGERS) as EmailTrigger[]).map((t) => ({
                  value: t,
                  label: TRIGGERS[t].label,
                }))}
              />
            )}
          </Field>
          {value.trigger !== 'at_start' && (
            <Field
              label={value.trigger === 'before_start' ? 'Hours before' : 'Hours after'}
              tip="Decimals work, e.g. 0.5 for 30 minutes."
            >
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={0}
                  max={336}
                  step={0.25}
                  required
                  value={hours}
                  onChange={(e) =>
                    set('offsetMinutes', Math.round(Number(e.target.value || 0) * 60))
                  }
                />
              )}
            </Field>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend>
            <FieldLabel
              label="Send to"
              tip="Pick one or more groups; someone in several gets it once. Only people who allowed this kind of email get it."
            />
          </legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(AUDIENCES) as EmailAudience[]).map((a) => {
              const on = value.audiences.includes(a);
              return (
                <label
                  key={a}
                  className={`cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${chipClass(on)}`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() =>
                      set(
                        'audiences',
                        on ? value.audiences.filter((x) => x !== a) : [...value.audiences, a],
                      )
                    }
                  />
                  {on && <Check className="size-3.5" aria-hidden />}
                  {AUDIENCES[a]}
                </label>
              );
            })}
          </div>
          {value.audiences.length === 0 && (
            <p className="text-[13px] font-semibold text-danger" role="alert">
              Pick at least one group.
            </p>
          )}
        </fieldset>

        <LocalizedField
          label="Subject"
          value={value.subject}
          onChange={(v) => set('subject', v)}
          required
        />
        <LocalizedField
          label="Body"
          value={value.body}
          onChange={(v) => set('body', v)}
          multiline
          rows={5}
          required
          tip="Plain text, blank line between paragraphs. Placeholders like {{firstName}} and {{eventName}} are filled per person."
        />

        <ErrorNote error={error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? 'Saving…' : automation ? 'Save' : 'Create automation'}
          </Button>
          <Button
            variant={automation ? 'danger' : 'ghost'}
            disabled={busy}
            onClick={() => void remove()}
          >
            {automation ? (
              <Trash2 className="size-4" aria-hidden />
            ) : (
              <X className="size-4" aria-hidden />
            )}{' '}
            {automation ? 'Delete' : 'Cancel'}
          </Button>
        </div>
      </form>
    </Card>
  );
}

const pick = ({
  trigger,
  offsetMinutes,
  audiences,
  subject,
  body,
  enabled,
}: EmailAutomationInput): EmailAutomationInput => ({
  trigger,
  offsetMinutes,
  audiences,
  subject,
  body,
  enabled,
});

function summary(a: EmailAutomationInput): string {
  const h = a.offsetMinutes / 60;
  const span = h < 1 ? `${a.offsetMinutes} min` : `${Number(h.toFixed(2))} h`;
  const when =
    a.trigger === 'at_start'
      ? 'When the event starts'
      : a.trigger === 'before_start'
        ? `${span} before the start`
        : `${span} after the end`;
  return `${when} → ${a.audiences.map((g) => AUDIENCES[g].split(' (')[0]).join(', ') || '…'}`;
}
