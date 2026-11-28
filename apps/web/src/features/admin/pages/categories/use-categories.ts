'use client';

import { CategorySchema } from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { useAdminApi } from '../../use-admin-api';

export const CATEGORIES_KEY = ['admin', 'categories'];

export function useCategories() {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => adminApi('/admin/categories', { schema: z.array(CategorySchema) }),
  });
}
