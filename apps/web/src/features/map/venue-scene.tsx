'use client';

import type { Floor, Room, ZoneKind } from '@eventloop/shared';
import { Edges, Html, OrbitControls, useTexture } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { SRGBColorSpace, Vector3, type Mesh } from 'three';
import { resolvePlanUrl } from './plan-url';
import { type FloorLayout, zoneLayout } from './zone-layout';

export interface VenueSceneProps {
  floors: Floor[];
  rooms: Room[];
  colors: Record<ZoneKind, string>;
  selectedKey: string | null;
  onSelect: (roomKey: string | null) => void;
  /** Label shown on each zone: localized name, plus what's on now when relevant. */
  label: (room: Room) => { name: string; now?: string };
}

const CAMERA_OFFSET = new Vector3(0, 14, 15);

/** The part of drei's OrbitControls the camera rig needs. */
interface ControlsHandle {
  target: Vector3;
  update(): void;
}

/** Procedural 3D venue: plan images as floors, rooms as translucent blocks. Client-only (WebGL). */
export default function VenueScene(props: VenueSceneProps) {
  return (
    <Canvas camera={{ position: [0, 20, 22], fov: 40 }} dpr={[1, 2]} className="touch-none">
      <ambientLight intensity={1.4} />
      <directionalLight position={[10, 20, 8]} intensity={1.2} />
      <Suspense fallback={null}>
        <Venue {...props} />
      </Suspense>
    </Canvas>
  );
}

function Venue({ floors, rooms, colors, selectedKey, onSelect, label }: VenueSceneProps) {
  const layout = useMemo(() => zoneLayout(floors, rooms), [floors, rooms]);
  const controls = useRef<ControlsHandle>(null);
  const selected = layout.zones.find((z) => z.room.key === selectedKey);

  return (
    <>
      <OrbitControls
        ref={controls as never}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={8}
        maxDistance={48}
        maxPolarAngle={1.25}
        target={[0, 0, 0]}
      />
      <CameraRig target={selected ? new Vector3(...selected.center) : null} controls={controls} />
      {layout.floors.map((f) => (
        <FloorPlane key={f.floor.id} layout={f} onClick={() => onSelect(null)} />
      ))}
      {layout.zones.map((zone) => {
        const isSelected = zone.room.key === selectedKey;
        const text = label(zone.room);
        return (
          <group key={zone.room.id} position={zone.center}>
            <ZoneBlock
              size={zone.size}
              color={colors[zone.room.zone]}
              selected={isSelected}
              dimmed={Boolean(selectedKey) && !isSelected}
              onClick={() => onSelect(zone.room.key)}
            />
            <Html
              center
              position={[0, zone.size[1] / 2 + 0.35, 0]}
              zIndexRange={[20, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <div
                className={`rounded-full border px-2.5 py-1 text-center text-[11px] leading-tight whitespace-nowrap shadow-sm transition-transform duration-300 ${
                  isSelected
                    ? 'scale-110 border-ink bg-ink text-bg'
                    : 'border-line bg-bg/90 text-ink backdrop-blur'
                }`}
              >
                <span className="font-medium">{text.name}</span>
                {text.now && <span className="block opacity-70">{text.now}</span>}
              </div>
            </Html>
          </group>
        );
      })}
    </>
  );
}

function FloorPlane({ layout, onClick }: { layout: FloorLayout; onClick: () => void }) {
  return (
    <group position={[0, layout.y, 0]}>
      {layout.floor.planUrl ? (
        <PlanTexture
          url={resolvePlanUrl(layout.floor.planUrl)}
          width={layout.width}
          depth={layout.depth}
          onClick={onClick}
        />
      ) : (
        <mesh rotation-x={-Math.PI / 2} onClick={onClick}>
          <planeGeometry args={[layout.width, layout.depth]} />
          <meshStandardMaterial color="#d9d9de" />
        </mesh>
      )}
    </group>
  );
}

function PlanTexture({
  url,
  width,
  depth,
  onClick,
}: {
  url: string;
  width: number;
  depth: number;
  onClick: () => void;
}) {
  const texture = useTexture(url, (loaded) => {
    loaded.colorSpace = SRGBColorSpace;
    loaded.anisotropy = 8;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} onClick={onClick}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function ZoneBlock({
  size,
  color,
  selected,
  dimmed,
  onClick,
}: {
  size: [number, number, number];
  color: string;
  selected: boolean;
  dimmed: boolean;
  onClick: () => void;
}) {
  const mesh = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  // Selected zone breathes gently so it's easy to find after the camera moves.
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const target = selected ? 1 + Math.sin(clock.elapsedTime * 3) * 0.08 : 1;
    mesh.current.scale.y += (target - mesh.current.scale.y) * 0.15;
  });

  return (
    <mesh
      ref={mesh}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        transparent
        opacity={dimmed ? 0.25 : selected || hovered ? 0.9 : 0.7}
      />
      <Edges color={color} />
    </mesh>
  );
}

/** Eases the camera to the selected zone once, then hands control back to the user. */
function CameraRig({
  target,
  controls,
}: {
  target: Vector3 | null;
  controls: React.RefObject<ControlsHandle | null>;
}) {
  const { camera } = useThree();
  const flying = useRef(false);
  const goal = useRef({ target: new Vector3(), position: new Vector3() });
  const key = target ? target.toArray().join(',') : '';

  useEffect(() => {
    if (!target) return;
    goal.current.target.copy(target).setY(0);
    goal.current.position.copy(target).setY(0).add(CAMERA_OFFSET);
    flying.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the target point changes
  }, [key]);

  useFrame(() => {
    if (!flying.current || !controls.current) return;
    controls.current.target.lerp(goal.current.target, 0.08);
    camera.position.lerp(goal.current.position, 0.08);
    controls.current.update();
    if (camera.position.distanceTo(goal.current.position) < 0.05) flying.current = false;
  });

  return null;
}
