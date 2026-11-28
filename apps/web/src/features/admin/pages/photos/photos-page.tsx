'use client';

import {
  ALLOWED_IMAGE_TYPES,
  type EventPhoto,
  EventPhotoSchema,
  UploadAssetResult,
  type UpdatePhotoInput,
} from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CircleAlert,
  CircleCheck,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import { useId, useState } from 'react';
import { buttonClass, cardClass, controlClass } from '@/components/ui';
import { imageSrc } from '@/lib/image-url';
import { readImage } from '../../read-image';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { ErrorNote } from '../../ui/primitives';
import { IconButton } from '../../ui/table';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';

const BATCH = 100; // AddPhotosInput max

interface UploadItem {
  key: string;
  name: string;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

/** Event photo gallery: drop many images at once, caption, reorder, delete. */
export function PhotosPage() {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const inputId = useId();
  const base = `/admin/events/${event.id}/photos`;
  const list = useQuery({
    queryKey: ['admin', 'photos', event.id],
    queryFn: () => adminApi(base, { schema: EventPhotoSchema.array() }),
  });
  const photos = list.data ?? [];
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const busy = uploads.some((u) => u.status === 'uploading');

  const add = useEventAction(event.slug, (urls: string[]) =>
    adminApi(base, {
      method: 'POST',
      body: { photos: urls.map((url) => ({ url, caption: null })) },
      schema: EventPhotoSchema.array(),
    }),
  );
  const update = useEventAction(event.slug, ({ id, ...body }: UpdatePhotoInput & { id: string }) =>
    adminApi(`/admin/photos/${id}`, { method: 'PATCH', body }),
  );
  const reorder = useEventAction(event.slug, (order: EventPhoto[]) =>
    Promise.all(
      order.map((p, i) =>
        p.sortOrder === i
          ? null
          : adminApi(`/admin/photos/${p.id}`, { method: 'PATCH', body: { sortOrder: i } }),
      ),
    ),
  );
  const remove = useEventAction(
    event.slug,
    (p: EventPhoto) => adminApi(`/admin/photos/${p.id}`, { method: 'DELETE' }),
    'Photo removed',
  );

  const uploadAll = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) return;
    const items = images.map((f, i) => ({
      key: `${Date.now()}-${i}`,
      name: f.name,
      status: 'uploading' as const,
    }));
    setUploads(items);
    const set = (key: string, patch: Partial<UploadItem>) =>
      setUploads((all) => all.map((u) => (u.key === key ? { ...u, ...patch } : u)));

