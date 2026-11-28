import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from '@eventloop/shared';

/** Reads an image file into what the API accepts, plus its aspect ratio for the 3D floor. */
export async function readPlanImage(
  file: File,
): Promise<{ mime: string; data: string; aspect: number }> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type))
    throw new Error('Upload a PNG, JPEG or WebP image');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('The image must be 8 MB or smaller');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });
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
