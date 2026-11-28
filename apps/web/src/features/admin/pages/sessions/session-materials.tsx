'use client';

import {
  ALLOWED_IMAGE_TYPES,
  type CreateMaterialInput,
  type Material,
  MaterialSchema,
  PDF_MIME,
  UploadAssetResult,
  type UpdateMaterialInput,
} from '@eventloop/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Link2,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import { type KeyboardEvent, useId, useState } from 'react';
import { buttonClass, hintClass } from '@/components/ui';
import { imageSrc } from '@/lib/image-url';
import { materialType } from '@/lib/materials';
import { MATERIAL_ICON, materialMeta } from '../../../materials/material-list';
import { readMaterialFile } from '../../read-image';
import { useConfirm } from '../../ui/confirm';
import { Button, ErrorNote, FieldLabel, TextInput } from '../../ui/primitives';
import { IconButton } from '../../ui/table';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';

const TYPE_LABEL = { pdf: 'PDF', image: 'Image', link: 'Link' } as const;

/** Enter inside the session form must not submit it. */
const onEnter = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  fn();
};

/**
 * Slides, files and links for one session. Lives inside the session form but saves on its own
 * (each change goes straight to the API), so it's only shown for a session that already exists.
 */
export function SessionMaterials({ sessionId, slug }: { sessionId: string; slug: string }) {
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const inputId = useId();
  const path = `/admin/sessions/${sessionId}/materials`;
  const list = useQuery({
    queryKey: ['admin', 'materials', sessionId],
    queryFn: () => adminApi(path, { schema: MaterialSchema.array() }),
  });
  const materials = list.data ?? [];

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<unknown>(null);
  const [linking, setLinking] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);

  const create = useEventAction(
    slug,
    (input: CreateMaterialInput) =>
      adminApi(path, { method: 'POST', body: input, schema: MaterialSchema }),
    'Material added',
  );
  const update = useEventAction(slug, ({ id, ...body }: UpdateMaterialInput & { id: string }) =>
    adminApi(`/admin/materials/${id}`, { method: 'PATCH', body }),
  );
  const reorder = useEventAction(slug, (order: Material[]) =>
    Promise.all(
      order.map((m, i) =>
        m.sortOrder === i
          ? null
          : adminApi(`/admin/materials/${m.id}`, { method: 'PATCH', body: { sortOrder: i } }),
      ),
    ),
  );
  const remove = useEventAction(
    slug,
    (m: Material) => adminApi(`/admin/materials/${m.id}`, { method: 'DELETE' }),
    'Material removed',
  );

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const { mime, data } = await readMaterialFile(file);
      const { url } = await adminApi('/admin/assets', {
        method: 'POST',
        body: { mime, data },
        schema: UploadAssetResult,
      });
      await create.mutateAsync({
        kind: 'file',
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 120) || 'File',
        url,
        mime,
        sizeBytes: file.size,
      });
    } catch (e) {
      setUploadError(e);
    } finally {
      setUploading(false);
    }
  };

  const addLink = () => {
    const url = linkUrl.trim();
    if (!/^https?:\/\/\S+$/.test(url)) return setUploadError(new Error('Paste an http(s) link'));
    if (!linkTitle.trim()) return setUploadError(new Error('Give the link a title'));
    setUploadError(null);
    create.mutate(
      { kind: 'link', title: linkTitle.trim(), url },
      {
        onSuccess: () => {
          setLinking(false);
          setLinkTitle('');
          setLinkUrl('');
        },
      },
    );
  };

  const saveRename = () => {
    if (!renaming) return;
    const title = renaming.title.trim();
    const current = materials.find((m) => m.id === renaming.id);
    if (title && title !== current?.title) update.mutate({ id: renaming.id, title });
    setRenaming(null);
  };

  const move = (i: number, by: -1 | 1) => {
    const order = [...materials];
    [order[i], order[i + by]] = [order[i + by], order[i]];
    reorder.mutate(order);
  };

  return (
    <fieldset className="space-y-3 border-t-[1.5px] border-line pt-4">
      <legend className="contents">
        <FieldLabel
          label="Materials"
          tip="Slides, files and links attendees can open from the session page, during and after the event. Changes save right away."
        />
      </legend>

      {list.error ? (
        <ErrorNote error={list.error} />
      ) : materials.length > 0 ? (
        <ul className="divide-y divide-line rounded-sm border-[1.5px] border-line">
          {materials.map((m, i) => {
            const type = materialType(m);
            const Icon = MATERIAL_ICON[type];
            return (
              <li key={m.id} className="flex items-center gap-2 py-2 pr-1 pl-3">
                <Icon className="size-4 shrink-0 text-ink-3" aria-label={TYPE_LABEL[type]} />
                {renaming?.id === m.id ? (
                  <>
                    <TextInput
                      autoFocus
                      aria-label="Material title"
                      maxLength={120}
                      value={renaming.title}
                      onChange={(e) => setRenaming({ id: m.id, title: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          setRenaming(null);
                        }
                        onEnter(saveRename)(e);
                      }}
                      className="h-9"
                    />
                    <IconButton label="Save title" onClick={saveRename}>
                      <Check className="size-4" aria-hidden />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{m.title}</p>
                      <p className="truncate text-xs font-medium text-ink-3">
                        {materialMeta(m, TYPE_LABEL[type])}
                      </p>
                    </div>
                    <a
                      href={imageSrc(m.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open"
                      aria-label={`Open ${m.title}`}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      <ExternalLink className="size-4" aria-hidden />
                    </a>
                    <IconButton
                      label="Rename"
                      onClick={() => setRenaming({ id: m.id, title: m.title })}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </IconButton>
                  </>
                )}
                <div className="flex shrink-0 max-sm:flex-col">
                  <button
                    type="button"
                    disabled={i === 0 || reorder.isPending}
                    onClick={() => move(i, -1)}
                    aria-label="Move up"
                    title="Move up"
                    className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink disabled:opacity-30 max-sm:h-6"
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={i === materials.length - 1 || reorder.isPending}
                    onClick={() => move(i, 1)}
                    aria-label="Move down"
                    title="Move down"
                    className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink disabled:opacity-30 max-sm:h-6"
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                </div>
                <IconButton
                  label="Delete"
                  tone="danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Remove this material?',
                      body: `"${m.title}" disappears from the session page.`,
                      confirmLabel: 'Remove',
                      tone: 'danger',
                    });
                    if (ok) remove.mutate(m);
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </li>
            );
          })}
        </ul>
      ) : (
        list.isSuccess && (
          <p className={hintClass}>No materials yet. Upload slides or add a link.</p>
        )
      )}

      {linking ? (
        <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto_auto]">
          <TextInput
            autoFocus
            aria-label="Link title"
            placeholder="Title, e.g. Recording"
            maxLength={120}
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            onKeyDown={onEnter(addLink)}
          />
          <TextInput
            type="url"
            aria-label="Link URL"
            placeholder="https://…"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={onEnter(addLink)}
          />
          <Button variant="primary" loading={create.isPending} onClick={addLink}>
            Add
          </Button>
          <Button variant="ghost" onClick={() => setLinking(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input
            id={inputId}
            type="file"
            accept={[PDF_MIME, ...ALLOWED_IMAGE_TYPES].join(',')}
            className="peer sr-only"
            disabled={uploading}
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <label
            htmlFor={inputId}
            className={`${buttonClass('secondary', 'sm')} cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${uploading ? 'pointer-events-none opacity-60' : ''}`}
          >
            {uploading ? (
              <span
                className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden
              />
            ) : (
              <Upload className="size-4" aria-hidden />
            )}
            {uploading ? 'Uploading…' : 'Upload file'}
          </label>
          <Button size="sm" variant="ghost" onClick={() => setLinking(true)}>
            <Link2 className="size-4" aria-hidden /> Add link
          </Button>
        </div>
      )}
      <p className={hintClass}>PDF up to 20 MB, or a PNG, JPEG or WebP image up to 8 MB.</p>
      <ErrorNote error={uploadError} />
    </fieldset>
  );
}
