import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useLabStore } from '../store/useLabStore';
import { playerRuntime } from '../store/playerRuntime';
import { CHARACTER_HEIGHT_M, CHARACTER_MODELS } from '../config/assets';
import { useResolvedAsset } from '../hooks/useResolvedAsset';
import {
  lerpAngle,
  nearestInteractable,
  dampAlpha,
  obstacleRects,
  stationApproachPoint,
  stepPlayer,
  walkableRects,
  zoneOf,
} from '../engine/spatial';
import { computeGroundFit } from './utils/groundFit';
import { PALETTE } from './materials';

// ── Model loading with graceful fallback ─────────────────────────────────────

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[CharacterController] GLB failed to load, using fallback avatar.', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GlbAvatar({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const c = cloneSkinned(scene);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);
  // Auto-ground: scale to chemist height and put the lowest vertex on y = 0.
  const fit = useMemo(() => computeGroundFit(model, CHARACTER_HEIGHT_M), [model]);
  return (
    <group position={fit.offset} scale={fit.scale}>
      <primitive object={model} />
    </group>
  );
}

/** Procedural stylized chemist used while models load or when they are absent. */
function FallbackAvatar({ ppe }: { ppe: boolean }) {
  const skin = '#f3d2c1';
  const top = ppe ? '#ffffff' : PALETTE.rose;
  const glove = ppe ? '#8fb7ff' : skin;
  return (
    <group>
      {/* legs */}
      {[-0.09, 0.09].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.62, 6, 12]} />
          <meshStandardMaterial color="#5b6b8c" roughness={0.8} />
        </mesh>
      ))}
      {/* torso / lab coat */}
      <mesh position={[0, ppe ? 0.98 : 1.06, 0]} castShadow>
        <capsuleGeometry args={[0.19, ppe ? 0.58 : 0.38, 8, 16]} />
        <meshStandardMaterial color={top} roughness={0.75} />
      </mesh>
      {ppe && (
        <mesh position={[0, 1.18, 0.17]}>
          <boxGeometry args={[0.02, 0.38, 0.02]} />
          <meshStandardMaterial color="#e8e2e6" />
        </mesh>
      )}
      {/* arms + hands */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.25, 1.2, 0]} rotation={[0, 0, s * 0.12]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.36, 6, 10]} />
            <meshStandardMaterial color={top} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.45, 0]} castShadow>
            <sphereGeometry args={[0.06, 12, 10]} />
            <meshStandardMaterial color={glove} roughness={ppe ? 0.35 : 0.7} />
          </mesh>
        </group>
      ))}
      {/* head + hair */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.15, 24, 18]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.55, -0.02]} castShadow>
        <sphereGeometry args={[0.158, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#4a3428" roughness={0.9} />
      </mesh>
      {/* safety goggles */}
      {ppe && (
        <group position={[0, 1.52, 0.11]}>
          <mesh>
            <boxGeometry args={[0.26, 0.07, 0.06]} />
            <meshPhysicalMaterial color="#cdeafe" transmission={0.6} roughness={0.1} transparent opacity={0.7} />
          </mesh>
          <mesh position={[0, 0, -0.11]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.15, 0.008, 6, 24]} />
            <meshStandardMaterial color={PALETTE.bunsen} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Avatar() {
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const ppeUrl = useResolvedAsset(CHARACTER_MODELS.ppe);
  const casualUrl = useResolvedAsset(CHARACTER_MODELS.casual);
  const url = ppe ? ppeUrl : casualUrl;
  const fallback = <FallbackAvatar ppe={ppe} />;
  if (!url) return fallback;
  return (
    <ModelErrorBoundary key={url} fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbAvatar url={url} />
      </Suspense>
    </ModelErrorBoundary>
  );
}

// ── Controller ───────────────────────────────────────────────────────────────

const KEY_AXES: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function CharacterController() {
  const root = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Mesh>(null);
  const yawVisual = useRef(playerRuntime.yaw);
  const cameraMode = useLabStore((s) => s.cameraMode);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = useLabStore.getState();
    const rt = playerRuntime;

    if (s.cameraMode === 'ROOM_WALK') {
      let ax = 0;
      let az = 0;
      rt.keys.forEach((k) => {
        const a = KEY_AXES[k];
        if (a) {
          ax += a[0];
          az += a[1];
        }
      });
      ax += rt.stick.x;
      az += rt.stick.z;
      if ((ax !== 0 || az !== 0) && s.selectedStationId) s.selectStation(null);

      const res = stepPlayer({
        position: rt.position,
        yaw: rt.yaw,
        axis: { x: ax, z: az },
        walkTarget: rt.walkTarget,
        dt,
        walkable: walkableRects(s.hasPpeEquipped),
        obstacles: obstacleRects(s.gridLayout),
      });
      if (rt.walkTarget && !res.walkTarget && ax === 0 && az === 0) {
        const cb = rt.onArrive;
        rt.onArrive = null;
        rt.walkTarget = null;
        if (res.arrived && cb) cb();
      } else {
        rt.walkTarget = res.walkTarget;
        if (!res.walkTarget) rt.onArrive = null;
      }
      rt.position = res.position;
      if (res.moving) rt.yaw = res.yaw;
      rt.moving = res.moving;
      s.setPlayerZone(zoneOf(rt.position));

      // "Focus Bench" becomes available when standing at the selected station,
      // or (phone tool button) when the chemist has simply walked up to one.
      const sel = s.selectedStationId ? s.gridLayout.find((i) => i.id === s.selectedStationId) : null;
      const walkedUp = nearestInteractable(rt.position, s.gridLayout, s.hasPpeEquipped);
      if (sel) {
        const ap = stationApproachPoint(sel);
        s.setNearStation(Math.hypot(ap.x - rt.position.x, ap.z - rt.position.z) < 0.45 ? sel.id : null);
      } else s.setNearStation(walkedUp?.kind === 'station' && !rt.walkTarget ? walkedUp.id : null);
      s.setNearGown(walkedUp?.kind === 'gown' && !s.gowningStep ? walkedUp.fixture : null);
    } else {
      rt.moving = false;
    }

    if (root.current) {
      root.current.position.set(rt.position.x, 0, rt.position.z);
      yawVisual.current = lerpAngle(yawVisual.current, rt.yaw, dampAlpha(12, dt));
      root.current.rotation.y = yawVisual.current;
    }
    if (bob.current) {
      const t = state.clock.elapsedTime;
      const target = rt.moving ? Math.abs(Math.sin(t * 9)) * 0.045 : Math.sin(t * 1.6) * 0.006;
      bob.current.position.y += (target - bob.current.position.y) * dampAlpha(18, dt);
      bob.current.rotation.z = rt.moving ? Math.sin(t * 9) * 0.035 : 0;
    }
    if (marker.current) {
      const wt = rt.walkTarget;
      marker.current.visible = !!wt && s.cameraMode === 'ROOM_WALK';
      if (wt) {
        marker.current.position.set(wt.x, 0.015, wt.z);
        marker.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 6) * 0.12);
      }
    }
  });

  // Hidden on the title desk and while the camera is macro-focused on a bench.
  const visible = cameraMode === 'ROOM_WALK' || cameraMode === 'GRID_EDIT';
  return (
    <>
      <group ref={root} visible={visible}>
        <group ref={bob}>
          <Avatar />
        </group>
        {/* soft contact blob */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[0.32, 32]} />
          <meshBasicMaterial color="#231f22" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      </group>
      <mesh ref={marker} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.16, 0.22, 32]} />
        <meshBasicMaterial color={PALETTE.rose} transparent opacity={0.85} depthWrite={false} />
      </mesh>
    </>
  );
}
