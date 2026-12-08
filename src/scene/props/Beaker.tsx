import { useMemo } from 'react';
import * as THREE from 'three';
import { createBorosilicateGlass } from '../materials';

interface BeakerProps {
  radius?: number;
  height?: number;
  fill?: number; // 0..1
  liquidColor?: string;
  liquidOpacity?: number;
  position?: [number, number, number];
}

/** Static borosilicate beaker (Slice 1 prop — Slice 2's LiquidBeaker adds the viscosity/vortex shader). */
export function Beaker({
  radius = 0.045,
  height = 0.11,
  fill = 0.55,
  liquidColor = '#dff3ff',
  liquidOpacity = 0.55,
  position = [0, 0, 0],
}: BeakerProps) {
  const glass = useMemo(() => createBorosilicateGlass(), []);
  const geometry = useMemo(() => {
    const t = Math.max(0.0025, radius * 0.06);
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(radius - t, 0),
      new THREE.Vector2(radius, t),
      new THREE.Vector2(radius, height),
      new THREE.Vector2(radius + t * 1.2, height + t * 0.4),
      new THREE.Vector2(radius - t * 0.4, height + t * 0.6),
      new THREE.Vector2(radius - t, height - t),
      new THREE.Vector2(radius - t, t * 1.6),
      new THREE.Vector2(0, t * 1.6),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, [radius, height]);

  const liquidH = Math.max(0.001, (height - 0.01) * fill);
  return (
    <group position={position}>
      <mesh geometry={geometry} material={glass} castShadow />
      {/* graduation marks */}
      {[0.3, 0.5, 0.7].map((f) => (
        <mesh key={f} position={[0, height * f, radius + 0.0006]}>
          <planeGeometry args={[radius * 0.35, 0.0016]} />
          <meshBasicMaterial color="#9fb4c2" transparent opacity={0.7} />
        </mesh>
      ))}
      {fill > 0 && (
        <mesh position={[0, liquidH / 2 + 0.004, 0]}>
          <cylinderGeometry args={[radius * 0.9, radius * 0.9, liquidH, 40]} />
          <meshPhysicalMaterial
            color={liquidColor}
            transparent
            opacity={liquidOpacity}
            roughness={0.1}
            transmission={0.6}
            ior={1.333}
            thickness={0.05}
          />
        </mesh>
      )}
    </group>
  );
}