    // Parallel uploads; keep the drop order for the gallery.
    const urls = await Promise.all(
      images.map(async (file, i) => {
        try {
          const { mime, data } = await readImage(file);
          const { url } = await adminApi('/admin/assets', {
            method: 'POST',
            body: { mime, data },
            schema: UploadAssetResult,
          });
          set(items[i].key, { status: 'done' });
          return url;
        } catch (e) {
          set(items[i].key, {
            status: 'error',
            error: e instanceof Error ? e.message : 'Upload failed',
          });
          return null;
        }
      }),
    );
    const ok = urls.filter((u): u is string => u !== null);
    try {
      for (let i = 0; i < ok.length; i += BATCH) await add.mutateAsync(ok.slice(i, i + BATCH));
    } catch {
      // The toast already shows why; the uploaded files stay in the asset store.
    }
    // Successful rows go away; failures stay listed so the organizer sees what to retry.
    setUploads((all) => all.filter((u) => u.status === 'error'));
  };

  const move = (i: number, by: -1 | 1) => {
    const order = [...photos];
    [order[i], order[i + by]] = [order[i + by], order[i]];
    reorder.mutate(order);
  };

  return (
    <>
      <PageHeader
        title={photos.length ? `Photos · ${photos.length}` : 'Photos'}
        description="The event gallery. Attendees see it on the event page; once the event ends it moves to the top with the session materials."
        actions={
          <label
            htmlFor={inputId}
            className={`${buttonClass('primary')} cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}
          >
            <ImagePlus className="size-4" aria-hidden /> Add photos
          </label>
        }
      />
      <input
        id={inputId}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          void uploadAll([...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />

      <div className="space-y-6">
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!busy) void uploadAll([...e.dataTransfer.files]);
          }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-md border-[1.5px] border-dashed px-6 py-8 text-center transition-colors duration-[120ms] hover:border-ink ${
            dragging ? 'border-accent bg-accent-soft' : 'border-field bg-surface'
          }`}
        >
          <ImagePlus className="size-6 text-ink-3" aria-hidden />
          <span className="text-sm font-bold">Drop photos here or click to choose</span>
          <span className="text-[13px] font-medium text-ink-3">
            Many at once. PNG, JPEG or WebP, up to 8 MB each.
          </span>
        </label>

        {uploads.length > 0 && (
          <ul className={`${cardClass} divide-y divide-line`} aria-live="polite">
            {uploads.map((u) => (
              <li key={u.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                {u.status === 'uploading' ? (
                  <span
                    className="size-4 animate-spin rounded-full border-2 border-ink border-t-transparent"
                    aria-label="Uploading"
                  />
                ) : u.status === 'done' ? (
                  <CircleCheck className="size-4 text-ok" aria-label="Uploaded" />
                ) : (
                  <CircleAlert className="size-4 text-danger" aria-label="Failed" />
                )}
                <span className="min-w-0 flex-1 truncate font-medium">{u.name}</span>
                {u.error && <span className="text-xs font-semibold text-danger">{u.error}</span>}
              </li>
            ))}
          </ul>
        )}

        {list.error ? (
          <ErrorNote error={list.error} />
        ) : list.isSuccess && photos.length === 0 ? (
          <EmptyState
            icon={Camera}
            title="No photos yet"
            body="Add photos from the event; attendees can browse and download them."
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {photos.map((photo, i) => (
              <li key={photo.id} className={`${cardClass} overflow-hidden`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded photo */}
                <img
                  src={imageSrc(photo.url)}
                  alt={photo.caption ?? ''}
                  loading="lazy"
                  className="aspect-[4/3] w-full bg-surface object-cover"
                />
                <div className="space-y-1 p-2">
                  <CaptionInput
                    key={photo.caption ?? ''}
                    photo={photo}
                    onSave={(caption) => update.mutate({ id: photo.id, caption })}
                  />
                  <div className="flex items-center">
                    <button
                      type="button"
                      disabled={i === 0 || reorder.isPending}
                      onClick={() => move(i, -1)}
                      aria-label="Move left"
                      title="Move left"
                      className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink disabled:opacity-30"
                    >
                      <ArrowLeft className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={i === photos.length - 1 || reorder.isPending}
                      onClick={() => move(i, 1)}
                      aria-label="Move right"
                      title="Move right"
                      className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink disabled:opacity-30"
                    >
                      <ArrowRight className="size-4" aria-hidden />
                    </button>
                    <span className="flex-1" />
                    <IconButton
                      label="Delete photo"
                      tone="danger"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Delete this photo?',
                          body: 'It disappears from the public gallery.',
                          confirmLabel: 'Delete photo',
                          tone: 'danger',
                        });
                        if (ok) remove.mutate(photo);
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {add.isPending && <p className="text-sm text-ink-3">Adding to the gallery…</p>}
      </div>
    </>
  );
}

/** Saves on blur or Enter, only when changed. */
function CaptionInput({
  photo,
  onSave,
}: {
  photo: EventPhoto;
  onSave: (caption: string | null) => void;
}) {
  const [value, setValue] = useState(photo.caption ?? '');
  const save = () => {
    const caption = value.trim() || null;
    if (caption !== photo.caption) onSave(caption);
  };
  return (
    <input
      aria-label="Caption"
      placeholder="Add a caption"
      maxLength={200}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className={`h-9 text-[13px] ${controlClass} border-transparent hover:border-field`}
    />
  );
}
