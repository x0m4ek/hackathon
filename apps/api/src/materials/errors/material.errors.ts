import { NotFoundError } from '../../errors';

export class MaterialNotFoundError extends NotFoundError {
  constructor() {
    super('MATERIAL_NOT_FOUND', 'Material not found');
  }
}

export class PhotoNotFoundError extends NotFoundError {
  constructor() {
    super('PHOTO_NOT_FOUND', 'Photo not found');
  }
}
