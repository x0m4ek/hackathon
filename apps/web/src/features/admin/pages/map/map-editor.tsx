'use client';

import {
  type Floor,
  type LocalizedText,
  MAX_MODEL_BYTES,
  MODEL_MIME,
  type MapArea,
  type Room,
  type UploadAssetResult,
  ZONE_KINDS,
} from '@eventloop/shared';
import { Box, ImageUp, Layers, MapPinOff, Plus, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState, useSyncExternalStore } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { hasWebGL } from '../../../map/has-webgl';
import { MapErrorBoundary } from '../../../map/map-error-boundary';
import { readZoneColors } from '../../../map/zone-colors';
import { LocalizedField, emptyText } from '../../localized-field';
import { useAdminEvent } from '../../shell/admin-event-context';
import { useConfirm } from '../../ui/confirm';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Button, Card, ErrorNote, Field, TextInput } from '../../ui/primitives';
import { Select } from '../../ui/select';
import { SidePanel } from '../../ui/side-panel';
import { useToast } from '../../ui/toast';
import { useAdminApi } from '../../use-admin-api';
import { useEventAction } from '../../use-event-action';
import { ZONE_LABELS } from '../rooms/room-form';
import { PlanCanvas } from './plan-canvas';
import { readImage } from '../../read-image';

const VenueScene = dynamic(() => import('../../../map/venue-scene'), { ssr: false });
const noopSubscribe = () => () => {};

