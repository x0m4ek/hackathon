import { API_URL } from '@/lib/config';

/** Uploaded plans live on the API (`/assets/<id>`); configured ones may be web-relative or absolute. */
export function resolvePlanUrl(planUrl: string): string {
  return planUrl.startsWith('/assets/') ? `${API_URL}${planUrl}` : planUrl;
}
