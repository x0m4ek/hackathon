'use client';

import type { Floor, Room, ZoneKind } from '@eventloop/shared';
import { resolvePlanUrl } from './plan-url';

/** 2D plan with zone outlines for browsers without WebGL. Same data and interactions as the 3D view. */
export function PlanFallback({
  floors,
  rooms,
  selectedKey,
  onSelect,
  label,
}: {
  floors: Floor[];
  rooms: Room[];
  selectedKey: string | null;
  onSelect: (roomKey: string | null) => void;
  label: (room: Room) => { name: string };
}) {
  const sorted = [...floors].sort((a, b) => b.level - a.level);
  return (
    <div className="space-y-4 p-3">
      {sorted.map((floor) => (
        <figure
          key={floor.id}
          className="relative overflow-hidden rounded-sm bg-white"
          style={{ aspectRatio: String(floor.aspect) }}
        >
          {floor.planUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- plan images can come from the API host
            <img
              src={resolvePlanUrl(floor.planUrl)}
              alt=""
              className="absolute inset-0 size-full object-fill"
            />
          )}
          {rooms
            .filter((r) => r.floorId === floor.id && r.area)
            .map((room) => {
              const a = room.area!;
              const selected = room.key === selectedKey;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => onSelect(room.key)}
                  aria-pressed={selected}
                  aria-label={label(room).name}
                  className={`absolute rounded-[4px] border-2 transition-opacity ${selected ? 'opacity-90' : 'opacity-60 hover:opacity-80'}`}
                  style={{
                    left: `${a.x * 100}%`,
                    top: `${a.y * 100}%`,
                    width: `${a.w * 100}%`,
                    height: `${a.h * 100}%`,
                    borderColor: `var(--color-zone-${room.zone satisfies ZoneKind})`,
                    background: `color-mix(in oklab, var(--color-zone-${room.zone}) 35%, transparent)`,
                  }}
                />
              );
            })}
        </figure>
      ))}
    </div>
  );
}
