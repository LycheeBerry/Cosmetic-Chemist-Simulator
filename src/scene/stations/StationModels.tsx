// Stylized Tier 1 station meshes. Local space: centred on the footprint, front faces +Z, y = 0 is the floor.
import { useMemo } from 'react';
import type { StationType } from '../../types/lab';
import { STATION_CATALOG } from '../../data/stations';
import { Beaker } from '../props/Beaker';
import { PALETTE, createBorosilicateGlass, steelProps } from '../materials';
import { makeLcdTexture } from '../utils/canvasTexture';

const BENCH_H = 0.9;

function BenchBase({ w, d, h = BENCH_H }: { w: number; d: number; h?: number }) {
  const legInsetX = w / 2 - 0.06;
  const legInsetZ = d / 2 - 0.06;
  return (
    <group>
      {/* birch work-surface */}
      <mesh position={[0, h - 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshStandardMaterial color={PALETTE.birch} roughness={0.55} />
      </mesh>
      {/* white cabinet body */}
      <mesh position={[0, (h - 0.12) / 2 + 0.07, -0.04]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.08, h - 0.2, d - 0.14]} />
        <meshStandardMaterial color={PALETTE.benchWhite} roughness={0.7} />
      </mesh>
      {/* drawer pulls */}
      {Array.from({ length: Math.max(1, Math.round(w)) * 2 }).map((_, i, arr) => {
        const x = -w / 2 + ((i + 0.5) * w) / arr.length;
        return (
          <mesh key={i} position={[x, h - 0.17, d / 2 - 0.105]}>
            <boxGeometry args={[0.14, 0.012, 0.012]} />
            <meshStandardMaterial {...steelProps} />
          </mesh>
        );
      })}
      {/* steel kick legs */}
      {[
        [-legInsetX, -legInsetZ],
        [legInsetX, -legInsetZ],
        [-legInsetX, legInsetZ],
        [legInsetX, legInsetZ],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.035, z]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.07, 12]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
      ))}
    </group>
  );
}

