import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { TITLE_DESK_ORIGIN } from '../config/world';
import { Beaker } from './props/Beaker';
import { PALETTE, steelProps } from './materials';
import { makeLcdTexture } from './utils/canvasTexture';

const DESK_H = 0.75;

/** Sunlit off-site desk vignette framed by the TITLE_DESK camera. */
export function TitleDesk() {
  const lcd = useMemo(() => makeLcdTexture(['pH 7.00', 'ATC 25.0°C']), []);
  const o = TITLE_DESK_ORIGIN;
  const [spotTarget] = useState(() => new THREE.Object3D());
  return (
    <group position={[o.x, o.y, o.z]}>
      {/* floor + back wall with a bright window */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color={PALETTE.floor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.5, -1.2]} receiveShadow>
        <planeGeometry args={[8, 3]} />
        <meshStandardMaterial color={PALETTE.wall} roughness={0.9} />
      </mesh>
      <mesh position={[0.5, 1.45, -1.19]}>
        <planeGeometry args={[2.2, 1.2]} />
        <meshBasicMaterial color="#fffaf0" toneMapped={false} />
      </mesh>
      <mesh position={[0.5, 1.45, -1.185]}>
        <planeGeometry args={[0.03, 1.2]} />
        <meshStandardMaterial color={PALETTE.steel} />
      </mesh>

      {/* birch desk */}
      <mesh position={[0, DESK_H - 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.05, 0.9]} />
        <meshStandardMaterial color={PALETTE.birch} roughness={0.5} />
      </mesh>
      {[
        [-0.85, -0.4],
        [0.85, -0.4],
        [-0.85, 0.4],
        [0.85, 0.4],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, (DESK_H - 0.05) / 2, z]} castShadow>
          <boxGeometry args={[0.04, DESK_H - 0.05, 0.04]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
      ))}

      {/* hero borosilicate beaker */}
      <Beaker position={[0.06, DESK_H, -0.02]} radius={0.06} height={0.15} fill={0.55} liquidColor="#fbe3ef" liquidOpacity={0.6} />
      <Beaker position={[0.21, DESK_H, -0.14]} radius={0.035} height={0.09} fill={0.35} liquidColor="#e0f4ff" />

      {/* closed pastel-pink Lab Tablet */}
      <group position={[0.32, DESK_H + 0.008, 0.12]} rotation={[0, -0.35, 0]}>
        <RoundedBox args={[0.26, 0.016, 0.19]} radius={0.007} smoothness={4} castShadow>
          <meshStandardMaterial color="#f6c8dd" roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0.0085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.022, 32]} />
          <meshStandardMaterial color={PALETTE.rose} roughness={0.3} />
        </mesh>
        <mesh position={[-0.1, 0.0085, -0.07]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.008, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* digital pH meter */}
      <group position={[-0.17, DESK_H, 0.05]} rotation={[0, 0.4, 0]}>
        <mesh position={[0, 0.03, 0]} rotation={[-0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.11, 0.05, 0.14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.058, 0.01]} rotation={[-0.3 - Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.085, 0.045]} />
          <meshBasicMaterial map={lcd} toneMapped={false} />
        </mesh>
        <mesh position={[0.07, 0.07, -0.05]} rotation={[0, 0, -0.2]} castShadow>
          <cylinderGeometry args={[0.006, 0.004, 0.14, 12]} />
          <meshStandardMaterial color="#dbeef8" transparent opacity={0.85} roughness={0.1} />
        </mesh>
      </group>

      {/* little succulent for warmth */}
      <group position={[-0.55, DESK_H, -0.25]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.04, 0.08, 20]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.1, 0]} castShadow>
          <sphereGeometry args={[0.05, 16, 12]} />
          <meshStandardMaterial color="#9fd4b4" roughness={0.6} />
        </mesh>
      </group>

      {/* warm sun shaft */}
      <spotLight
        position={[1.2, 2.8, 1.4]}
        angle={0.5}
        penumbra={0.6}
        intensity={30}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        target={spotTarget}
      />
      <primitive object={spotTarget} position={[0, DESK_H, 0]} />
    </group>
  );
}
