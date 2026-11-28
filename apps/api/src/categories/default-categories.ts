import type { CreateCategoryInput } from '@eventloop/shared';

/** Seeded on every `seed` run (existing slugs are left untouched) and in e2e resets. */
export const DEFAULT_CATEGORIES: CreateCategoryInput[] = [
  { slug: 'hackathon', name: { en: 'Hackathons', sk: 'Hackathony' }, icon: 'code', sortOrder: 0 },
  { slug: 'conference', name: { en: 'Conferences', sk: 'Konferencie' }, icon: 'mic', sortOrder: 1 },
  { slug: 'workshop', name: { en: 'Workshops', sk: 'Workshopy' }, icon: 'wrench', sortOrder: 2 },
  { slug: 'meetup', name: { en: 'Meetups', sk: 'Meetupy' }, icon: 'coffee', sortOrder: 3 },
];
