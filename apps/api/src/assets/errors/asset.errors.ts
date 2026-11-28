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

export class UnsupportedModelError extends DomainError {
  constructor() {
    super('UNSUPPORTED_MODEL', 'Upload a binary glTF (.glb) model', 400);
  }
}

export class ModelTooLargeError extends DomainError {
  constructor() {
    super('MODEL_TOO_LARGE', 'The model must be 25 MB or smaller', 400);
  }
}

export class UnsupportedPdfError extends DomainError {
  constructor() {
    super('UNSUPPORTED_PDF', 'This file is not a valid PDF', 400);
  }
}

export class PdfTooLargeError extends DomainError {
  constructor() {
    super('PDF_TOO_LARGE', 'The PDF must be 20 MB or smaller', 400);
  }
}

export class AssetNotFoundError extends NotFoundError {
  constructor() {
    super('ASSET_NOT_FOUND', 'File not found');
  }
}
