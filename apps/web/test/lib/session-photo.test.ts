import { describe, expect, it } from 'vitest';
import { sessionPhoto } from '@/lib/session-photo';

describe('sessionPhoto', () => {
  it('matches keywords in the title or room before falling back to the kind', () => {
    expect(
      sessionPhoto({
        id: 'a',
        kind: 'networking',
        text: 'Jury deliberation · coffee break Drinks & coffee',
      }),
    ).toBe('coffee');
    expect(['dinner', 'food']).toContain(
      sessionPhoto({ id: 'b', kind: 'break', text: 'Late-night snack Catering' }),
    );
    expect(sessionPhoto({ id: 'c', kind: 'networking', text: 'Check-in Registration' })).toBe(
      'friends',
    );
    expect(['stage', 'audience']).toContain(
      sessionPhoto({ id: 'd', kind: 'keynote', text: 'Opening Main hall' }),
    );
  });

  it('is stable for the same session', () => {
    const input = { id: 'session-42', kind: 'breakout' as const, text: 'Something new' };
    expect(sessionPhoto(input)).toBe(sessionPhoto(input));
  });
});
