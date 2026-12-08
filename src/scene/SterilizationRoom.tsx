import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useLabStore } from '../store/useLabStore';
import { walkPlayerTo, playerRuntime } from '../store/playerRuntime';
import {
  AIRLOCK_BOUNDS,
  AIRLOCK_FIXTURES,
  DOOR_HALF_WIDTH,
  DOOR_HEIGHT,
  PARTITION_Z,
  WALL_HEIGHT,
} from '../config/world';
import { dampAlpha } from '../engine/spatial';
import { PALETTE, createFrostedGlass, steelProps } from './materials';

const A = AIRLOCK_BOUNDS;
const AW = A.maxX - A.minX;
const AD = A.maxZ - A.minZ;
const ACX = (A.maxX + A.minX) / 2;
const ACZ = (A.maxZ + A.minZ) / 2;

function Wall({ position, rotationY, width, height }: { position: [number, number, number]; rotationY: number; width: number; height: number }) {
  return (
    <mesh position={position} rotation={[0, rotationY, 0]} receiveShadow>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial color={PALETTE.wallAirlock} roughness={0.85} side={THREE.FrontSide} />
    </mesh>
  );
}

/** Interact with a gowning fixture: walk over, then start the PPE sequence. */
function useGowningFixture(approach: { x: number; z: number }, faceYaw: number) {
  const [hovered, setHovered] = useState(false);
  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      const s = useLabStore.getState();
      if (s.cameraMode !== 'ROOM_WALK' || s.hasPpeEquipped || s.gowningStep) return;
      walkPlayerTo(approach, () => {
        playerRuntime.yaw = faceYaw;
        useLabStore.getState().beginGowning();
      });
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(true);
      if (!useLabStore.getState().hasPpeEquipped) document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      setHovered(false);
      document.body.style.cursor = 'auto';
    },
  };
  return { hovered, handlers };
}

function FixtureLabel({ y, title, hovered }: { y: number; title: string; hovered: boolean }) {
  const cameraMode = useLabStore((s) => s.cameraMode);
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const zone = useLabStore((s) => s.playerZone);
  if (cameraMode !== 'ROOM_WALK' || zone !== 'AIRLOCK') return null;
  return (
    <Html position={[0, y, 0]} center distanceFactor={8} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div
        className={`whitespace-nowrap rounded-full border px-3 py-1 text-[13px] font-semibold shadow-sm ${
          ppe ? 'border-mint bg-white text-mint' : hovered ? 'border-rose bg-rose text-white' : 'border-line bg-white/90 text-ink'
        }`}
      >
        {ppe ? `${title} · PPE ✓` : `${title} · click to gown up`}
      </div>
    </Html>
  );
}

function PpeLocker() {
  const f = AIRLOCK_FIXTURES.locker;
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const gowning = useLabStore((s) => s.gowningStep);
  const { hovered, handlers } = useGowningFixture(f.approach, -Math.PI / 2);
  return (
    <group position={[f.x, 0, f.z]} {...handlers}>
      {/* body: doors face +X */}
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[f.w, 2.0, f.d]} />
        <meshStandardMaterial {...steelProps} color={hovered && !ppe ? '#e6e9ee' : '#dfe3e8'} />
      </mesh>
      {[-f.d / 4, f.d / 4].map((z) => (
        <group key={z} position={[f.w / 2 + 0.002, 0, z]}>
          <mesh position={[0, 1.0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[f.d / 2 - 0.04, 1.9]} />
            <meshStandardMaterial color="#eef1f4" metalness={0.5} roughness={0.35} />
          </mesh>
          {[1.6, 1.55, 1.5].map((y) => (
            <mesh key={y} position={[0.001, y, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.3, 0.012]} />
              <meshBasicMaterial color={PALETTE.steelDark} />
            </mesh>
          ))}
          <mesh position={[0.02, 1.05, z > 0 ? -0.25 : 0.25]}>
            <boxGeometry args={[0.03, 0.18, 0.025]} />
            <meshStandardMaterial color={PALETTE.rose} />
          </mesh>
        </group>
      ))}
      {/* hanging lab coat + goggles (taken when gowned) */}
      {!ppe && !gowning && (
        <group position={[f.w / 2 + 0.12, 0, -f.d / 2 - 0.05]}>
          <mesh position={[0, 1.25, 0]} castShadow>
            <boxGeometry args={[0.06, 0.85, 0.42]} />
            <meshStandardMaterial color="#ffffff" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.7, 0]}>
            <torusGeometry args={[0.05, 0.006, 8, 16]} />
            <meshStandardMaterial {...steelProps} />
          </mesh>
        </group>
      )}
      <FixtureLabel y={2.35} title="PPE Locker" hovered={hovered} />
    </group>
  );
}

function SanitizationSink() {
  const f = AIRLOCK_FIXTURES.sink;
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const { hovered, handlers } = useGowningFixture(f.approach, Math.PI / 2);
  return (
    <group position={[f.x, 0, f.z]} {...handlers}>
      <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
        <boxGeometry args={[f.w, 0.86, f.d]} />
        <meshStandardMaterial color={hovered && !ppe ? '#ffffff' : PALETTE.benchWhite} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow>
        <boxGeometry args={[f.w + 0.04, 0.04, f.d + 0.04]} />
        <meshStandardMaterial {...steelProps} />
      </mesh>
      {/* basin */}
      <mesh position={[-0.03, 0.885, 0]}>
        <boxGeometry args={[0.42, 0.02, 0.6]} />
        <meshStandardMaterial color="#b8c2ca" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* gooseneck faucet */}
      <mesh position={[0.22, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.32, 12]} />
        <meshStandardMaterial {...steelProps} />
      </mesh>
      <mesh position={[0.12, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.1, 0.014, 10, 20, Math.PI]} />
        <meshStandardMaterial {...steelProps} />
      </mesh>
      {/* wall sanitizer dispenser */}
      <group position={[f.w / 2 - 0.05, 1.45, -0.4]}>
        <mesh castShadow>
          <boxGeometry args={[0.1, 0.24, 0.14]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.051, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.1, 0.1]} />
          <meshStandardMaterial color={PALETTE.bunsen} />
        </mesh>
      </group>
      <FixtureLabel y={1.75} title="Hand Sink" hovered={hovered} />
    </group>
  );
}

