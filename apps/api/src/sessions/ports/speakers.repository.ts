import type { CreateSpeakerInput, Speaker, UpdateSpeakerInput } from '@eventloop/shared';

export const SPEAKERS_REPOSITORY = Symbol('SPEAKERS_REPOSITORY');

export interface SpeakersRepository {
  keysForEvent(eventId: string): Promise<Set<string>>;
  create(eventId: string, key: string, input: CreateSpeakerInput): Promise<Speaker>;
  update(eventId: string, speakerId: string, input: UpdateSpeakerInput): Promise<Speaker | null>;
  delete(eventId: string, speakerId: string): Promise<boolean>;
}
