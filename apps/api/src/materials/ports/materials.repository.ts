import type {
  EventPhoto,
  Material,
  UpdateMaterialInput,
  UpdatePhotoInput,
} from '@eventloop/shared';

export const MATERIALS_REPOSITORY = Symbol('MATERIALS_REPOSITORY');

export interface NewMaterial {
  kind: Material['kind'];
  title: string;
  url: string;
  mime: string | null;
  sizeBytes: number | null;
}

export interface NewPhoto {
  url: string;
  caption: string | null;
}

export interface MaterialsRepository {
  /** Null when the event slug is unknown. Ordered by session start, then sortOrder. */
  listByEventSlug(slug: string): Promise<Material[] | null>;
  /** Null when the session does not exist. */
  listBySession(sessionId: string): Promise<Material[] | null>;
  /** Appends after the session's last material; null when the session does not exist. */
  create(sessionId: string, input: NewMaterial): Promise<Material | null>;
  update(id: string, input: UpdateMaterialInput): Promise<Material | null>;
  delete(id: string): Promise<boolean>;

  /** Null when the event slug is unknown. Ordered by sortOrder, then createdAt. */
  listPhotosByEventSlug(slug: string): Promise<EventPhoto[] | null>;
  /** Null when the event does not exist. */
  listPhotos(eventId: string): Promise<EventPhoto[] | null>;
  /** Appends after the event's last photo; null when the event does not exist. */
  addPhotos(eventId: string, photos: NewPhoto[]): Promise<EventPhoto[] | null>;
  updatePhoto(id: string, input: UpdatePhotoInput): Promise<EventPhoto | null>;
  deletePhoto(id: string): Promise<boolean>;
}
