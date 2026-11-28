import { API_URL } from './config';

/** Uploaded images may live on the API (`/assets/<id>`); everything else (R2, CDN, /public) is used as is. */
export const imageSrc = (url: string): string =>
  url.startsWith('/assets/') ? `${API_URL}${url}` : url;
