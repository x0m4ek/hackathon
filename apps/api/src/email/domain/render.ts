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
  /** Public API origin; turns stored `/assets/…` covers into absolute image URLs. */
  apiOrigin?: string;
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
    when: 'When',
    where: 'Where',
    label: { invitation: 'Invitation', reminder: 'Reminder', thanks: 'Thank you', custom: 'News' },
    why: {
      reminder: 'You get this because you saved this event as a favorite with reminders on.',
      other: 'You get this because you agreed to news and invitations from LinkUp organizers.',
    },
    unsubscribe: 'Unsubscribe',
    tagline: 'Live agenda, rooms and a venue map for every event.',
  },
  sk: {
    open: 'Otvoriť podujatie',
    when: 'Kedy',
    where: 'Kde',
    label: {
      invitation: 'Pozvánka',
      reminder: 'Pripomienka',
      thanks: 'Ďakujeme',
      custom: 'Novinky',
    },
    why: {
      reminder: 'Tento e-mail dostávaš, lebo máš podujatie v obľúbených a zapnuté pripomienky.',
      other:
        'Tento e-mail dostávaš, lebo si súhlasil(a) so správami a pozvánkami od organizátorov LinkUp.',
    },
    unsubscribe: 'Odhlásiť sa',
    tagline: 'Živý program, miestnosti a mapa pre každé podujatie.',
  },
} as const;

/** Brand palette (same tokens as the web app). */
const C = {
  ink: '#111411',
  ink2: '#3d423d',
  ink3: '#6b6f6b',
  line: '#e4e7df',
  card: '#ffffff',
  lime: '#b6f03c',
  limeInk: '#3f7a00',
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

/** Stock covers from the web app's /public/photos, picked by slug like the site does. */
const STOCK_COVERS = ['team-laptops', 'audience', 'hack-floor', 'stage', 'friends', 'loft'];
function stockCover(webOrigin: string, slug: string): string {
  let hash = 0;
  for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `${webOrigin}/photos/${STOCK_COVERS[hash % STOCK_COVERS.length]}.jpg`;
}

function coverSrc(input: RenderInput): string | null {
  const url = input.event?.coverUrl;
  if (!input.event) return null;
  if (url && /^https?:\/\//.test(url)) return url;
  if (url && url.startsWith('/') && input.apiOrigin)
    return `${input.apiOrigin.replace(/\/+$/, '')}${url}`;
  return stockCover(input.webOrigin, input.event.slug);
}

export function formatEventDate(startsAt: Date, timezone: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'sk' ? 'sk-SK' : 'en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: timezone,
  }).format(startsAt);
}

export const eventLink = (webOrigin: string, locale: Locale, slug: string) =>
  `${webOrigin}/${locale}/e/${encodeURIComponent(slug)}`;

/** Bulletproof pill button (table-based, works in Outlook too). */
const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0"><tr><td style="border-radius:999px;background:${C.lime}"><a href="${escapeHtml(href)}" style="display:inline-block;background:${C.lime};color:${C.ink};font-family:${FONT};font-weight:700;font-size:15px;line-height:1;text-decoration:none;padding:14px 24px;border-radius:999px">${label} &rarr;</a></td></tr></table>`;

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
        `<p style="margin:0 0 18px;font-family:${FONT};font-size:16px;line-height:1.65;color:${C.ink2}">${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`,
    )
    .join('');

  // Event block: cover, name, when/where, button. No box, just space.
  let eventBlock = '';
  if (event) {
    const cover = coverSrc(input);
    const name = escapeHtml(localize(event.name, locale));
    const row = (k: string, v: string) =>
      `<tr><td style="padding:3px 16px 3px 0;font-family:${MONO};font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:${C.ink3};white-space:nowrap;vertical-align:top">${k}</td><td style="padding:3px 0;font-family:${FONT};font-size:15px;line-height:1.5;color:${C.ink}">${escapeHtml(v)}</td></tr>`;
    eventBlock = `
<tr><td style="padding:16px 0 0">
  ${cover ? `<img src="${escapeHtml(cover)}" alt="" width="520" style="display:block;width:100%;height:auto;max-height:260px;object-fit:cover;border:0;border-radius:16px">` : ''}
  <p style="margin:24px 0 10px;font-family:${FONT};font-size:20px;font-weight:700;letter-spacing:-0.02em;line-height:1.3;color:${C.ink}">${name}</p>
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px">${row(copy.when, values.eventDate!)}${event.venueName ? row(copy.where, event.venueName) : ''}</table>
  ${button(link, copy.open)}
</td></tr>`;
  }

  const unsubscribe = input.unsubscribeUrl
    ? ` &middot; <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:${C.ink3};text-decoration:underline">${copy.unsubscribe}</a>`
    : '';

  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.card};-webkit-font-smoothing:antialiased">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(body.split('\n').find((l) => l.trim()) ?? subject)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.card}"><tr><td align="center" style="padding:48px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
  <tr><td style="padding:0 0 48px">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="font-family:${FONT};font-size:20px;font-weight:800;letter-spacing:-0.04em;color:${C.ink}">LinkUp</td>
      <td style="padding-left:3px;vertical-align:top"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${C.lime};margin-top:5px"></span></td>
    </tr></table>
  </td></tr>
  <tr><td>
    <p style="margin:0 0 12px;font-family:${MONO};font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${C.limeInk}">${copy.label[input.kind]}</p>
    <h1 style="margin:0 0 28px;font-family:${FONT};font-size:30px;line-height:1.15;font-weight:800;letter-spacing:-0.035em;color:${C.ink}">${escapeHtml(subject)}</h1>
    ${paragraphs}
  </td></tr>
  ${eventBlock}
  <tr><td style="padding:56px 0 0">
    <p style="margin:0 0 20px;height:1px;background:${C.line};font-size:0;line-height:0">&nbsp;</p>
    <p style="margin:0;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.ink3}">${why}${unsubscribe}</p>
    <p style="margin:8px 0 0;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.ink3}">LinkUp &middot; ${copy.tagline}</p>
  </td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    subject,
    body,
    event
      ? `${localize(event.name, locale)}\n${values.eventDate}\n${event.venueName}\n${link}`
      : '',
    '—',
    why,
    input.unsubscribeUrl ? `${copy.unsubscribe}: ${input.unsubscribeUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { subject, html, text };
}
