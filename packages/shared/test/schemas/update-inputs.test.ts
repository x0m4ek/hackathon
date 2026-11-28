import { describe, expect, it } from 'vitest';
import { UpdateEventInput } from '../../src/schemas/event.js';
import { UpdateRoomInput } from '../../src/schemas/room.js';
import { UpdateSessionInput } from '../../src/schemas/session.js';
import { UpdateSpeakerInput } from '../../src/schemas/speaker.js';

// A partial update must only contain what the client sent — defaults would silently overwrite stored data.
describe('update inputs keep omitted fields out', () => {
  it('session: moving the time does not clear speakers or description', () => {
    expect(UpdateSessionInput.parse({ endsAt: '2027-05-12T12:00:00+02:00' })).toEqual({
      endsAt: '2027-05-12T12:00:00+02:00',
    });
  });

  it('event: changing the venue does not reset description, address or language', () => {
    expect(UpdateEventInput.parse({ venueName: 'Library' })).toEqual({ venueName: 'Library' });
  });

  it('speaker: changing the company does not clear title or bio', () => {
    expect(UpdateSpeakerInput.parse({ company: 'DT' })).toEqual({ company: 'DT' });
  });

  it('room: renaming does not clear building, floor or capacity', () => {
    expect(UpdateRoomInput.parse({ name: { en: 'Hall' } })).toEqual({
      name: { en: 'Hall', sk: '' },
    });
  });

  it('still applies defaults inside a field that was sent', () => {
    expect(UpdateSessionInput.parse({ description: { en: 'Hi' } })).toEqual({
      description: { en: 'Hi', sk: '' },
    });
  });
});
