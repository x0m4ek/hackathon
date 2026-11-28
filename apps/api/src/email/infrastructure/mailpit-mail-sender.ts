import { type MailMessage, type MailSender, parseAddress } from '../ports/mail-sender';

/** Local catch-all for development: https://mailpit.axllent.org/docs/api-v1/ (POST /api/v1/send). */
export class MailpitMailSender implements MailSender {
  constructor(
    private readonly baseUrl: string,
    private readonly from: string,
  ) {}

  async send(m: MailMessage): Promise<void> {
    const from = parseAddress(this.from);
    const res = await fetch(`${this.baseUrl}/api/v1/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: { Email: from.email, Name: from.name },
        To: [{ Email: m.to.email, Name: m.to.name }],
        Subject: m.subject,
        HTML: m.html,
        Text: m.text,
        ...(m.unsubscribeUrl && { Headers: { 'List-Unsubscribe': `<${m.unsubscribeUrl}>` } }),
      }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`Mailpit send failed: ${res.status} ${await res.text()}`);
  }
}
