'use client';

import type { Floor, Room, ZoneKind } from '@eventloop/shared';
import { Edges, Html, OrbitControls, useGLTF, useTexture } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Box3,
  Color,
  Mesh,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { imageSrc } from '@/lib/image-url';
import { findRoomKey, fitToPlan, normalizeNodeName, planBounds } from './model-binding';
import { type FloorLayout, zoneLayout } from './zone-layout';

export interface VenueSceneProps {
  floors: Floor[];
  rooms: Room[];
  colors: Record<ZoneKind, string>;
  selectedKey: string | null;
  onSelect: (roomKey: string | null) => void;
  /** Label shown on each zone: localized name, plus what's on now when relevant. */
  label: (room: Room) => { name: string; now?: string };
  /** Show only this floor; null shows the whole building as an exploded stack. */
  floorId?: string | null;
  /** Caption beside each floor in the stacked view, e.g. "1st floor · 3 places". */
  floorLabel?: (floor: Floor) => string;
}

const CAMERA_OFFSET = new Vector3(-6, 12, 11);

/** The part of drei's OrbitControls the camera rig needs. */
interface ControlsHandle {
  target: Vector3;
  update(): void;
}

/** Procedural 3D venue: plan images as floors, rooms as translucent blocks. Client-only (WebGL). */
export default function VenueScene(props: VenueSceneProps) {
  // Events (and the HTML labels) live on this wrapper, so the wheel over a label still zooms
  // instead of scrolling the page.
  const wrapper = useRef<HTMLDivElement>(null!);
  return (
    <div ref={wrapper} className="relative size-full touch-none overscroll-contain select-none">
      {/* Renders on demand: a static venue costs nothing while nobody touches it. Shadows are
          baked once per scene change (see ShadowBake) instead of every frame. */}
      {/* PCF shadows: the soft ones cost a lot per pixel. (Lowering the resolution while the camera
          moves was tried: it looked pixelated and the resize flickered.) */}
      <Canvas
        shadows="percentage"
        frameloop="demand"
        camera={{ position: [-9, 13, 15], fov: 35 }}
        dpr={[1, 1.5]}
        eventSource={wrapper}
        onCreated={({ gl }) => {
          gl.shadowMap.autoUpdate = false;
        }}
      >
        <hemisphereLight args={['#ffffff', '#cfe3bd', 1.3]} />
        <directionalLight
          position={[-14, 26, 12]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
          shadow-bias={-0.0002}
          shadow-normalBias={0.04}
        />
        <Suspense fallback={null}>
          <Venue {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
}

function Venue({
  floors,
  rooms,
  colors,
  selectedKey,
  onSelect,
  label,
  floorId = null,
  floorLabel,
}: VenueSceneProps) {
  const stacked = floorId === null;
  // Stacked floors sit further apart so you can see into each one.
  const layout = useMemo(
    () => zoneLayout(floors, rooms, { floorGap: stacked ? 4.5 : 3 }),
    [floors, rooms, stacked],
  );
  const visible = layout.floors.filter((f) => stacked || f.floor.id === floorId);
  const visibleIds = new Set(visible.map((f) => f.floor.id));
  const focused = stacked ? null : visible[0];
  const controls = useRef<ControlsHandle>(null);
  /** Set while the camera eases to a target; any wheel or drag by the user cancels it. */
  const flyingRef = useRef(false);
  const roomKeys = useMemo(() => new Set(rooms.map((r) => r.key)), [rooms]);
  /** Rooms found as named nodes in a floor's GLB model → top-center of that node, in scene units. */
  const [bound, setBound] = useState<Map<string, [number, number, number]>>(new Map());
  const onBound = useCallback(
    (found: Map<string, [number, number, number]>) =>
      setBound((prev) => new Map([...prev, ...found])),
    [],
  );
  const selectedZone = layout.zones.find((z) => z.room.key === selectedKey);
  const selectedPoint = selectedKey ? (bound.get(selectedKey) ?? selectedZone?.center) : undefined;
  const roomsByKey = useMemo(() => new Map(rooms.map((r) => [r.key, r])), [rooms]);
  // Selectors, not the whole store, so unrelated store updates don't re-render the scene.
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  // Re-bake shadows when what is on screen changes (a floor switch, a model finishing loading).
  const shadowKey = `${[...visibleIds].join()}|${bound.size}`;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- three.js renderer flag, not React state
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [shadowKey, gl, invalidate]);

  return (
    <>
      <OrbitControls
        ref={controls as never}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={8}
        maxDistance={70}
        maxPolarAngle={1.25}
        onStart={() => {
          flyingRef.current = false;
        }}
      />
      <CameraRig
        target={
          selectedPoint
            ? new Vector3(...selectedPoint)
            : focused
              ? new Vector3(0, focused.y, 0)
              : new Vector3(0, ((layout.floors.at(-1)?.y ?? 0) + (layout.floors[0]?.y ?? 0)) / 2, 0)
        }
        controls={controls}
        flyingRef={flyingRef}
        distance={stacked && !selectedPoint ? 2.4 : 1}
      />
      {/* HTML labels stay mounted and are only hidden: unmounting drei's Html during an r3f
          render trips React 19 ("synchronously unmount a root while React was rendering"). */}
      {floorLabel &&
        layout.floors.map((f) => (
          <Html
            key={`label-${f.floor.id}`}
            position={[f.width / 2 + 0.8, f.y + 0.3, f.depth / 2]}
            zIndexRange={[15, 0]}
            style={{ pointerEvents: 'none', display: stacked ? undefined : 'none' }}
          >
            <p className="font-extrabold whitespace-nowrap text-ink uppercase tracking-[0.02em]">
              {floorLabel(f.floor).split(' · ')[0]}
              <span className="block text-xs font-medium tracking-normal text-ink-3 normal-case">
                {floorLabel(f.floor).split(' · ').slice(1).join(' · ')}
              </span>
            </p>
          </Html>
        ))}
      {visible.map((f) =>
        f.floor.modelUrl ? (
          <FloorModel
            key={f.floor.id}
            url={imageSrc(f.floor.modelUrl)}
            layout={f}
            roomKeys={roomKeys}
            selectedKey={selectedKey}
            highlight={selectedKey ? colors[roomsByKey.get(selectedKey)?.zone ?? 'other'] : null}
            onSelect={onSelect}
            onBound={onBound}
          />
        ) : (
          <FloorPlane key={f.floor.id} layout={f} onClick={() => onSelect(null)} />
        ),
      )}
      {[...bound].map(([key, top]) => {
        const room = roomsByKey.get(key);
        if (!room) return null;
        // Stacked view: room labels would float through the floors above, floor captions say enough.
        const hidden = stacked || !room.floorId || !visibleIds.has(room.floorId);
        return (
          <group key={room.id} position={top}>
            <ZoneLabel
              text={label(room)}
              selected={key === selectedKey}
              height={0.4}
              hidden={hidden}
            />
          </group>
        );
      })}
      {layout.zones.map((zone) => {
        if (bound.has(zone.room.key)) return null;
        const shown = !stacked && visibleIds.has(zone.room.floorId ?? '');
        const isSelected = zone.room.key === selectedKey;
        return (
          <group key={zone.room.id} position={zone.center}>
            {shown && (
              <ZoneBlock
                size={zone.size}
                color={colors[zone.room.zone]}
                selected={isSelected}
                dimmed={Boolean(selectedKey) && !isSelected}
                onClick={() => onSelect(zone.room.key)}
              />
            )}
            <ZoneLabel
              text={label(zone.room)}
              selected={isSelected}
              height={zone.size[1] / 2 + 0.35}
              hidden={!shown}
            />
          </group>
        );
      })}
    </>
  );
}

function ZoneLabel({
  text,
  selected,
  height,
  hidden = false,
}: {
  text: { name: string; now?: string };
  selected: boolean;
  height: number;
  hidden?: boolean;
}) {
  return (
    <Html
      center
      position={[0, height, 0]}
      zIndexRange={[20, 0]}
      style={{ pointerEvents: 'none', display: hidden ? 'none' : undefined }}
    >
      <div
        className={`rounded-full border px-2.5 py-1 text-center text-[11px] leading-tight whitespace-nowrap shadow-sm transition-transform duration-300 ${
          selected
            ? 'scale-110 border-ink bg-ink text-bg'
            : 'border-line bg-bg/90 text-ink backdrop-blur'
        }`}
      >
        <span className="font-medium">{text.name}</span>
        {text.now && <span className="block opacity-70">{text.now}</span>}
      </div>
    </Html>
  );
}

/**
 * A floor's GLB model, fitted to the plan footprint. Nodes named after room keys become clickable
 * rooms: they glow when selected and report their position so labels and the camera can find them.
 */
function FloorModel({
  url,
  layout,
  roomKeys,
  selectedKey,
  highlight,
  onSelect,
  onBound,
}: {
  url: string;
  layout: FloorLayout;
  roomKeys: ReadonlySet<string>;
  selectedKey: string | null;
  highlight: string | null;
  onSelect: (roomKey: string | null) => void;
  onBound: (found: Map<string, [number, number, number]>) => void;
}) {
  const { scene } = useGLTF(url, true);
  const group = useRef<Object3D>(null);

  // Own copy with own materials, so highlighting one room never tints shared materials.
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
      if (o instanceof Mesh)
        o.material = Array.isArray(o.material)
          ? o.material.map((m: Material) => m.clone())
          : (o.material as Material).clone();
    });
    return copy;
  }, [scene]);

  const fit = useMemo(() => {
    const box = new Box3().setFromObject(model);
    return fitToPlan(
      planBounds(model.userData) ?? { min: box.min.toArray(), max: box.max.toArray() },
      layout.width,
      layout.depth,
    );
  }, [model, layout.width, layout.depth]);

  useLayoutEffect(() => {
    group.current?.updateMatrixWorld(true);
    const found = new Map<string, [number, number, number]>();
    model.traverse((o) => {
      const key = normalizeNodeName(o.name);
      if (!roomKeys.has(key) || found.has(key)) return;
      const box = new Box3().setFromObject(o);
      const center = box.getCenter(new Vector3());
      found.set(key, [center.x, box.max.y, center.z]);
    });
    onBound(found);
  }, [model, fit, roomKeys, onBound]);

  useEffect(() => {
    const glow = new Color(highlight ?? '#000000');
    model.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const lit = selectedKey !== null && findRoomKey(o, roomKeys) === selectedKey;
      for (const m of [o.material].flat() as MeshStandardMaterial[]) {
        if (!m.emissive) continue;
        m.emissive.copy(lit ? glow : new Color(0));
        m.emissiveIntensity = lit ? 0.6 : 0;
      }
    });
  }, [model, selectedKey, highlight, roomKeys]);

  return (
    <group position={[0, layout.y, 0]}>
      <group ref={group} scale={fit.scale} position={fit.position}>
        <primitive
          object={model}
          onClick={(e: { object: Object3D; delta: number; stopPropagation: () => void }) => {
            e.stopPropagation();
            if (isDrag(e)) return;
            onSelect(findRoomKey(e.object, roomKeys));
          }}
        />
      </group>
    </group>
  );
}

