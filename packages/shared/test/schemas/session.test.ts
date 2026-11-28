import { describe, expect, it } from 'vitest';
import { CreateSessionInput, UpdateSessionInput } from '../../src/schemas/session.js';

const valid = {
  roomId: '7d0f3c1e-5a52-4bb4-9a8e-7c2b8f3a1d10',
  title: { en: 'Keynote' },
  kind: 'keynote',
  startsAt: '2027-05-12T09:00:00+02:00',
  endsAt: '2027-05-12T11:00:00+02:00',
};

describe('CreateSessionInput', () => {
  it('rejects a session that ends before it starts', () => {
    const result = CreateSessionInput.safeParse({ ...valid, endsAt: '2027-05-12T08:00:00+02:00' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Session must end after it starts');
  });

  it('defaults speakers to an empty list', () => {
    expect(CreateSessionInput.parse(valid).speakerIds).toEqual([]);
  });
});

describe('UpdateSessionInput', () => {
  it('accepts a partial update with only the end time', () => {
    expect(UpdateSessionInput.safeParse({ endsAt: '2027-05-12T12:00:00+02:00' }).success).toBe(
      true,
    );
  });

  it('rejects an update whose both times are in the wrong order', () => {
    const result = UpdateSessionInput.safeParse({ startsAt: valid.endsAt, endsAt: valid.startsAt });
    expect(result.success).toBe(false);
  });
});
