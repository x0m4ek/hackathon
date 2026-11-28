import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseAddress } from '../../../../src/email/ports/mail-sender';
import { ResendMailSender } from '../../../../src/email/infrastructure/resend-mail-sender';

const message = {
  to: { email: 'ada@example.com', name: 'Ada' },
  subject: 'Hi',
  html: '<p>Hi</p>',
  text: 'Hi',
  unsubscribeUrl: 'https://api.x.io/email/unsubscribe?token=t',
};

describe('ResendMailSender', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('posts the message to the Resend API with the key', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"id":"1"}', { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    await new ResendMailSender('re_key', 'LinkUp <noreply@x.io>').send(message);

    const [url, init] = fetch.mock.calls[0]! as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_key');
    expect(JSON.parse(init.body as string)).toEqual({
      from: 'LinkUp <noreply@x.io>',
      to: ['Ada <ada@example.com>'],
      subject: 'Hi',
      html: '<p>Hi</p>',
      text: 'Hi',
      headers: { 'List-Unsubscribe': '<https://api.x.io/email/unsubscribe?token=t>' },
    });
  });

  it('throws with the status when Resend rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('bad domain', { status: 403 })));
    await expect(new ResendMailSender('k', 'a@b.c').send(message)).rejects.toThrow(
      'Resend send failed: 403 bad domain',
    );
  });
});

describe('parseAddress', () => {
  it('splits a display name from the address', () => {
    expect(parseAddress('LinkUp <noreply@x.io>')).toEqual({
      name: 'LinkUp',
      email: 'noreply@x.io',
    });
    expect(parseAddress('noreply@x.io')).toEqual({ name: '', email: 'noreply@x.io' });
  });
});
