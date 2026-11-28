import type {
  AddPhotosInput,
  CreateMaterialInput,
  EventPhoto,
  Material,
  UpdateMaterialInput,
  UpdatePhotoInput,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { EventNotFoundError } from '../../events';
import { SessionNotFoundError } from '../../sessions';
import { MaterialNotFoundError, PhotoNotFoundError } from '../errors/material.errors';
import { MATERIALS_REPOSITORY, type MaterialsRepository } from '../ports/materials.repository';

@Injectable()
export class MaterialsService {
  constructor(@Inject(MATERIALS_REPOSITORY) private readonly repo: MaterialsRepository) {}

  async listForEvent(slug: string): Promise<Material[]> {
    return (await this.repo.listByEventSlug(slug)) ?? throwIt(new EventNotFoundError());
  }

  async listForSession(sessionId: string): Promise<Material[]> {
    return (await this.repo.listBySession(sessionId)) ?? throwIt(new SessionNotFoundError());
  }

  async create(sessionId: string, input: CreateMaterialInput): Promise<Material> {
    // A link has no file type or size, whatever the client sent.
    const file = input.kind === 'file';
    const material = await this.repo.create(sessionId, {
      kind: input.kind,
      title: input.title,
      url: input.url,
      mime: file ? (input.mime ?? null) : null,
      sizeBytes: file ? (input.sizeBytes ?? null) : null,
    });
    return material ?? throwIt(new SessionNotFoundError());
  }

  async update(id: string, input: UpdateMaterialInput): Promise<Material> {
    return (await this.repo.update(id, input)) ?? throwIt(new MaterialNotFoundError());
  }

  async delete(id: string): Promise<void> {
    if (!(await this.repo.delete(id))) throw new MaterialNotFoundError();
  }

  async listPhotosForEvent(slug: string): Promise<EventPhoto[]> {
    return (await this.repo.listPhotosByEventSlug(slug)) ?? throwIt(new EventNotFoundError());
  }

  async listPhotos(eventId: string): Promise<EventPhoto[]> {
    return (await this.repo.listPhotos(eventId)) ?? throwIt(new EventNotFoundError());
  }

  async addPhotos(eventId: string, input: AddPhotosInput): Promise<EventPhoto[]> {
    const photos = input.photos.map((p) => ({ url: p.url, caption: p.caption ?? null }));
    return (await this.repo.addPhotos(eventId, photos)) ?? throwIt(new EventNotFoundError());
  }

  async updatePhoto(id: string, input: UpdatePhotoInput): Promise<EventPhoto> {
    return (await this.repo.updatePhoto(id, input)) ?? throwIt(new PhotoNotFoundError());
  }

  async deletePhoto(id: string): Promise<void> {
    if (!(await this.repo.deletePhoto(id))) throw new PhotoNotFoundError();
  }
}

function throwIt(error: Error): never {
  throw error;
}
