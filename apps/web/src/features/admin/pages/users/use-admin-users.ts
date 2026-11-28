'use client';

import { AdminUserDetailSchema, AdminUserSchema } from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useAdminApi } from '../../use-admin-api';

const KEY = ['admin', 'users'];

export function useAdminUsers() {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: KEY,
    queryFn: () => adminApi('/admin/users', { schema: z.array(AdminUserSchema) }),
  });
}

export function useAdminUser(id: string) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => adminApi(`/admin/users/${id}`, { schema: AdminUserDetailSchema }),
  });
}

export function useDeleteUser() {
  const adminApi = useAdminApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi(`/admin/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
