'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Button, Card } from './ui/primitives';

/** QR code to the attendee view — put it on the entrance screen and badges. */
export function ShareCard({ slug }: { slug: string }) {
  const [url, setUrl] = useState('');
  const [svg, setSvg] = useState('');

  useEffect(() => {
    const attendeeUrl = `${window.location.origin}/e/${slug}`;
    void QRCode.toString(attendeeUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }).then(
      (markup) => {
        setUrl(attendeeUrl);
        setSvg(markup);
      },
    );
  }, [slug]);

  return (
    <Card title="Share with attendees">
      <div className="flex flex-wrap items-center gap-6">
        {/* The SVG is generated locally from our own URL. */}
        <div
          className="size-40 rounded-sm bg-white p-2"
          aria-label={`QR code for ${url}`}
          role="img"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="min-w-0 space-y-3">
          <p className="text-sm text-ink-2">Scan to open the event. No app or sign-up needed.</p>
          <p className="truncate font-mono text-sm">{url}</p>
          <Button onClick={() => void navigator.clipboard.writeText(url)}>Copy link</Button>
        </div>
      </div>
    </Card>
  );
}
