/** Keeps a slug valid while typing: "Tech Fórum 2027" → "tech-forum-2027". A trailing dash stays until blur. */
export const toSlug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '');