function AirlockDoors() {
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const frosted = useMemo(() => createFrostedGlass(), []);
  const panelW = DOOR_HALF_WIDTH;

  useFrame((_, dt) => {
    const open = useLabStore.getState().hasPpeEquipped;
    const a = dampAlpha(4, dt);
    const lx = open ? -DOOR_HALF_WIDTH * 1.45 : -panelW / 2;
    if (left.current) left.current.position.x += (lx - left.current.position.x) * a;
    if (right.current) right.current.position.x += (-lx - right.current.position.x) * a;
  });

  const ledColor = ppe ? PALETTE.mint : PALETTE.red;
  return (
    <group position={[0, 0, PARTITION_Z]}>
      <mesh ref={left} position={[-panelW / 2, DOOR_HEIGHT / 2, 0]} material={frosted} castShadow>
        <boxGeometry args={[panelW, DOOR_HEIGHT, 0.04]} />
      </mesh>
      <mesh ref={right} position={[panelW / 2, DOOR_HEIGHT / 2, 0]} material={frosted} castShadow>
        <boxGeometry args={[panelW, DOOR_HEIGHT, 0.04]} />
      </mesh>
      {/* steel frame */}
      {[-DOOR_HALF_WIDTH - 0.03, DOOR_HALF_WIDTH + 0.03].map((x) => (
        <mesh key={x} position={[x, DOOR_HEIGHT / 2, 0]}>
          <boxGeometry args={[0.06, DOOR_HEIGHT, 0.1]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
      ))}
      <mesh position={[0, DOOR_HEIGHT + 0.03, 0]}>
        <boxGeometry args={[DOOR_HALF_WIDTH * 2 + 0.12, 0.06, 0.1]} />
        <meshStandardMaterial {...steelProps} />
      </mesh>
      {/* LED status bars (both faces) */}
      {[0.065, -0.065].map((z) => (
        <mesh key={z} position={[0, DOOR_HEIGHT + 0.14, z]}>
          <boxGeometry args={[1.1, 0.05, 0.02]} />
          <meshBasicMaterial color={ledColor} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, DOOR_HEIGHT + 0.2, 0.3]} color={ledColor} intensity={0.6} distance={2.5} />
    </group>
  );
}

export function SterilizationRoom() {
  const zone = useLabStore((s) => s.playerZone);

  const onFloorClick = (e: ThreeEvent<MouseEvent>) => {
    const s = useLabStore.getState();
    if (s.cameraMode !== 'ROOM_WALK') return;
    e.stopPropagation();
    s.selectStation(null);
    walkPlayerTo({ x: e.point.x, z: e.point.z });
  };

  const h = WALL_HEIGHT;
  const sideSeg = A.maxX - DOOR_HALF_WIDTH;
  return (
    <group>
      {/* tiled floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ACX, 0, ACZ]} receiveShadow onClick={onFloorClick}>
        <planeGeometry args={[AW, AD]} />
        <meshStandardMaterial color={PALETTE.tile} roughness={0.35} metalness={0.05} />
      </mesh>
      <gridHelper args={[AW, AW * 2, '#d3dee5', '#d3dee5']} position={[ACX, 0.003, ACZ]} scale={[1, 1, AD / AW]} />
      {/* sticky decon mat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, PARTITION_Z + 0.7]}>
        <planeGeometry args={[1.8, 0.9]} />
        <meshStandardMaterial color="#cfe9f7" roughness={0.9} />
      </mesh>

      {/* walls (inward-facing) */}
      <Wall position={[ACX, h / 2, A.maxZ]} rotationY={Math.PI} width={AW} height={h} />
      <Wall position={[A.minX, h / 2, ACZ]} rotationY={Math.PI / 2} width={AD} height={h} />
      <Wall position={[A.maxX, h / 2, ACZ]} rotationY={-Math.PI / 2} width={AD} height={h} />
      {/* partition, airlock face — only while the player is in here so it never blocks the lab view */}
      {zone === 'AIRLOCK' && (
        <group>
          <Wall position={[-(DOOR_HALF_WIDTH + sideSeg / 2), h / 2, PARTITION_Z + 0.03]} rotationY={0} width={sideSeg} height={h} />
          <Wall position={[DOOR_HALF_WIDTH + sideSeg / 2, h / 2, PARTITION_Z + 0.03]} rotationY={0} width={sideSeg} height={h} />
          <Wall
            position={[0, DOOR_HEIGHT + (h - DOOR_HEIGHT) / 2, PARTITION_Z + 0.03]}
            rotationY={0}
            width={DOOR_HALF_WIDTH * 2}
            height={h - DOOR_HEIGHT}
          />
        </group>
      )}

      <PpeLocker />
      <SanitizationSink />
      <AirlockDoors />
    </group>
  );
}
