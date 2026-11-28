import type { Room, Session, Speaker } from '@eventloop/shared';
import { describe, expect, it } from 'vitest';
import { matchesSearch } from '@/lib/session-search';

const room: Room = {
  id: 'r1',
  eventId: 'e',
  key: 'congress-hall',
  name: { en: 'Congress Hall', sk: 'Kongresová sála' },
  building: null,
  floor: null,
  capacity: null,
  zone: 'room',
  floorId: null,
  area: null,
};
const g031: Room = { ...room, id: 'r2', key: 'g-0-31', name: { en: 'G.0.31', sk: '' } };
const speaker: Speaker = {
  id: 's1',
  eventId: 'e',
  key: 'tomas',
  name: 'Tomáš Horváth',
  title: { en: '', sk: '' },
  company: null,
  bio: { en: '', sk: '' },
  photoUrl: null,
};
const session: Session = {
  id: 'x',
  eventId: 'e',
  key: 'security',
  roomId: 'r1',
  title: { en: 'Security by design', sk: 'Bezpečnosť už pri návrhu' },
  description: { en: '', sk: '' },
  kind: 'talk',
  track: null,
  status: 'scheduled',
  startsAt: '2027-05-12T11:00:00.000Z',
  endsAt: '2027-05-12T12:00:00.000Z',
  speakerIds: ['s1'],
  coverUrl: null,
  updatedAt: '2027-05-12T00:00:00.000Z',
};
const rooms = new Map([room, g031].map((r) => [r.id, r]));
const speakers = new Map([[speaker.id, speaker]]);

describe('matchesSearch', () => {
  it('ignores diacritics and case', () => {
    expect(matchesSearch(session, rooms, speakers, 'SALA')).toBe(true);
    expect(matchesSearch(session, rooms, speakers, 'bezpecnost')).toBe(true);
  });

  it('finds by speaker name', () => {
    expect(matchesSearch(session, rooms, speakers, 'horvath')).toBe(true);
  });

  it('finds by room name', () => {
    expect(matchesSearch({ ...session, roomId: 'r2' }, rooms, speakers, 'g.0.31')).toBe(true);
  });

  it('matches everything for an empty query and nothing for nonsense', () => {
    expect(matchesSearch(session, rooms, speakers, '  ')).toBe(true);
    expect(matchesSearch(session, rooms, speakers, 'zzz')).toBe(false);
  });
});
