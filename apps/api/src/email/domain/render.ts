import type { EmailKind, Locale, LocalizedText } from '@eventloop/shared';
import { localize } from '@eventloop/shared';

export interface EmailEventInfo {
  slug: string;
  name: LocalizedText;
  startsAt: Date;
  timezone: string;
  venueName: string;
  coverUrl: string | null;
}

export interface RenderInput {
  kind: EmailKind;
  subject: LocalizedText;
  body: LocalizedText;
  locale: Locale;
  firstName: string;
  event: EmailEventInfo | null;
  /** First WEB_ORIGIN, without a trailing slash. */
  webOrigin: string;
  unsubscribeUrl: string | null;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

const COPY = {
  en: {
    open: 'Open the event',
    why: {
      reminder: 'You get this because you saved this event as a favorite with reminders on.',
      other: 'You get this because you agreed to news and invitations from LinkUp organizers.',
    },
    unsubscribe: 'Unsubscribe',
  },
  sk: {
    open: 'Otvoriť podujatie',
    why: {
      reminder: 'Tento e-mail dostávaš, lebo máš podujatie v obľúbených a zapnuté pripomienky.',
      other:
        'Tento e-mail dostávaš, lebo si súhlasil(a) so správami a pozvánkami od organizátorov LinkUp.',
    },
    unsubscribe: 'Odhlásiť sa',
  },
} as const;

export function formatEventDate(startsAt: Date, timezone: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'sk' ? 'sk-SK' : 'en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: timezone,
  }).format(startsAt);
}

export const eventLink = (webOrigin: string, locale: Locale, slug: string) =>
  `${webOrigin}/${locale}/e/${encodeURIComponent(slug)}`;

/** Fills the placeholders, then builds the branded HTML (user text escaped) and the plain-text part. */
export function renderEmail(input: RenderInput): RenderedEmail {
  const { locale, event } = input;
  const link = event ? eventLink(input.webOrigin, locale, event.slug) : '';
  const values: Record<string, string> = {
    firstName: input.firstName,
    eventName: event ? localize(event.name, locale) : '',
    eventDate: event ? formatEventDate(event.startsAt, event.timezone, locale) : '',
    eventVenue: event?.venueName ?? '',
    eventLink: link,
  };
  const fill = (s: string) =>
    s.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, key: string) => values[key] ?? m);

  const subject = fill(localize(input.subject, locale)).replace(/\s+/g, ' ').trim();
  const body = fill(localize(input.body, locale)).trim();
  const copy = COPY[locale];
  const why = input.kind === 'reminder' ? copy.why.reminder : copy.why.other;

  const paragraphs = body
    .split(/\n\s*\n/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#111411">${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`,
    )
    .join('');
  const cover =
    event?.coverUrl && /^https?:\/\//.test(event.coverUrl)
      ? `<img src="${escapeHtml(event.coverUrl)}" alt="" width="560" style="display:block;width:100%;max-width:560px;height:auto;border-radius:12px;margin:0 0 24px">`
      : '';
  const button = link
    ? `<p style="margin:24px 0 8px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#b6f03c;color:#111411;font-weight:700;font-size:15px;text-decoration:none;padding:12px 22px;border-radius:999px">${copy.open}</a></p>`
    : '';
  const unsubscribe = input.unsubscribeUrl
    ? ` <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#6b6f6b;text-decoration:underline">${copy.unsubscribe}</a>`
    : '';

  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f2f3ef;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f3ef"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 8px 16px;font-size:22px;font-weight:800;letter-spacing:-0.02em;color:#111411">Link<span style="background:#b6f03c;padding:0 4px;border-radius:4px">Up</span></td></tr>
<tr><td style="background:#ffffff;border-radius:16px;padding:32px 20px">${cover}${paragraphs}${button}</td></tr>
<tr><td style="padding:16px 8px;font-size:12px;line-height:1.5;color:#6b6f6b">${why}${unsubscribe}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    body,
    link,
    '—',
    why,
    input.unsubscribeUrl ? `${copy.unsubscribe}: ${input.unsubscribeUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { subject, html, text };
}
