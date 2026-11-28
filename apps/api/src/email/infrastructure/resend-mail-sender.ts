import type { MailMessage, MailSender } from '../ports/mail-sender';

/** https://resend.com/docs/api-reference/emails/send-email */
export class ResendMailSender implements MailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(m: MailMessage): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: this.from,
        to: [m.to.name ? `${m.to.name.replace(/[<>"]/g, '')} <${m.to.email}>` : m.to.email],
        subject: m.subject,
        html: m.html,
        text: m.text,
        ...(m.unsubscribeUrl && { headers: { 'List-Unsubscribe': `<${m.unsubscribeUrl}>` } }),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Resend send failed: ${res.status} ${await res.text()}`);
  }
}
