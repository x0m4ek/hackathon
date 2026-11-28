import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_PDF_BYTES, PDF_MIME } from '@eventloop/shared';

/** Checks and reads an image file into what `POST /admin/assets` accepts, plus its aspect ratio. */
export async function readImage(
  file: File,
): Promise<{ mime: string; data: string; aspect: number }> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type))
    throw new Error('Upload a PNG, JPEG or WebP image');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('The image must be 8 MB or smaller');
  const dataUrl = await readDataUrl(file);
  const aspect = await new Promise<number>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth / img.naturalHeight);
    img.onerror = () => reject(new Error('This file is not a readable image'));
    img.src = dataUrl;
  });
  return {
    mime: file.type,
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
    aspect: Math.round(aspect * 1000) / 1000,
  };
}

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });

/** A material file (PDF or image) read into what `POST /admin/assets` accepts. */
export async function readMaterialFile(file: File): Promise<{ mime: string; data: string }> {
  if (file.type !== PDF_MIME) return readImage(file);
  if (file.size > MAX_PDF_BYTES) throw new Error('The PDF must be 20 MB or smaller');
  const dataUrl = await readDataUrl(file);
  return { mime: PDF_MIME, data: dataUrl.slice(dataUrl.indexOf(',') + 1) };
}
