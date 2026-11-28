'use client';

import { ALLOWED_IMAGE_TYPES, UploadAssetResult } from '@eventloop/shared';
import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import { buttonClass, hintClass } from '@/components/ui';
import { imageSrc } from '@/lib/image-url';
import { readImage } from '../read-image';
import { FieldLabel } from './primitives';
import { useAdminApi } from '../use-admin-api';
import { Button, ErrorNote, TextInput } from './primitives';

const FRAME = {
  cover: 'aspect-video w-full rounded-md',
  logo: 'size-28 rounded-md',
  avatar: 'size-28 rounded-full',
} as const;

/** Image field: click or drop a file (uploaded to `POST /admin/assets`), or paste a link. */
export function ImageUpload({
  label,
  hint,
  tip,
  value,
  onChange,
  shape = 'cover',
  placeholder,
}: {
  label: string;
  hint?: string;
  tip?: string;
  value: string | null;
  onChange: (url: string | null) => void;
  shape?: keyof typeof FRAME;
  /** Shown while there's no value: what attendees see instead (e.g. the stock photo). */
  placeholder?: string;
}) {
  const adminApi = useAdminApi();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dragging, setDragging] = useState(false);
  const [linking, setLinking] = useState(false);
  const [link, setLink] = useState('');

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { mime, data } = await readImage(file);
      const { url } = await adminApi('/admin/assets', {
        method: 'POST',
        body: { mime, data },
        schema: UploadAssetResult,
      });
      onChange(url);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const applyLink = () => {
    const url = link.trim();
    if (!/^https?:\/\/\S+$/.test(url)) return setError(new Error('Paste an http(s) image link'));
    setError(null);
    setLinking(false);
    setLink('');
    onChange(url);
  };

  return (
    <div className="space-y-2">
      <FieldLabel label={label} tip={tip} />
      <div className={`relative flex gap-4 ${shape === 'cover' ? 'flex-col' : 'items-center'}`}>
        <input
          id={id}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(',')}
          aria-label={value ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
          className="peer sr-only"
          disabled={busy}
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void upload(e.dataTransfer.files[0]);
          }}
          className={`relative grid shrink-0 cursor-pointer place-items-center overflow-hidden border-[1.5px] bg-surface text-ink-3 transition-colors duration-[120ms] peer-focus-visible:ring-2 peer-focus-visible:ring-accent hover:border-ink hover:text-ink ${
            dragging
              ? 'border-accent bg-accent-soft'
              : value
                ? 'border-line'
                : 'border-dashed border-field'
          } ${FRAME[shape]}`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary uploaded/linked URL
            <img
              src={imageSrc(value)}
              alt=""
              className={`size-full ${shape === 'logo' ? 'bg-card object-contain p-2' : 'object-cover'}`}
            />
          ) : placeholder ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- local stock photo */}
              <img src={placeholder} alt="" className="size-full object-cover opacity-80" />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-ink/70 px-3 py-2 text-[13px] font-bold text-card">
                <ImagePlus className="size-4" aria-hidden />
                Stock photo · drop or click to upload your own
              </span>
            </>
          ) : (
            <span className="flex flex-col items-center gap-1.5 p-3 text-center text-[13px] font-bold">
              <ImagePlus className="size-6" aria-hidden />
              {shape === 'cover' ? 'Drop an image or click to upload' : 'Upload'}
            </span>
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-card/70">
              <span
                className="size-6 animate-spin rounded-full border-2 border-ink border-t-transparent"
                aria-label="Uploading"
              />
            </span>
          )}
        </label>
        <div className="flex flex-wrap gap-2">
          {value && (
            <>
              <label htmlFor={id} className="contents">
                <span
                  className={`${buttonClass('secondary', 'sm')} cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}
                >
                  <Upload className="size-4" aria-hidden /> Replace
                </span>
              </label>
              <Button size="sm" variant="danger" disabled={busy} onClick={() => onChange(null)}>
                <Trash2 className="size-4" aria-hidden /> Remove
              </Button>
            </>
          )}
          {!linking && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setLinking(true)}>
              <Link2 className="size-4" aria-hidden /> Paste a link
            </Button>
          )}
        </div>
      </div>
      {linking && (
        <div className="flex gap-2">
          <TextInput
            type="url"
            autoFocus
            placeholder="https://…"
            aria-label={`${label} link`}
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              }
            }}
          />
          <Button onClick={applyLink}>Use</Button>
          <Button variant="ghost" onClick={() => setLinking(false)}>
            Cancel
          </Button>
        </div>
      )}
      {hint && <p className={hintClass}>{hint}</p>}
      <ErrorNote error={error} />
    </div>
  );
}