function Lcd({ lines, w, h, position, fg }: { lines: string[]; w: number; h: number; position: [number, number, number]; fg?: string }) {
  const tex = useMemo(() => makeLcdTexture(lines, { fg }), [lines.join('|'), fg]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh position={position}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Bottle({ x, z, color, h = 0.16, r = 0.035, y = BENCH_H }: { x: number; z: number; color: string; h?: number; r?: number; y?: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[r, r, h, 20]} />
        <meshStandardMaterial color={color} roughness={0.25} transparent opacity={0.88} />
      </mesh>
      <mesh position={[0, h + 0.02, 0]}>
        <cylinderGeometry args={[r * 0.55, r * 0.55, 0.04, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      <mesh position={[0, h * 0.5, r + 0.0005]}>
        <planeGeometry args={[r * 1.2, h * 0.35]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function PrepBench() {
  return (
    <group>
      <BenchBase w={1.9} d={0.8} />
      <Beaker position={[-0.35, BENCH_H, 0.08]} fill={0.5} liquidColor="#fde7f1" />
      <Beaker position={[-0.18, BENCH_H, 0.15]} radius={0.035} height={0.09} fill={0.3} />
      {/* pipette rack */}
      <group position={[0.25, BENCH_H, -0.1]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.3, 0.02, 0.08]} />
          <meshStandardMaterial color={PALETTE.roseSoft} />
        </mesh>
        {[-0.1, -0.03, 0.04, 0.11].map((x) => (
          <mesh key={x} position={[x, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.006, 0.003, 0.24, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
        ))}
      </group>
      <Bottle x={0.62} z={-0.18} color="#c7e9fb" />
      <Bottle x={0.75} z={-0.1} color="#f9d7a8" h={0.13} />
      {/* pink sample tray */}
      <mesh position={[0.45, BENCH_H + 0.01, 0.2]} castShadow>
        <boxGeometry args={[0.32, 0.02, 0.2]} />
        <meshStandardMaterial color={PALETTE.rose} roughness={0.5} />
      </mesh>
    </group>
  );
}

function AnalyticalBalance() {
  const glass = useMemo(() => createBorosilicateGlass(), []);
  return (
    <group>
      <BenchBase w={0.9} d={0.8} />
      <group position={[0, BENCH_H, -0.02]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.34, 0.08, 0.42]} />
          <meshStandardMaterial color="#f6f4f5" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.088, -0.03]}>
          <cylinderGeometry args={[0.07, 0.07, 0.006, 32]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
        <mesh position={[0, 0.2, -0.03]} material={glass}>
          <boxGeometry args={[0.3, 0.22, 0.3]} />
        </mesh>
        <Lcd lines={['0.00 g']} w={0.16} h={0.05} position={[0, 0.05, 0.2105]} />
      </group>
    </group>
  );
}

function BunsenRig() {
  return (
    <group>
      <BenchBase w={0.9} d={0.8} />
      <group position={[0, BENCH_H, 0]}>
        {/* ring-stand base + rod */}
        <mesh position={[0.05, 0.01, -0.05]} castShadow>
          <boxGeometry args={[0.22, 0.02, 0.32]} />
          <meshStandardMaterial {...steelProps} color={PALETTE.steelDark} />
        </mesh>
        <mesh position={[0.05, 0.33, -0.17]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.64, 12]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
        {/* ring clamp */}
        <mesh position={[0.05, 0.27, -0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.055, 0.005, 10, 32]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
        <mesh position={[0.05, 0.27, -0.13]}>
          <boxGeometry args={[0.012, 0.012, 0.08]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
        {/* burner barrel */}
        <mesh position={[0.05, 0.02, -0.06]} castShadow>
          <cylinderGeometry args={[0.04, 0.045, 0.02, 24]} />
          <meshStandardMaterial {...steelProps} color={PALETTE.steelDark} />
        </mesh>
        <mesh position={[0.05, 0.1, -0.06]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.14, 16]} />
          <meshStandardMaterial color="#c9a35c" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* air collar */}
        <mesh position={[0.05, 0.05, -0.06]}>
          <cylinderGeometry args={[0.016, 0.016, 0.025, 16]} />
          <meshStandardMaterial color={PALETTE.bunsen} metalness={0.4} roughness={0.35} />
        </mesh>
        {/* gas hose */}
        <mesh position={[-0.12, 0.02, 0.05]} rotation={[Math.PI / 2, 0, 0.6]}>
          <torusGeometry args={[0.14, 0.008, 8, 24, Math.PI * 0.8]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function StirPlate() {
  return (
    <group>
      <BenchBase w={0.9} d={0.8} />
      <group position={[0, BENCH_H, 0]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.24, 0.08, 0.3]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.082, -0.02]}>
          <boxGeometry args={[0.2, 0.004, 0.2]} />
          <meshStandardMaterial color="#e9e5e7" roughness={0.6} />
        </mesh>
        <mesh position={[0.07, 0.04, 0.152]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.012, 24]} />
          <meshStandardMaterial color={PALETTE.rose} roughness={0.4} />
        </mesh>
        <Lcd lines={['0 RPM']} w={0.09} h={0.035} position={[-0.055, 0.045, 0.1505]} />
        <Beaker position={[0, 0.084, -0.02]} radius={0.05} height={0.12} fill={0.45} liquidColor="#e7f7ef" />
      </group>
    </group>
  );
}

function ReagentShelf() {
  const colors = ['#f9d7a8', '#c7e9fb', '#fde2ef', '#d9f2e6', '#fff1c1', '#e6dcfb', '#f6c8dd', '#d0ecf7'];
  return (
    <group position={[0, 0, -0.18]}>
      {/* lower cabinet */}
      <BenchBase w={1.9} d={0.6} h={0.85} />
      {/* upright shelf frame */}
      {[-0.93, 0.93].map((x) => (
        <mesh key={x} position={[x, 1.4, -0.18]} castShadow>
          <boxGeometry args={[0.03, 1.1, 0.24]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
      ))}
      {[1.2, 1.55, 1.9].map((y, row) => (
        <group key={y}>
          <mesh position={[0, y, -0.18]} castShadow receiveShadow>
            <boxGeometry args={[1.86, 0.025, 0.24]} />
            <meshStandardMaterial color={PALETTE.birch} />
          </mesh>
          {Array.from({ length: 7 }).map((_, i) => (
            <Bottle
              key={i}
              x={-0.78 + i * 0.26}
              z={-0.18}
              y={y + 0.0125}
              h={0.12 + ((i + row) % 3) * 0.03}
              r={0.04}
              color={colors[(i + row * 3) % colors.length]}
            />
          ))}
        </group>
      ))}
      <Bottle x={-0.5} z={0.05} y={0.85} color="#c7e9fb" h={0.2} r={0.05} />
      <Bottle x={0.6} z={0.08} y={0.85} color="#f9d7a8" h={0.16} r={0.045} />
    </group>
  );
}

function PhScanner() {
  return (
    <group>
      <BenchBase w={0.9} d={0.8} />
      <group position={[0, BENCH_H, 0]}>
        <mesh position={[0, 0.05, 0.02]} rotation={[-0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.26, 0.1, 0.2]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        <Lcd lines={['pH 7.00', '25.0 °C']} w={0.18} h={0.09} position={[0, 0.105, 0.055]} />
        {/* electrode stand */}
        <mesh position={[0.22, 0.2, -0.12]} castShadow>
          <cylinderGeometry args={[0.007, 0.007, 0.4, 10]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
        <mesh position={[0.16, 0.34, -0.12]}>
          <boxGeometry args={[0.12, 0.015, 0.015]} />
          <meshStandardMaterial {...steelProps} />
        </mesh>
        <mesh position={[0.1, 0.25, -0.12]} castShadow>
          <cylinderGeometry args={[0.009, 0.006, 0.2, 12]} />
          <meshStandardMaterial color="#e7f4fb" transparent opacity={0.8} roughness={0.1} />
        </mesh>
        <Beaker position={[0.1, 0, -0.12]} radius={0.035} height={0.08} fill={0.6} liquidColor="#fff4c9" />
      </group>
    </group>
  );
}

function VialPrinter() {
  const glass = useMemo(() => createBorosilicateGlass(), []);
  return (
    <group>
      <BenchBase w={0.9} d={0.8} />
      <group position={[0, BENCH_H, 0]}>
        <mesh position={[-0.1, 0.08, -0.05]} castShadow>
          <boxGeometry args={[0.28, 0.16, 0.26]} />
          <meshStandardMaterial color="#fdeef5" roughness={0.4} />
        </mesh>
        <mesh position={[-0.1, 0.12, 0.081]}>
          <boxGeometry args={[0.16, 0.012, 0.004]} />
          <meshStandardMaterial color={PALETTE.ink} />
        </mesh>
        <mesh position={[-0.1, 0.1, 0.09]} rotation={[-0.4, 0, 0]}>
          <planeGeometry args={[0.1, 0.05]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.18, 0.15, 0.081]}>
          <circleGeometry args={[0.012, 16]} />
          <meshBasicMaterial color={PALETTE.mint} toneMapped={false} />
        </mesh>
        {/* vial rack */}
        <mesh position={[0.24, 0.03, 0.06]} castShadow>
          <boxGeometry args={[0.2, 0.06, 0.1]} />
          <meshStandardMaterial color={PALETTE.roseSoft} />
        </mesh>
        {[-0.06, -0.02, 0.02, 0.06].map((x) => (
          <group key={x} position={[0.24 + x, 0.03, 0.06]}>
            <mesh position={[0, 0.05, 0]} material={glass} castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.09, 14]} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.013, 0.013, 0.02, 14]} />
              <meshStandardMaterial color={PALETTE.rose} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function StationModel({ type }: { type: StationType }) {
  switch (type) {
    case 'PREP_BENCH':
      return <PrepBench />;
    case 'ANALYTICAL_BALANCE':
      return <AnalyticalBalance />;
    case 'BUNSEN_RIG':
      return <BunsenRig />;
    case 'STIR_PLATE':
      return <StirPlate />;
    case 'REAGENT_SHELF':
      return <ReagentShelf />;
    case 'PH_SCANNER':
      return <PhScanner />;
    case 'VIAL_PRINTER':
      return <VialPrinter />;
  }
}

export function stationLabelHeight(type: StationType): number {
  return type === 'REAGENT_SHELF' ? 2.25 : STATION_CATALOG[type].workHeight + 0.55;
}
