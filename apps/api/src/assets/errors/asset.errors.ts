import { DomainError, NotFoundError } from '../../errors';

export class UnsupportedImageError extends DomainError {
  constructor() {
    super('UNSUPPORTED_IMAGE', 'Upload a PNG, JPEG or WebP image', 400);
  }
}

export class ImageTooLargeError extends DomainError {
  constructor() {
    super('IMAGE_TOO_LARGE', 'The image must be 8 MB or smaller', 400);
  }
}

export class AssetNotFoundError extends NotFoundError {
  constructor() {
    super('ASSET_NOT_FOUND', 'File not found');
  }
}