function FloorPlane({ layout, onClick }: { layout: FloorLayout; onClick: () => void }) {
  return (
    <group position={[0, layout.y, 0]}>
      {layout.floor.planUrl ? (
        <PlanTexture
          url={imageSrc(layout.floor.planUrl)}
          width={layout.width}
          depth={layout.depth}
          onClick={onClick}
        />
      ) : (
        <mesh rotation-x={-Math.PI / 2} onClick={(e) => !isDrag(e) && onClick()}>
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
    <mesh rotation-x={-Math.PI / 2} onClick={(e) => !isDrag(e) && onClick()}>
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

  // Selected zone breathes gently so it's easy to find after the camera moves. With an on-demand
  // frame loop it asks for the next frame only while it is moving.
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [selected, invalidate]);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const target = selected ? 1 + Math.sin(clock.elapsedTime * 3) * 0.08 : 1;
    mesh.current.scale.y += (target - mesh.current.scale.y) * 0.15;
    if (selected || Math.abs(target - mesh.current.scale.y) > 0.001) invalidate();
  });

  return (
    <mesh
      ref={mesh}
      onClick={(e) => {
        e.stopPropagation();
        if (!isDrag(e)) onClick();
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

/** r3f fires `click` after a drag too; a rotate/pan that ends on a room must not select it. */
const isDrag = (e: { delta: number }) => e.delta > 6;

/** Eases the camera to the selected zone once, then hands control back to the user. */
function CameraRig({
  target,
  controls,
  flyingRef,
  distance = 1,
}: {
  target: Vector3 | null;
  controls: React.RefObject<ControlsHandle | null>;
  flyingRef: React.RefObject<boolean>;
  /** Multiplier on the usual viewing distance (the stacked building needs to be seen whole). */
  distance?: number;
}) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const goal = useRef({ target: new Vector3(), position: new Vector3() });
  const key = target ? `${target.toArray().join(',')}|${distance}` : '';

  useEffect(() => {
    if (!target) return;
    goal.current.target.copy(target);
    goal.current.position.copy(target).addScaledVector(CAMERA_OFFSET, distance);
    flyingRef.current = true;
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the target point changes
  }, [key]);

  useFrame(() => {
    if (!flyingRef.current || !controls.current) return;
    controls.current.target.lerp(goal.current.target, 0.08);
    camera.position.lerp(goal.current.position, 0.08);
    controls.current.update();
    if (camera.position.distanceTo(goal.current.position) < 0.05) flyingRef.current = false;
    else invalidate();
  });

  return null;
}
