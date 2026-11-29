'use client';

import { EventCheckInAdminSchema } from '@eventloop/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck,
  Copy,
  Download,
  ExternalLink,
  MapPinCheck,
  Printer,
  RefreshCw,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { PageHeader } from '../../ui/page-header';
import { Button, Card } from '../../ui/primitives';
import { StatTile } from '../../ui/stat-tile';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';

const checkInKey = (eventId: string) => ['admin', 'check-in', eventId];

/** The event's secret entrance code and how many people are going / checked in. */
export function useCheckIn(eventId: string) {
  const adminApi = useAdminApi();
  return useQuery({
    queryKey: checkInKey(eventId),
    queryFn: ({ signal }) =>
      adminApi(`/admin/events/${eventId}/check-in`, { schema: EventCheckInAdminSchema, signal }),
    refetchInterval: 30_000,
  });
}

export function SharePage() {
  const { event } = useAdminEvent();
  const localize = useLocalize();
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [svg, setSvg] = useState('');
  const checkIn = useCheckIn(event.id);
  const code = checkIn.data?.code;

  useEffect(() => {
    // With the code, scanning also checks the attendee in (after sign-in). Until it loads, or if
    // the check-in API is unavailable, the QR still opens the event.
    const base = `${window.location.origin}/e/${event.slug}`;
    const attendeeUrl = code ? `${base}?checkin=${encodeURIComponent(code)}` : base;
    void QRCode.toString(attendeeUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }).then(
      (markup) => {
        setUrl(attendeeUrl);
        setSvg(markup);
      },
    );
  }, [event.slug, code]);

  const downloadSvg = () => {
    const href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    Object.assign(document.createElement('a'), { href, download: `${event.slug}-qr.svg` }).click();
    URL.revokeObjectURL(href);
  };

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title="Share"
          description="Put this on the entrance screen, badges and slides. Attendees scan and they're in and checked in: no app, no account needed."
          actions={
            <Button onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden /> Print entrance card
            </Button>
          }
        />
      </div>

      <section className="grid items-center gap-8 rounded-lg border-[1.5px] border-line bg-card p-8 md:grid-cols-[auto_minmax(0,1fr)] print:border-0 print:p-0">
        {/* SVG generated locally from our own URL. */}
        <div
          className="mx-auto size-64 rounded-md bg-white p-3"
          role="img"
          aria-label={`QR code for ${url}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="min-w-0 space-y-4 text-center md:text-left">
          <p className="font-mono text-xs font-bold tracking-[0.06em] text-ink-3 uppercase">
            Scan to open
          </p>
          <h2 className="text-[34px] leading-tight font-medium tracking-[-0.03em] [overflow-wrap:anywhere]">
            {localize(event.name)}
          </h2>
          <p className="font-mono text-sm [overflow-wrap:anywhere] text-ink-2">{url}</p>
          <div className="flex flex-wrap justify-center gap-2 md:justify-start print:hidden">
            <Button
              variant="primary"
              onClick={() => {
                void navigator.clipboard.writeText(url);
                toast.success('Link copied');
              }}
            >
              <Copy className="size-4" aria-hidden /> Copy link
            </Button>
            <Button onClick={downloadSvg} disabled={!svg}>
              <Download className="size-4" aria-hidden /> QR as SVG
            </Button>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink-2 hover:bg-surface hover:text-ink"
            >
              Open <ExternalLink className="size-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      <div className="mt-6 print:hidden">
        <CheckInCard eventId={event.id} />
      </div>
    </>
  );
}

function CheckInCard({ eventId }: { eventId: string }) {
  const adminApi = useAdminApi();
  const client = useQueryClient();
  const confirm = useConfirm();
  const toast = useToast();
  const checkIn = useCheckIn(eventId);
  const rotate = useMutation({
    mutationFn: () =>
      adminApi(`/admin/events/${eventId}/check-in/rotate`, {
        method: 'POST',
        schema: EventCheckInAdminSchema,
      }),
    onSuccess: (data) => {
      client.setQueryData(checkInKey(eventId), data);
      toast.success('New code ready. Print the entrance card again.');
    },
    onError: (e) => toast.error(e),
  });

  return (
    <Card
      title="Check-in"
      actions={
        <Button
          size="sm"
          loading={rotate.isPending}
          disabled={!checkIn.data}
          onClick={async () => {
            const ok = await confirm({
              title: 'Regenerate the check-in code?',
              body: 'Printed QR codes and shared check-in links stop working. Attendees who already checked in stay checked in.',
              confirmLabel: 'Regenerate code',
              tone: 'danger',
            });
            if (ok) rotate.mutate();
          }}
        >
          <RefreshCw className="size-4" aria-hidden /> Regenerate code
        </Button>
      }
    >
      <p className="mb-4 text-sm text-ink-2">
        Everyone who scans the QR is checked in, once per phone, with or without an account, from 2
        hours before the start until the end.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <StatTile
          label="Going"
          icon={CalendarCheck}
          value={checkIn.data?.going ?? null}
          hint="Said “I’m going”"
        />
        <StatTile
          label="Checked in"
          icon={MapPinCheck}
          value={checkIn.data?.attended ?? null}
          hint="Scanned the entrance QR"
        />
      </div>
      {checkIn.isError && (
        <p className="mt-3 text-sm text-danger">Check-in numbers are unavailable right now.</p>
      )}
    </Card>
  );
}