export function MapEditor() {
  const { event, data } = useAdminEvent();
  const adminApi = useAdminApi();
  const confirm = useConfirm();
  const localize = useLocalize();
  const floors = [...data.floors].sort((a, b) => a.level - b.level);
  const [floorId, setFloorId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addingFloor, setAddingFloor] = useState(false);
  const [view, setView] = useState<'2d' | '3d'>('2d');
  const webgl = useSyncExternalStore(noopSubscribe, hasWebGL, () => false);
  const floor = floors.find((f) => f.id === floorId) ?? floors[0] ?? null;
  const selected = data.rooms.find((r) => r.id === selectedId) ?? null;
  const roomsBase = `/admin/events/${event.id}/rooms`;

  const patchRoom = useEventAction(
    event.slug,
    ({ id, body }: { id: string; body: Partial<Pick<Room, 'zone' | 'floorId' | 'area'>> }) =>
      adminApi(`${roomsBase}/${id}`, { method: 'PATCH', body }),
  );
  const removeFloor = useEventAction(
    event.slug,
    (f: Floor) => adminApi(`/admin/events/${event.id}/floors/${f.id}`, { method: 'DELETE' }),
    'Floor removed',
  );

  const commit = (roomId: string, area: MapArea) =>
    floor && patchRoom.mutate({ id: roomId, body: { floorId: floor.id, area } });

  return (
    <>
      <PageHeader
        title="Venue map"
        description="Upload a floor plan, then draw where each room is. Attendees get a 3D map with what's on in every room."
        actions={
          <Button variant="primary" onClick={() => setAddingFloor(true)}>
            <Plus className="size-4" aria-hidden /> Add floor
          </Button>
        }
      />

      {floors.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No floor plan yet"
          body="Upload an image of the floor plan — a PDF export or even a photo of the evacuation plan works."
          action={
            <Button variant="primary" onClick={() => setAddingFloor(true)}>
              Upload a floor plan
            </Button>
          }
        />
      ) : (
        floor && (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex flex-wrap gap-1 rounded-full bg-bg p-1"
                  role="tablist"
                  aria-label="Floors"
                >
                  {floors.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={f.id === floor.id}
                      onClick={() => setFloorId(f.id)}
                      className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${f.id === floor.id ? 'bg-accent text-on-accent' : 'text-ink-2 hover:bg-surface'}`}
                    >
                      {localize(f.name)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <FloorModelButton floor={floor} />
                  <div
                    className="flex rounded-full border-[1.5px] border-line bg-card p-0.5"
                    role="group"
                    aria-label="View"
                  >
                    {(['2d', '3d'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={view === v}
                        disabled={v === '3d' && !webgl}
                        onClick={() => setView(v)}
                        className={`h-8 rounded-full px-3 text-xs font-medium uppercase transition-colors disabled:opacity-40 ${view === v ? 'bg-surface-2 text-ink' : 'text-ink-3 hover:text-ink'}`}
                      >
                        {v === '2d' ? 'Edit' : '3D preview'}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      const ok = await confirm({
                        title: `Remove ${localize(floor.name)}?`,
                        body: 'Rooms placed on it stay, but disappear from the map until you place them again.',
                        confirmLabel: 'Remove floor',
                        tone: 'danger',
                      });
                      if (ok) removeFloor.mutate(floor);
                    }}
                  >
                    <Trash2 className="size-3.5" aria-hidden /> Floor
                  </Button>
                </div>
              </div>

              {view === '3d' && webgl ? (
                <div className="h-[60vh] min-h-[360px] overflow-hidden rounded-md border border-line bg-surface">
                  <MapErrorBoundary
                    fallback={
                      <p className="grid h-full place-items-center p-6 text-center text-sm text-ink-2">
                        3D preview is unavailable here (the plan image could not be loaded or WebGL
                        failed). The 2D editor still works.
                      </p>
                    }
                  >
                    <VenueScene
                      floors={floors}
                      rooms={data.rooms}
                      colors={readZoneColors()}
                      selectedKey={selected?.key ?? null}
                      onSelect={(key) =>
                        setSelectedId(data.rooms.find((r) => r.key === key)?.id ?? null)
                      }
                      label={(room) => ({ name: localize(room.name) })}
                    />
                  </MapErrorBoundary>
                </div>
              ) : (
                <>
                  <PlanCanvas
                    floor={floor}
                    rooms={data.rooms}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    onCommit={commit}
                  />
                  <p className="text-xs text-ink-3">
                    {selected
                      ? `Placing ${localize(selected.name)}: drag on the plan to draw its area, drag it to move, use the corners to resize. Arrow keys nudge it.`
                      : 'Pick a room on the right, then draw it on the plan.'}
                  </p>
                </>
              )}
            </div>

            <aside className="space-y-4">
              <Card title="Rooms">
                <ul className="-mx-2 max-h-[46vh] space-y-0.5 overflow-y-auto">
                  {data.rooms.map((room) => {
                    const placedHere = room.floorId === floor.id && room.area;
                    const placedElsewhere = room.floorId && room.floorId !== floor.id && room.area;
                    return (
                      <li key={room.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(room.id === selectedId ? null : room.id)}
                          aria-pressed={room.id === selectedId}
                          className={`flex w-full items-center gap-2.5 rounded-sm px-2 py-2 text-left text-sm transition-colors ${
                            room.id === selectedId ? 'bg-surface-2' : 'hover:bg-surface'
                          }`}
                        >
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ background: `var(--color-zone-${room.zone})` }}
                            aria-hidden
                          />
                          <span className="min-w-0 flex-1 truncate">{localize(room.name)}</span>
                          <span className="shrink-0 text-xs text-ink-3">
                            {placedHere ? 'placed' : placedElsewhere ? 'other floor' : 'not placed'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Card>

              {selected && (
                <Card title={localize(selected.name)}>
                  <div className="space-y-4">
                    <Field
                      label="Kind of place"
                      tip="Sets the color and icon of this place on the venue map."
                    >
                      {(id) => (
                        <Select
                          id={id}
                          value={selected.zone}
                          onChange={(zone) => patchRoom.mutate({ id: selected.id, body: { zone } })}
                          options={ZONE_KINDS.map((k) => ({ value: k, label: ZONE_LABELS[k] }))}
                        />
                      )}
                    </Field>
                    {selected.area && (
                      <Button
                        size="sm"
                        onClick={() =>
                          patchRoom.mutate({ id: selected.id, body: { floorId: null, area: null } })
                        }
                      >
                        <MapPinOff className="size-3.5" aria-hidden /> Remove from map
                      </Button>
                    )}
                  </div>
                </Card>
              )}
              <ErrorNote error={patchRoom.error} />
            </aside>
          </div>
        )
      )}

      <SidePanel
        open={addingFloor}
        onClose={() => setAddingFloor(false)}
        title="Add floor"
        description="The plan image becomes the floor of the 3D map."
      >
        <FloorForm
          defaultLevel={floors.length ? Math.max(...floors.map((f) => f.level)) + 1 : 0}
          onDone={(created) => {
            setAddingFloor(false);
            setFloorId(created.id);
          }}
        />
      </SidePanel>
    </>
  );
}

function FloorForm({
  defaultLevel,
  onDone,
}: {
  defaultLevel: number;
  onDone: (floor: Floor) => void;
}) {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const toast = useToast();
  const [name, setName] = useState<LocalizedText>(emptyText());
  const [level, setLevel] = useState(String(defaultLevel));
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      let planUrl: string | null = null;
      let aspect = 1.5;
      if (file) {
        const image = await readImage(file);
        aspect = image.aspect;
        planUrl = (
          await adminApi<UploadAssetResult>('/admin/assets', {
            method: 'POST',
            body: { mime: image.mime, data: image.data },
          })
        ).url;
      }
      const floor = await adminApi<Floor>(`/admin/events/${event.id}/floors`, {
        method: 'POST',
        body: { name, level: Number(level), planUrl, aspect },
      });
      toast.success('Floor added — now place rooms on it');
      onDone(floor);
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <LocalizedField
        label="Name"
        tip="Floor name, e.g. “Ground floor”."
        required
        value={name}
        onChange={setName}
      />
      <Field
        label="Level"
        tip="Order of floors: 0 is ground, 1 is first, -1 is basement."
        hint="0 = ground floor, 1 = first floor, -1 = basement"
      >
        {(id) => (
          <TextInput
            id={id}
            type="number"
            min={-5}
            max={50}
            required
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          />
        )}
      </Field>
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-ink-2">Floor plan image</p>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-ink-2 hover:bg-surface">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file
            <img src={preview} alt="Selected plan" className="max-h-40 rounded-sm" />
          ) : (
            <ImageUp className="size-6 text-ink-3" aria-hidden />
          )}
          <span>{file ? file.name : 'PNG, JPEG or WebP, up to 8 MB'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files?.[0] ?? null;
              setFile(chosen);
              setPreview(chosen ? URL.createObjectURL(chosen) : null);
            }}
          />
        </label>
      </div>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" loading={saving}>
        <Box className="size-4" aria-hidden /> Add floor
      </Button>
    </form>
  );
}

/** Upload, replace or remove the floor's GLB model; nodes named after room keys become clickable rooms. */
function FloorModelButton({ floor }: { floor: Floor }) {
  const { event } = useAdminEvent();
  const adminApi = useAdminApi();
  const setModel = useEventAction(
    event.slug,
    async (file: File | null) => {
      let modelUrl: string | null = null;
      if (file) {
        if (file.size > MAX_MODEL_BYTES) throw new Error('The model must be 25 MB or smaller');
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
          reader.onerror = () => reject(new Error('Could not read the file'));
          reader.readAsDataURL(file);
        });
        modelUrl = (
          await adminApi<UploadAssetResult>('/admin/assets', {
            method: 'POST',
            body: { mime: MODEL_MIME, data },
          })
        ).url;
      }
      return adminApi(`/admin/events/${event.id}/floors/${floor.id}`, {
        method: 'PATCH',
        body: { modelUrl },
      });
    },
    (file) => (file ? '3D model uploaded — name its parts after room keys' : '3D model removed'),
  );

  return (
    <>
      <label
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-line px-3 text-xs font-medium text-ink-2 transition-colors hover:bg-surface hover:text-ink focus-within:outline-2 focus-within:outline-accent ${setModel.isPending ? 'pointer-events-none opacity-60' : ''}`}
        title="GLB model of this floor. Name nodes after room keys (e.g. catering) to make them clickable."
      >
        <Box className="size-3.5" aria-hidden />
        {setModel.isPending
          ? 'Uploading…'
          : floor.modelUrl
            ? 'Replace 3D model'
            : 'Upload 3D model'}
        <input
          type="file"
          accept=".glb,model/gltf-binary"
          className="sr-only"
          disabled={setModel.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) setModel.mutate(file);
          }}
        />
      </label>
      {floor.modelUrl && (
        <Button size="sm" variant="ghost" onClick={() => setModel.mutate(null)}>
          Remove model
        </Button>
      )}
    </>
  );
}
