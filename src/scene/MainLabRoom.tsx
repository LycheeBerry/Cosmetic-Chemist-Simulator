import { useEffect, useMemo, useState } from 'react';
import { Grid, Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { LabGridItem } from '../types/lab';
import { useLabStore } from '../store/useLabStore';
import { playerRuntime, walkPlayerTo } from '../store/playerRuntime';
import { LAB_GRID, PARTITION_Z, DOOR_HALF_WIDTH, DOOR_HEIGHT, RESERVED_CELLS, WALL_HEIGHT } from '../config/world';
import { STATION_CATALOG } from '../data/stations';
import { itemCenter, itemRotationRad, placementIssue, rotatedFootprint, snapToGrid } from '../engine/labGrid';
import { stationApproachPoint, stationFacingYaw } from '../engine/spatial';
import { StationModel, stationLabelHeight } from './stations/StationModels';
import { PALETTE } from './materials';

const LAB_W = LAB_GRID.maxX - LAB_GRID.minX;
const LAB_D = LAB_GRID.maxZ - LAB_GRID.minZ;
const LAB_CX = (LAB_GRID.maxX + LAB_GRID.minX) / 2;
const LAB_CZ = (LAB_GRID.maxZ + LAB_GRID.minZ) / 2;

function setCursor(c: string) {
  document.body.style.cursor = c;
}

// ── Walls (single-sided, facing inward → camera sees through from outside) ──

function WallPlane({
  position,
  rotationY,
  width,
  height,
  color = PALETTE.wall,
}: {
  position: [number, number, number];
  rotationY: number;
  width: number;
  height: number;
  color?: string;
}) {
  return (
    <mesh position={position} rotation={[0, rotationY, 0]} receiveShadow>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial color={color} roughness={0.9} side={THREE.FrontSide} />
    </mesh>
  );
}

function LabShell() {
  const h = WALL_HEIGHT;
  const segW = LAB_GRID.maxX - DOOR_HALF_WIDTH;
  return (
    <group>
      {/* back wall (z = minZ, faces +Z) with daylight windows */}
      <WallPlane position={[LAB_CX, h / 2, LAB_GRID.minZ]} rotationY={0} width={LAB_W} height={h} />
      {[-4.5, 0, 4.5].map((x) => (
        <group key={x} position={[x, 1.85, LAB_GRID.minZ + 0.01]}>
          <mesh>
            <planeGeometry args={[2.6, 1.3]} />
            <meshBasicMaterial color="#fffdf6" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.005]}>
            <planeGeometry args={[0.04, 1.3]} />
            <meshStandardMaterial color={PALETTE.steel} />
          </mesh>
          <mesh position={[0, -0.69, 0.03]}>
            <boxGeometry args={[2.7, 0.05, 0.08]} />
            <meshStandardMaterial color={PALETTE.birch} />
          </mesh>
        </group>
      ))}
      {/* side walls */}
      <WallPlane position={[LAB_GRID.minX, h / 2, LAB_CZ]} rotationY={Math.PI / 2} width={LAB_D} height={h} />
      <WallPlane position={[LAB_GRID.maxX, h / 2, LAB_CZ]} rotationY={-Math.PI / 2} width={LAB_D} height={h} />
      {/* partition (lab face, faces −Z) with door opening */}
      <WallPlane
        position={[-(DOOR_HALF_WIDTH + segW / 2), h / 2, PARTITION_Z - 0.03]}
        rotationY={Math.PI}
        width={segW}
        height={h}
      />
      <WallPlane
        position={[DOOR_HALF_WIDTH + segW / 2, h / 2, PARTITION_Z - 0.03]}
        rotationY={Math.PI}
        width={segW}
        height={h}
      />
      <WallPlane
        position={[0, DOOR_HEIGHT + (h - DOOR_HEIGHT) / 2, PARTITION_Z - 0.03]}
        rotationY={Math.PI}
        width={DOOR_HALF_WIDTH * 2}
        height={h - DOOR_HEIGHT}
      />
      {/* skirting trim */}
      <mesh position={[LAB_CX, 0.04, LAB_GRID.minZ + 0.01]}>
        <boxGeometry args={[LAB_W, 0.08, 0.02]} />
        <meshStandardMaterial color={PALETTE.roseSoft} />
      </mesh>
    </group>
  );
}

// ── Station on the grid ─────────────────────────────────────────────────────

