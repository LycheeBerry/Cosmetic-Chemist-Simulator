// Pure, unit-testable 1.0 m snap-grid logic for the rearrangeable lab (no React / three imports).
import type { LabGridItem, RotationDeg } from '../types/lab';
import { STATION_CATALOG } from '../data/stations';
import { LAB_GRID, RESERVED_CELLS } from '../config/world';

export interface Footprint {
  w: number;
  d: number;
}

export function rotatedFootprint(item: Pick<LabGridItem, 'stationType' | 'rotationDeg'>): Footprint {
  const { w, d } = STATION_CATALOG[item.stationType].footprint;
  return item.rotationDeg === 90 || item.rotationDeg === 270 ? { w: d, d: w } : { w, d };
}

export function itemCells(item: LabGridItem): Array<[number, number]> {
  const { w, d } = rotatedFootprint(item);
  const cells: Array<[number, number]> = [];
  for (let x = item.gridX; x < item.gridX + w; x++) {
    for (let z = item.gridZ; z < item.gridZ + d; z++) cells.push([x, z]);
  }
  return cells;
}

/** World-space centre of the item's footprint (metres). */
export function itemCenter(item: LabGridItem): { x: number; z: number } {
  const { w, d } = rotatedFootprint(item);
  return { x: (item.gridX + w / 2) * LAB_GRID.cellSize, z: (item.gridZ + d / 2) * LAB_GRID.cellSize };
}

export function itemRotationRad(item: Pick<LabGridItem, 'rotationDeg'>): number {
  return (item.rotationDeg * Math.PI) / 180;
}

export function nextRotation(deg: RotationDeg): RotationDeg {
  return (((deg + 90) % 360) as RotationDeg);
}

/** Snap a world point (the pointer) to the grid origin cell that centres the footprint under it. */
export function snapToGrid(worldX: number, worldZ: number, fp: Footprint): { gridX: number; gridZ: number } {
  return {
    gridX: Math.round(worldX / LAB_GRID.cellSize - fp.w / 2),
    gridZ: Math.round(worldZ / LAB_GRID.cellSize - fp.d / 2),
  };
}

const cellKey = (x: number, z: number) => `${x},${z}`;

export type PlacementIssue = 'OUT_OF_BOUNDS' | 'OVERLAP' | 'RESERVED' | null;

export function placementIssue(layout: LabGridItem[], candidate: LabGridItem): PlacementIssue {
  const cells = itemCells(candidate);
  for (const [x, z] of cells) {
    if (x < LAB_GRID.minX || x >= LAB_GRID.maxX || z < LAB_GRID.minZ || z >= LAB_GRID.maxZ) {
      return 'OUT_OF_BOUNDS';
    }
  }
  const reserved = new Set(RESERVED_CELLS.map(([x, z]) => cellKey(x, z)));
  if (cells.some(([x, z]) => reserved.has(cellKey(x, z)))) return 'RESERVED';

  const occupied = new Set<string>();
  for (const other of layout) {
    if (other.id === candidate.id) continue;
    for (const [x, z] of itemCells(other)) occupied.add(cellKey(x, z));
  }
  if (cells.some(([x, z]) => occupied.has(cellKey(x, z)))) return 'OVERLAP';
  return null;
}

export function isPlacementValid(layout: LabGridItem[], candidate: LabGridItem): boolean {
  return placementIssue(layout, candidate) === null;
}

/** Returns a new layout with the item moved, or the original layout if the move is invalid. */
export function tryMoveItem(layout: LabGridItem[], id: string, gridX: number, gridZ: number): LabGridItem[] {
  const item = layout.find((i) => i.id === id);
  if (!item || (item.gridX === gridX && item.gridZ === gridZ)) return layout;
  const candidate = { ...item, gridX, gridZ };
  return isPlacementValid(layout, candidate) ? layout.map((i) => (i.id === id ? candidate : i)) : layout;
}

/**
 * Rotates an item 90° around its footprint centre. If the rotated footprint does not fit,
 * nearby origin offsets are tried before giving up.
 */
export function tryRotateItem(layout: LabGridItem[], id: string): LabGridItem[] {
  const item = layout.find((i) => i.id === id);
  if (!item) return layout;
  const rotationDeg = nextRotation(item.rotationDeg);
  const center = itemCenter(item);
  const fp = rotatedFootprint({ stationType: item.stationType, rotationDeg });
  const base = snapToGrid(center.x, center.z, fp);
  const offsets: Array<[number, number]> = [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [1, 1]];
  for (const [ox, oz] of offsets) {
    const candidate = { ...item, rotationDeg, gridX: base.gridX + ox, gridZ: base.gridZ + oz };
    if (isPlacementValid(layout, candidate)) return layout.map((i) => (i.id === id ? candidate : i));
  }
  return layout;
}

/** Validates persisted data; drops malformed / overlapping items. */
export function sanitizeLayout(raw: unknown, fallback: LabGridItem[]): LabGridItem[] {
  if (!Array.isArray(raw)) return fallback;
  const out: LabGridItem[] = [];
  for (const r of raw) {
    if (
      r && typeof r === 'object' &&
      typeof r.id === 'string' && typeof r.stationType === 'string' && r.stationType in STATION_CATALOG &&
      Number.isInteger(r.gridX) && Number.isInteger(r.gridZ) && [0, 90, 180, 270].includes(r.rotationDeg)
    ) {
      const item: LabGridItem = {
        id: r.id,
        stationType: r.stationType,
        gridX: r.gridX,
        gridZ: r.gridZ,
        rotationDeg: r.rotationDeg,
      };
      if (!out.some((o) => o.id === item.id) && isPlacementValid(out, item)) out.push(item);
    }
  }
  return out.length > 0 ? out : fallback;
}
