'use client';

import type { UserEvent } from '@eventloop/shared';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ExternalLink,
  Heart,
  Mail,
  MapPinCheck,
  Send,
  Trash2,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { buttonClass } from '@/components/ui';
import { fullName } from '@/features/account/avatar';
import { Link, useRouter } from '@/i18n/navigation';
import { useLocalize } from '@/i18n/use-localize';
import { countryName, flagEmoji } from '@/lib/country';
import { imageSrc } from '@/lib/image-url';
import { eventCover } from '@/lib/session-photo';
import { EmailComposer } from '../../email/email-composer';
import { EmailLog } from '../../email/email-log';
import { useSendEmail } from '../../email/use-email';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { Button, Card, ErrorNote, Tip } from '../../ui/primitives';
import { SidePanel } from '../../ui/side-panel';
import { Skeleton } from '../../ui/skeleton';
import { StatTile } from '../../ui/stat-tile';
import { Badge, DataTable, MediaCell, Thumb } from '../../ui/table';
import { useToast } from '../../ui/toast';
import { useAdminUser, useDeleteUser } from './use-admin-users';

/** One user as organizers see it: the profile, contact and every event they touched. */
export function UserDetailPage({ id }: { id: string }) {
  const detail = useAdminUser(id);
  const remove = useDeleteUser();
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const locale = useLocale();
  const sendEmail = useSendEmail();
  const [composing, setComposing] = useState(false);

  const back = (
    <Link
      href="/admin/users"
      className="-ml-3 mb-3 inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 transition-colors hover:bg-surface hover:text-ink"
    >
      <ArrowLeft className="size-4" aria-hidden /> All users
    </Link>
  );

  if (detail.isPending)
    return (
      <>
        {back}
        <Skeleton className="h-64 rounded-lg" />
      </>
    );
  if (!detail.data)
    return (
      <>
        {back}
        <ErrorNote error={detail.error} />
      </>
    );

  const { user, events, favorites } = detail.data;
  const name = fullName(user);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(Date.parse(iso));

  async function onDelete() {
    const ok = await confirm({
      title: `Delete ${name}?`,
      body: 'Their account, favorites and RSVPs are removed. This cannot be undone.',
      confirmLabel: 'Delete user',
      tone: 'danger',
    });
    if (!ok) return;
    remove.mutate(id, {
      onSuccess: () => {
        toast.success('User deleted');
        router.push('/admin/users');
      },
    });
  }

  return (
    <>
      {back}
      <ErrorNote error={remove.error} />

      {/* Header in the look of the public profile: band, overlapping avatar, facts. */}
      <section className="overflow-hidden rounded-lg border-[1.5px] border-line bg-card">
        <div
          aria-hidden
          className="h-28 sm:h-36"
          style={{
            background:
              'radial-gradient(circle at 20% 30%, #d7f59a, transparent 55%), radial-gradient(circle at 80% 70%, #b6f03c, transparent 50%), #eef6e2',
          }}
        />
        <div className="px-5 pb-6 sm:px-7">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-3">
            {user.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploaded profile photo
              <img
                src={imageSrc(user.photoUrl)}
                alt=""
                className="size-24 rounded-full border-4 border-card bg-surface object-cover shadow-md"
              />
            ) : (
              <span className="grid size-24 place-items-center rounded-full border-4 border-card bg-accent-soft text-2xl font-extrabold text-accent-ink shadow-md">
                {(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}
              </span>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Button
                  size="sm"
                  disabled={!user.marketingOptIn}
                  onClick={() => setComposing(true)}
                >
                  <Send className="size-3.5" aria-hidden /> Send email
                </Button>
                {!user.marketingOptIn && (
                  <Tip text="They haven't agreed to emails from organizers. They can turn it on in their profile." />
                )}
              </span>
              <a
                href={`/${locale}/u/${user.id}`}
                target="_blank"
                rel="noreferrer"
                className={buttonClass('secondary', 'sm')}
              >
                Public profile <ExternalLink className="size-3.5" aria-hidden />
              </a>
              <Button variant="danger" size="sm" onClick={onDelete} loading={remove.isPending}>
                <Trash2 className="size-3.5" aria-hidden /> Delete
              </Button>
            </div>
          </div>
          <h1 className="mt-4 text-[28px] leading-tight font-extrabold tracking-[-0.03em] [overflow-wrap:anywhere]">
            {name}
          </h1>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold text-ink-2">
            <li>
              <a
                href={`mailto:${user.email}`}
                className="inline-flex items-center gap-1.5 hover:text-ink hover:underline"
              >
                <Mail className="size-4 text-ink-3" aria-hidden /> {user.email}
              </a>
            </li>
            {user.country && (
              <li className="inline-flex items-center gap-1.5">
                <span aria-hidden>{flagEmoji(user.country)}</span>{' '}
                {countryName(user.country, locale)}
              </li>
            )}
            <li className="inline-flex items-center gap-1.5">
              <CalendarClock className="size-4 text-ink-3" aria-hidden /> Joined{' '}
              {date(user.createdAt)}
            </li>
            <li className="flex gap-1">
              {user.google && <Badge tone="accent">Google</Badge>}
              {user.hasPassword && <Badge>Email + password</Badge>}
            </li>
          </ul>
        </div>
      </section>

      <div className="my-6 grid grid-cols-3 gap-3 sm:gap-4">
        <StatTile label="Going" value={user.going} icon={CalendarCheck} />
        <StatTile label="Checked in" value={user.attended} icon={MapPinCheck} />
        <StatTile label="Favorites" value={user.favorites} icon={Heart} />
      </div>

      <div className="space-y-6">
        <Card title="Events">
          <UserEvents rows={events} empty="No RSVPs or check-ins yet." />
        </Card>
        <Card title="Favorites">
          <UserEvents rows={favorites} empty="No saved events." />
        </Card>
        <Card title="Emails">
          <EmailLog filter={{ userId: id }} />
        </Card>
      </div>

      <SidePanel
        open={composing}
        onClose={() => setComposing(false)}
        title={`Email ${name}`}
        description={`To ${user.email}, in ${user.locale === 'sk' ? 'Slovak' : 'English'}.`}
        wide
      >
        <EmailComposer
          previewUserId={id}
          sendLabel="Send"
          send={async (draft) => {
            const result = await sendEmail(`/admin/users/${id}/email`, { draft });
            setComposing(false);
            return result;
          }}
        />
      </SidePanel>
    </>
  );
}

function UserEvents({ rows, empty }: { rows: UserEvent[]; empty: string }) {
  const localize = useLocalize();
  const locale = useLocale();
  const router = useRouter();
  if (!rows.length) return <EmptyState icon={CalendarDays} title={empty} />;
  const day = (iso: string, tz: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: tz }).format(Date.parse(iso));
  return (
    <DataTable
      label="Events"
      rows={rows}
      rowKey={(r) => r.event.id}
      onRowClick={(r) => router.push(`/admin/e/${r.event.id}`)}
      columns={[
        {
          key: 'event',
          header: 'Event',
          icon: CalendarDays,
          className: 'max-w-80',
          cell: (r) => (
            <MediaCell
              media={<Thumb src={eventCover(r.event)} />}
              title={localize(r.event.name)}
              subtitle={<span className="font-mono">/e/{r.event.slug}</span>}
            />
          ),
        },
        {
          key: 'when',
          header: 'When',
          icon: CalendarClock,
          className: 'whitespace-nowrap',
          cell: (r) => (
            <span className="text-ink-2">{day(r.event.startsAt, r.event.timezone)}</span>
          ),
        },
        {
          key: 'status',
          header: 'Status',
          icon: MapPinCheck,
          cell: (r) => (
            <span className="flex gap-1.5">
              {r.status === 'attended' ? (
                <Badge tone="accent" icon={MapPinCheck}>
                  Checked in
                </Badge>
              ) : r.status === 'going' ? (
                <Badge icon={CalendarCheck}>Going</Badge>
              ) : (
                <span className="text-ink-3">—</span>
              )}
              {!r.event.published && <Badge tone="ink">Draft</Badge>}
            </span>
          ),
        },
      ]}
    />
  );
}
