'use client';

import type { Floor, MapArea, Room } from '@eventloop/shared';
import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useLocalize } from '@/i18n/use-localize';
import { resolvePlanUrl } from '../../../map/plan-url';
import { type Handle, type Pt, moveRect, rectFromDrag, resizeRect } from './rect-math';

type Drag =
  | { kind: 'draw'; start: Pt }
  | { kind: 'move'; start: Pt; origin: MapArea }
  | { kind: 'resize'; handle: Handle; origin: MapArea };

const NUDGE = 0.005;

/**
 * 2D editing surface for one floor. With a room selected: drag on empty plan to draw its area,
 * drag the area to move it, drag a corner to resize, arrow keys to nudge. Commits on pointer up.
 */
export function PlanCanvas({
  floor,
  rooms,
  selectedId,
  onSelect,
  onCommit,
}: {
  floor: Floor;
  rooms: Room[];
  selectedId: string | null;
  onSelect: (roomId: string) => void;
  onCommit: (roomId: string, area: MapArea) => void;
}) {
  const localize = useLocalize();
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<MapArea | null>(null);
  const selected = rooms.find((r) => r.id === selectedId) ?? null;

  /** Pointer position as a share of the plan surface (found from the event, so no ref is read during render). */
  const toPt = (e: ReactPointerEvent): Pt => {
    const box = (e.currentTarget as HTMLElement)
      .closest('[data-plan-surface]')!
      .getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  };
  const begin = (e: ReactPointerEvent, next: Drag) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).closest('[data-plan-surface]')!.setPointerCapture(e.pointerId);
    setDrag(next);
  };
  const shownArea = (room: Room) =>
    room.id === selectedId && draft ? draft : room.floorId === floor.id ? room.area : null;

  return (
    <div
      data-plan-surface
      tabIndex={0}
      role="application"
      aria-label={`Floor plan ${localize(floor.name)}. ${selected ? `Editing ${localize(selected.name)}: drag to draw or move, arrow keys to nudge.` : 'Select a room to place it.'}`}
      className={`relative w-full touch-none overflow-hidden rounded-sm border border-line bg-white select-none ${selected ? 'cursor-crosshair' : ''}`}
      style={{ aspectRatio: String(floor.aspect) }}
      onPointerDown={(e) => selected && begin(e, { kind: 'draw', start: toPt(e) })}
      onPointerMove={(e) => {
        if (!drag || !selected) return;
        const pt = toPt(e);
        if (drag.kind === 'draw') setDraft(rectFromDrag(drag.start, pt));
        if (drag.kind === 'move')
          setDraft(moveRect(drag.origin, pt.x - drag.start.x, pt.y - drag.start.y));
        if (drag.kind === 'resize') setDraft(resizeRect(drag.origin, drag.handle, pt));
      }}
      onPointerUp={() => {
        if (selected && draft) onCommit(selected.id, draft);
        setDrag(null);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        const area = selected?.floorId === floor.id ? selected.area : null;
        if (!selected || !area) return;
        const step = e.shiftKey ? NUDGE * 4 : NUDGE;
        const delta = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        }[e.key];
        if (!delta) return;
        e.preventDefault();
        onCommit(selected.id, moveRect(area, delta[0]!, delta[1]!));
      }}
    >
      {floor.planUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- plans may be served by the API host
        <img
          src={resolvePlanUrl(floor.planUrl)}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-fill"
        />
      )}
      {rooms.map((room) => {
        const area = shownArea(room);
        if (!area) return null;
        const isSelected = room.id === selectedId;
        return (
          <div
            key={room.id}
            onPointerDown={(e) => {
              if (!isSelected) {
                e.stopPropagation();
                onSelect(room.id);
                return;
              }
              begin(e, { kind: 'move', start: toPt(e), origin: area });
            }}
            className={`absolute rounded-[4px] border-2 ${isSelected ? 'z-10 cursor-move' : 'cursor-pointer opacity-70 hover:opacity-100'}`}
            style={{
              left: `${area.x * 100}%`,
              top: `${area.y * 100}%`,
              width: `${area.w * 100}%`,
              height: `${area.h * 100}%`,
              borderColor: `var(--color-zone-${room.zone})`,
              background: `color-mix(in oklab, var(--color-zone-${room.zone}) ${isSelected ? 45 : 28}%, transparent)`,
            }}
          >
            <span className="pointer-events-none absolute top-0.5 left-1 max-w-full truncate text-[10px] font-medium text-black/80">
              {localize(room.name)}
            </span>
            {isSelected &&
              (['nw', 'ne', 'sw', 'se'] as const).map((handle) => (
                <span
                  key={handle}
                  onPointerDown={(e) => begin(e, { kind: 'resize', handle, origin: area })}
                  className="absolute size-3 rounded-full border-2 border-white bg-black shadow"
                  style={{
                    [handle.startsWith('n') ? 'top' : 'bottom']: -6,
                    [handle.endsWith('w') ? 'left' : 'right']: -6,
                    cursor: handle === 'nw' || handle === 'se' ? 'nwse-resize' : 'nesw-resize',
                  }}
                />
              ))}
          </div>
        );
      })}
    </div>
  );
}