function GridStation({ item }: { item: LabGridItem }) {
  const cameraMode = useLabStore((s) => s.cameraMode);
  const isSelected = useLabStore((s) => s.selectedStationId === item.id);
  const isGridSelected = useLabStore((s) => s.gridSelectedId === item.id);
  const isDragging = useLabStore((s) => s.draggingId === item.id);
  const [hovered, setHovered] = useState(false);
  const center = itemCenter(item);
  const fp = rotatedFootprint(item);
  const entry = STATION_CATALOG[item.stationType];
  const editing = cameraMode === 'GRID_EDIT';

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const s = useLabStore.getState();
    if (s.cameraMode !== 'ROOM_WALK') return;
    s.selectStation(item.id);
    walkPlayerTo(stationApproachPoint(item), () => {
      playerRuntime.yaw = stationFacingYaw(item);
    });
  };

  const onDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useLabStore.getState().focusStation(item.id);
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    const s = useLabStore.getState();
    if (s.cameraMode !== 'GRID_EDIT') return;
    e.stopPropagation();
    s.setGridSelected(item.id);
    s.setDragging(item.id);
    setCursor('grabbing');
  };

  const highlight = editing ? isGridSelected || isDragging : isSelected;
  const ringColor = editing ? (isDragging ? PALETTE.bunsen : PALETTE.rose) : PALETTE.rose;

  return (
    <group position={[center.x, 0, center.z]}>
      <group
        rotation={[0, itemRotationRad(item), 0]}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onPointerDown={onPointerDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          if (cameraMode === 'ROOM_WALK' || editing) setCursor(editing ? 'grab' : 'pointer');
        }}
        onPointerOut={() => {
          setHovered(false);
          if (!useLabStore.getState().draggingId) setCursor('auto');
        }}
      >
        <group position={[0, isDragging ? 0.12 : 0, 0]}>
          <StationModel type={item.stationType} />
        </group>
      </group>

      {/* footprint highlight */}
      {(highlight || (hovered && (editing || cameraMode === 'ROOM_WALK'))) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={[fp.w - 0.04, fp.d - 0.04]} />
          <meshBasicMaterial color={ringColor} transparent opacity={highlight ? 0.28 : 0.14} depthWrite={false} />
        </mesh>
      )}

      {(cameraMode === 'ROOM_WALK' || editing) && (
        <Html
          position={[0, stationLabelHeight(item.stationType), 0]}
          center
          distanceFactor={editing ? 14 : 9}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-[13px] font-semibold shadow-sm transition-colors ${
              highlight || hovered ? 'border-rose bg-rose text-white' : 'border-line bg-white/90 text-ink'
            }`}
          >
            {entry.shortLabel}
            {editing && <span className="ml-1.5 font-mono text-[11px] opacity-75">{item.rotationDeg}°</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

// ── Grid editor overlay (GRID_EDIT only) ────────────────────────────────────

function LabGridEditor() {
  const draggingId = useLabStore((s) => s.draggingId);
  const [ghost, setGhost] = useState<{ item: LabGridItem; valid: boolean } | null>(null);

  useEffect(() => {
    const end = () => {
      const s = useLabStore.getState();
      if (s.draggingId) {
        s.setDragging(null);
        setCursor('auto');
      }
      setGhost(null);
    };
    window.addEventListener('pointerup', end);
    return () => window.removeEventListener('pointerup', end);
  }, []);

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const s = useLabStore.getState();
    if (!s.draggingId) return;
    const item = s.gridLayout.find((i) => i.id === s.draggingId);
    if (!item) return;
    const fp = rotatedFootprint(item);
    const { gridX, gridZ } = snapToGrid(e.point.x, e.point.z, fp);
    const candidate = { ...item, gridX, gridZ };
    const valid = placementIssue(s.gridLayout, candidate) === null;
    setGhost((g) =>
      g && g.item.gridX === gridX && g.item.gridZ === gridZ && g.item.rotationDeg === item.rotationDeg && g.valid === valid
        ? g
        : { item: candidate, valid },
    );
    if (valid) s.moveGridItem(item.id, gridX, gridZ);
  };

  const ghostCenter = ghost ? itemCenter(ghost.item) : null;
  const ghostFp = ghost ? rotatedFootprint(ghost.item) : null;

  return (
    <group>
      {/* invisible drag plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAB_CX, 0.001, LAB_CZ]} onPointerMove={onMove} visible={false}>
        <planeGeometry args={[LAB_W + 8, LAB_D + 8]} />
        <meshBasicMaterial />
      </mesh>
      <Grid
        position={[LAB_CX, 0.006, LAB_CZ]}
        args={[LAB_W, LAB_D]}
        cellSize={1}
        cellThickness={1.1}
        cellColor="#e85d9e"
        sectionSize={100}
        sectionThickness={0}
        fadeDistance={60}
        infiniteGrid={false}
      />
      {RESERVED_CELLS.map(([x, z]) => (
        <mesh key={`${x},${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x + 0.5, 0.008, z + 0.5]}>
          <planeGeometry args={[0.94, 0.94]} />
          <meshBasicMaterial color={PALETTE.amber} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}
      {draggingId && ghost && ghostCenter && ghostFp && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ghostCenter.x, 0.014, ghostCenter.z]}>
          <planeGeometry args={[ghostFp.w - 0.06, ghostFp.d - 0.06]} />
          <meshBasicMaterial
            color={ghost.valid ? PALETTE.mint : PALETTE.red}
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

// ── Room ─────────────────────────────────────────────────────────────────────

export function MainLabRoom() {
  const layout = useLabStore((s) => s.gridLayout);
  const cameraMode = useLabStore((s) => s.cameraMode);

  const floorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: PALETTE.floor, roughness: 0.82 }),
    [],
  );

  const onFloorClick = (e: ThreeEvent<MouseEvent>) => {
    const s = useLabStore.getState();
    if (s.cameraMode !== 'ROOM_WALK') return;
    e.stopPropagation();
    s.selectStation(null);
    walkPlayerTo({ x: e.point.x, z: e.point.z });
  };

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[LAB_CX, 0, LAB_CZ]}
        material={floorMat}
        receiveShadow
        onClick={onFloorClick}
      >
        <planeGeometry args={[LAB_W, LAB_D]} />
      </mesh>
      {cameraMode !== 'GRID_EDIT' && (
        <Grid
          position={[LAB_CX, 0.004, LAB_CZ]}
          args={[LAB_W, LAB_D]}
          cellSize={1}
          cellThickness={0.6}
          cellColor="#eadce3"
          sectionSize={100}
          sectionThickness={0}
          fadeDistance={40}
          infiniteGrid={false}
        />
      )}
      <LabShell />
      {layout.map((item) => (
        <GridStation key={item.id} item={item} />
      ))}
      {cameraMode === 'GRID_EDIT' && <LabGridEditor />}
    </group>
  );
}
