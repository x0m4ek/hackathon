'use client';

import type { AdminUser } from '@eventloop/shared';
import {
  CalendarCheck,
  CalendarClock,
  ExternalLink,
  Globe,
  Heart,
  KeyRound,
  MapPinCheck,
  Search,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { controlClass } from '@/components/ui';
import { fullName } from '@/features/account/avatar';
import { useRouter } from '@/i18n/navigation';
import { countryName, flagEmoji } from '@/lib/country';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { ErrorNote } from '../../ui/primitives';
import { Skeleton } from '../../ui/skeleton';
import { StatTile } from '../../ui/stat-tile';
import { Avatar, Badge, DataTable, IconButton, MediaCell, Stat } from '../../ui/table';
import { useToast } from '../../ui/toast';
import { useAdminUsers, useDeleteUser } from './use-admin-users';

/** Everyone who signed up on the public site, with what they did. */
export function UsersPage() {
  const users = useAdminUsers();
  const remove = useDeleteUser();
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const locale = useLocale();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const shown = users.data?.filter(
    (u) =>
      !q ||
      [u.firstName, u.lastName, u.email, u.country ? countryName(u.country, locale) : '']
        .join(' ')
        .toLowerCase()
        .includes(q),
  );
  const total = (k: 'going' | 'attended' | 'favorites') =>
    users.data?.reduce((n, u) => n + u[k], 0) ?? null;

  async function onDelete(u: AdminUser) {
    const ok = await confirm({
      title: `Delete ${fullName(u)}?`,
      body: 'Their account, favorites and RSVPs are removed. This cannot be undone.',
      confirmLabel: 'Delete user',
      tone: 'danger',
    });
    if (!ok) return;
    remove.mutate(u.id, { onSuccess: () => toast.success('User deleted') });
  }

  return (
    <>
      <PageHeader
        title="Users"
        description="Everyone who created an account on the public site: their profile, RSVPs, check-ins and favorites."
      />
      <ErrorNote error={users.error ?? remove.error} />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Users" value={users.data?.length ?? null} icon={UsersRound} />
        <StatTile label="Going" value={total('going')} icon={CalendarCheck} hint="Open RSVPs" />
        <StatTile
          label="Checked in"
          value={total('attended')}
          icon={MapPinCheck}
          hint="Scanned an entrance QR"
        />
        <StatTile label="Favorites" value={total('favorites')} icon={Heart} hint="Saved events" />
      </div>

      {users.isPending ? (
        <Skeleton className="h-72 rounded-md" />
      ) : users.data?.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No users yet"
          body="People appear here once they create an account on the public site."
        />
      ) : (
        <>
          <label className="relative mb-4 block sm:max-w-sm">
            <span className="sr-only">Search users</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email or country"
              className={`h-11 pl-10 ${controlClass}`}
            />
          </label>
          {shown?.length === 0 ? (
            <EmptyState icon={Search} title="Nobody matches" body="Try another word." />
          ) : (
            <DataTable
              label="Users"
              rows={shown ?? []}
              rowKey={(u) => u.id}
              onRowClick={(u) => router.push(`/admin/users/${u.id}`)}
              footer={`${shown?.length ?? 0} of ${users.data?.length ?? 0} users`}
              columns={[
                {
                  key: 'user',
                  header: 'User',
                  icon: UserRound,
                  className: 'max-w-72',
                  cell: (u) => (
                    <MediaCell
                      media={<Avatar name={fullName(u)} photoUrl={u.photoUrl} />}
                      title={fullName(u)}
                      subtitle={u.email}
                    />
                  ),
                },
                {
                  key: 'country',
                  header: 'Country',
                  icon: Globe,
                  cell: (u) =>
                    u.country ? (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink-2">
                        <span aria-hidden>{flagEmoji(u.country)}</span>
                        {countryName(u.country, locale)}
                      </span>
                    ) : (
                      <span className="text-ink-3">—</span>
                    ),
                },
                {
                  key: 'signin',
                  header: 'Sign-in',
                  icon: KeyRound,
                  cell: (u) => (
                    <span className="flex flex-wrap gap-1">
                      {u.google && <Badge tone="accent">Google</Badge>}
                      {u.hasPassword && <Badge>Email</Badge>}
                    </span>
                  ),
                },
                {
                  key: 'joined',
                  header: 'Joined',
                  icon: CalendarClock,
                  className: 'whitespace-nowrap',
                  cell: (u) => (
                    <span className="text-ink-2 tabular-nums">
                      {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
                        Date.parse(u.createdAt),
                      )}
                    </span>
                  ),
                },
                {
                  key: 'going',
                  header: 'Going',
                  align: 'right',
                  cell: (u) => <Stat icon={CalendarCheck}>{u.going}</Stat>,
                },
                {
                  key: 'attended',
                  header: 'Checked in',
                  align: 'right',
                  cell: (u) => <Stat icon={MapPinCheck}>{u.attended}</Stat>,
                },
                {
                  key: 'favorites',
                  header: 'Favorites',
                  align: 'right',
                  cell: (u) => <Stat icon={Heart}>{u.favorites}</Stat>,
                },
              ]}
              actions={(u) => (
                <>
                  <a
                    href={`/${locale}/u/${u.id}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Public profile"
                    aria-label={`Open ${fullName(u)}'s public profile`}
                    className="grid size-9 place-items-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <ExternalLink className="size-4" aria-hidden />
                  </a>
                  <IconButton label="Delete" tone="danger" onClick={() => onDelete(u)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </>
              )}
            />
          )}
        </>
      )}
    </>
  );
}
