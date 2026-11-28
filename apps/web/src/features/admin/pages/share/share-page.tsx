'use client';

import { Copy, Download, ExternalLink, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { useAdminEvent } from '../../shell/admin-event-context';
import { PageHeader } from '../../ui/page-header';
import { Button } from '../../ui/primitives';
import { useToast } from '../../ui/toast';

export function SharePage() {
  const { event } = useAdminEvent();
  const localize = useLocalize();
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [svg, setSvg] = useState('');

  useEffect(() => {
    const attendeeUrl = `${window.location.origin}/e/${event.slug}`;
    void QRCode.toString(attendeeUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }).then(
      (markup) => {
        setUrl(attendeeUrl);
        setSvg(markup);
      },
    );
  }, [event.slug]);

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
          description="Put this on the entrance screen, badges and slides. Attendees scan and they're in — no app, no sign-up."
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
    </>
  );
}
