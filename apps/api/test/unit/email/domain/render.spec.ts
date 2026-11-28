import { describe, expect, it } from 'vitest';
import { renderEmail, type RenderInput } from '../../../../src/email/domain/render';
import { DEFAULT_TEMPLATES } from '../../../../src/email/domain/templates';

const event = {
  slug: 'tech-forward',
  name: { en: 'Tech Forward', sk: 'Tech Vpred' },
  startsAt: new Date('2027-05-12T07:00:00Z'),
  timezone: 'Europe/Bratislava',
  venueName: 'TUKE',
  coverUrl: 'https://img.x.io/cover.jpg',
};
const input = (over: Partial<RenderInput> = {}): RenderInput => ({
  kind: 'invitation',
  ...DEFAULT_TEMPLATES.invitation,
  locale: 'en',
  firstName: 'Ada',
  event,
  webOrigin: 'https://linkup.app',
  unsubscribeUrl: 'https://api.linkup.app/email/unsubscribe?token=abc',
  ...over,
});

describe('renderEmail', () => {
  it('fills the placeholders in subject, HTML and text', () => {
    const r = renderEmail(input());
    expect(r.subject).toBe("You're invited: Tech Forward");
    expect(r.text).toContain('Hi Ada,');
    expect(r.text).toMatch(/12 May 2027,? at 09:00/); // in the event's timezone
    expect(r.text).toContain('at TUKE');
    expect(r.html).toContain('href="https://linkup.app/en/e/tech-forward"');
    expect(r.html).toContain('src="https://img.x.io/cover.jpg"');
    expect(r.html).toContain('href="https://api.linkup.app/email/unsubscribe?token=abc"');
    expect(r.html).not.toContain('{{');
  });

  it('escapes user text in the HTML but not in the plain text', () => {
    const r = renderEmail(
      input({
        firstName: '<script>x</script>',
        body: { en: 'Hi {{firstName}} & "friends"\nline two', sk: '' },
      }),
    );
    expect(r.html).toContain(
      'Hi &lt;script&gt;x&lt;/script&gt; &amp; &quot;friends&quot;<br>line two',
    );
    expect(r.html).not.toContain('<script>');
    expect(r.text).toContain('Hi <script>x</script> & "friends"');
  });

  it('uses Slovak when given and falls back to English when the Slovak text is empty', () => {
    const sk = renderEmail(input({ locale: 'sk' }));
    expect(sk.subject).toBe('Pozvánka: Tech Vpred');
    expect(sk.html).toContain('href="https://linkup.app/sk/e/tech-forward"');
    expect(sk.html).toContain('Odhlásiť sa');

    const fallback = renderEmail(
      input({ locale: 'sk', subject: { en: 'Only {{eventName}}', sk: '' } }),
    );
    expect(fallback.subject).toBe('Only Tech Vpred');
  });

  it('leaves out the event card without an event', () => {
    const plain = renderEmail(input({ kind: 'custom', event: null, ...DEFAULT_TEMPLATES.custom }));
    expect(plain.html).not.toContain('#b6f03c;color');
    expect(plain.html).not.toContain('<img');
    expect(plain.subject).toBe('News from LinkUp');
  });

  it('makes stored covers absolute and falls back to a stock photo', () => {
    const stored = renderEmail(
      input({ event: { ...event, coverUrl: '/assets/1' }, apiOrigin: 'https://api.linkup.app' }),
    );
    expect(stored.html).toContain('src="https://api.linkup.app/assets/1"');
    const none = renderEmail(input({ event: { ...event, coverUrl: null } }));
    expect(none.html).toMatch(/src="https:\/\/linkup\.app\/photos\/[a-z-]+\.jpg"/);
  });
});
