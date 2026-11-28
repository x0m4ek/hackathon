'use client';

import { EventPhotoSchema, MaterialSchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const materialsKey = (slug: string) => ['materials', slug] as const;
export const photosKey = (slug: string) => ['photos', slug] as const;

/** Every session's materials for the event, ordered by session then sortOrder. */
export function useEventMaterials(slug: string) {
  return useQuery({
    queryKey: materialsKey(slug),
    queryFn: ({ signal }) =>
      api(`/events/${encodeURIComponent(slug)}/materials`, {
        schema: MaterialSchema.array(),
        signal,
      }),
  });
}

export function useEventPhotos(slug: string) {
  return useQuery({
    queryKey: photosKey(slug),
    queryFn: ({ signal }) =>
      api(`/events/${encodeURIComponent(slug)}/photos`, {
        schema: EventPhotoSchema.array(),
        signal,
      }),
  });
}
