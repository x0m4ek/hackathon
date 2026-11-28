'use client';

import { Download, FileUp } from 'lucide-react';
import { useState } from 'react';
import { ImportPanel } from '../../import-panel';
import { useAdminEvent } from '../../shell/admin-event-context';
import { PageHeader } from '../../ui/page-header';
import { Button, Card } from '../../ui/primitives';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';

export function ImportPage() {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      const config = await adminApi<unknown>(`/admin/events/${event.id}/export`);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' }),
      );
      const link = Object.assign(document.createElement('a'), {
        href: url,
        download: `${event.slug}.json`,
      });
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${event.slug}.json`);
    } catch (error) {
      toast.error(error);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Import & export"
        description="The whole event as one JSON file — the fastest way to set up the next event or keep a backup."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card title="Export">
          <p className="mb-5 text-sm text-ink-2">
            Download rooms, speakers and sessions with both languages. Change the slug and dates in
            the file, import it, and the next event is ready.
          </p>
          <Button variant="primary" onClick={download} loading={downloading}>
            <Download className="size-4" aria-hidden /> Download {event.slug}.json
          </Button>
        </Card>
        <Card title="Import">
          <p className="mb-4 flex items-start gap-2 text-sm text-ink-2">
            <FileUp className="mt-0.5 size-4 shrink-0" aria-hidden />
            Importing a file with this event&apos;s slug updates it in place: items are matched by
            their key, so attendees keep their saved sessions. Items missing from the file are
            removed.
          </p>
          <ImportPanel
            onImported={(r) =>
              toast.success(
                `Imported: ${r.created} created, ${r.updated} updated, ${r.deleted} removed`,
              )
            }
          />
        </Card>
      </div>
    </>
  );
}
