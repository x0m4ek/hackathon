export const MAIL_SENDER = Symbol('MAIL_SENDER');

export interface MailMessage {
  to: { email: string; name: string };
  subject: string;
  html: string;
  text: string;
  /** One-click unsubscribe link, sent as the List-Unsubscribe header. */
  unsubscribeUrl: string | null;
}

/** Delivers one email: Resend in production, Mailpit locally. Throws when delivery fails. */
export interface MailSender {
  send(message: MailMessage): Promise<void>;
}

/** `LinkUp <noreply@x.io>` → { name: 'LinkUp', email: 'noreply@x.io' }. */
export function parseAddress(address: string): { name: string; email: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(address);
  return match ? { name: match[1]!, email: match[2]! } : { name: '', email: address.trim() };
}
