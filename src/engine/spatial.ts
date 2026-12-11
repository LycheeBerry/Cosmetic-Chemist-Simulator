// Pure kinematics & camera-rig math (no React / three imports) so it stays unit-testable.
import type { LabGridItem, CameraMode } from '../types/lab';
import type { Rect } from '../config/world';
import { AIRLOCK_FIXTURES, CAMERA, PLAYER_RADIUS, WALKABLE, WALK_SPEED, PARTITION_Z } from '../config/world';
import { STATION_CATALOG } from '../data/stations';
import { itemCenter, itemRotationRad, rotatedFootprint } from './labGrid';

export interface Vec2 {
  x: number;
  z: number;
}
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// ── Easing / damping ─────────────────────────────────────────────────────────

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/** Frame-rate independent exponential damping factor. */
export function dampAlpha(lambda: number, dt: number): number {
  return 1 - Math.exp(-lambda * dt);
}

export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

/** Shortest-path angle interpolation. */
export function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ── Collision geometry ───────────────────────────────────────────────────────

const inRect = (p: Vec2, r: Rect) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ;

export function walkableRects(doorsOpen: boolean): Rect[] {
  return doorsOpen ? [WALKABLE.lab, WALKABLE.airlock, WALKABLE.doorway] : [WALKABLE.lab, WALKABLE.airlock];
}

/** Station footprints & airlock fixtures, expanded by the player radius. */
export function obstacleRects(layout: LabGridItem[]): Rect[] {
  const r = PLAYER_RADIUS;
  const rects: Rect[] = layout.map((item) => {
    const fp = rotatedFootprint(item);
    // Leave a small margin inside the tile so neighbouring aisles stay walkable.
    const inset = 0.08;
    return {
      minX: item.gridX + inset - r,
      maxX: item.gridX + fp.w - inset + r,
      minZ: item.gridZ + inset - r,
      maxZ: item.gridZ + fp.d - inset + r,
    };
  });
  for (const f of Object.values(AIRLOCK_FIXTURES)) {
    rects.push({ minX: f.x - f.w / 2 - r, maxX: f.x + f.w / 2 + r, minZ: f.z - f.d / 2 - r, maxZ: f.z + f.d / 2 + r });
  }
  return rects;
}

export function isWalkable(p: Vec2, walk: Rect[], obstacles: Rect[]): boolean {
  return walk.some((r) => inRect(p, r)) && !obstacles.some((r) => inRect(p, r));
}

export function zoneOf(p: Vec2): 'AIRLOCK' | 'MAIN_LAB' {
  return p.z > PARTITION_Z ? 'AIRLOCK' : 'MAIN_LAB';
}

// ── Player step ──────────────────────────────────────────────────────────────

export interface StepInput {
  position: Vec2;
  yaw: number;
  /** Keyboard axis, world aligned: x = right, z = toward camera (S). */
  axis: Vec2;
  walkTarget: Vec2 | null;
  dt: number;
  walkable: Rect[];
  obstacles: Rect[];
}

export interface StepResult {
  position: Vec2;
  yaw: number;
  moving: boolean;
  arrived: boolean;
  /** Walk target to keep (null when reached, cancelled by keys or blocked). */
  walkTarget: Vec2 | null;
}

const ARRIVE_EPS = 0.08;

export function stepPlayer(input: StepInput): StepResult {
  const { position, axis, dt, walkable, obstacles } = input;
  let walkTarget = input.walkTarget;
  let dir: Vec2 = { x: 0, z: 0 };
  let arrived = false;

  const axisLen = Math.hypot(axis.x, axis.z);
  if (axisLen > 0) {
    dir = { x: axis.x / axisLen, z: axis.z / axisLen };
    walkTarget = null; // keyboard overrides click-to-walk
  } else if (walkTarget) {
    const dx = walkTarget.x - position.x;
    const dz = walkTarget.z - position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= ARRIVE_EPS) {
      return { position, yaw: input.yaw, moving: false, arrived: true, walkTarget: null };
    }
    dir = { x: dx / dist, z: dz / dist };
  }

  if (dir.x === 0 && dir.z === 0) {
    return { position, yaw: input.yaw, moving: false, arrived: false, walkTarget };
  }

  let stepLen = WALK_SPEED * dt;
  if (walkTarget && axisLen === 0) {
    const remaining = Math.hypot(walkTarget.x - position.x, walkTarget.z - position.z);
    if (remaining <= stepLen) {
      stepLen = remaining;
      arrived = true;
    }
  }

  // If we already overlap an obstacle (e.g. a station was dropped on us), ignore obstacles to escape.
  const blockers = obstacles.some((r) => inRect(position, r)) ? [] : obstacles;

  const full = { x: position.x + dir.x * stepLen, z: position.z + dir.z * stepLen };
  let next: Vec2 = position;
  if (isWalkable(full, walkable, blockers)) next = full;
  else {
    // Axis sliding along walls / benches.
    const sx = { x: full.x, z: position.z };
    const sz = { x: position.x, z: full.z };
    if (Math.abs(dir.x) > 1e-3 && isWalkable(sx, walkable, blockers)) next = sx;
    else if (Math.abs(dir.z) > 1e-3 && isWalkable(sz, walkable, blockers)) next = sz;
  }

  const moved = next !== position;
  if (!moved && walkTarget) {
    // Path blocked: stop auto-walking without firing the arrival interaction.
    return { position, yaw: Math.atan2(dir.x, dir.z), moving: false, arrived: false, walkTarget: null };
  }

  return {
    position: next,
    yaw: Math.atan2(dir.x, dir.z),
    moving: moved,
    arrived,
    walkTarget: arrived ? null : walkTarget,
  };
}

// ── Station anchors ──────────────────────────────────────────────────────────

function rotateLocal(local: Vec2, rad: number): Vec2 {
  // Matches three.js Y-axis rotation: local +Z maps to (sin θ, cos θ).
  return {
    x: local.x * Math.cos(rad) + local.z * Math.sin(rad),
    z: -local.x * Math.sin(rad) + local.z * Math.cos(rad),
  };
}

/** Point in front of the station where the chemist stands. */
export function stationApproachPoint(item: LabGridItem): Vec2 {
  const c = itemCenter(item);
  const { d } = STATION_CATALOG[item.stationType].footprint;
  const off = rotateLocal({ x: 0, z: d / 2 + 0.5 }, itemRotationRad(item));
  return { x: c.x + off.x, z: c.z + off.z };
}

/** Yaw the chemist should face when standing at the station (toward it). */
export function stationFacingYaw(item: LabGridItem): number {
  return itemRotationRad(item) + Math.PI;
}

export function stationFocusAnchor(item: LabGridItem): { position: Vec3; target: Vec3 } {
  const c = itemCenter(item);
  const entry = STATION_CATALOG[item.stationType];
  const off = rotateLocal({ x: 0, z: entry.footprint.d / 2 + CAMERA.focusDistance - 0.5 }, itemRotationRad(item));
  return {
    position: { x: c.x + off.x, y: entry.workHeight + CAMERA.focusHeightAboveWork, z: c.z + off.z },
    target: { x: c.x, y: entry.workHeight + 0.12, z: c.z },
  };
}

// ── Camera rig ───────────────────────────────────────────────────────────────

export interface CameraRigContext {
  mode: CameraMode;
  player: Vec2;
  focusedItem: LabGridItem | null;
  titleDesk: { position: Vec3; target: Vec3 };
}

export function desiredCameraPose(ctx: CameraRigContext): { position: Vec3; target: Vec3 } {
  if (ctx.mode === 'TITLE_DESK') return ctx.titleDesk;
  if (ctx.mode === 'GRID_EDIT') {
    return { position: { ...CAMERA.gridEdit.position }, target: { ...CAMERA.gridEdit.target } };
  }
  if (ctx.mode === 'STATION_FOCUS' && ctx.focusedItem) return stationFocusAnchor(ctx.focusedItem);
  const o = CAMERA.followOffset;
  const l = CAMERA.followLookOffset;
  return {
    position: { x: ctx.player.x + o.x, y: o.y, z: ctx.player.z + o.z },
    target: { x: ctx.player.x + l.x, y: l.y, z: ctx.player.z + l.z },
  };
}

// ── Walk-up interactables (phone "tool" button) ──────────────────────────────

/** How close (m) the chemist must be to an approach point for its tool button to pop up. */
export const INTERACT_RADIUS = 0.9;

export type Interactable = { kind: 'station'; id: string } | { kind: 'gown'; fixture: 'locker' | 'sink' } | null;

/** Closest thing the chemist has walked up to, or null. Gowning fixtures only count before PPE is on. */
export function nearestInteractable(p: Vec2, layout: LabGridItem[], hasPpe: boolean): Interactable {
  let best: Interactable = null;
  let bestD = INTERACT_RADIUS;
  if (hasPpe) {
    for (const item of layout) {
      const a = stationApproachPoint(item);
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'station', id: item.id };
      }
    }
  } else {
    for (const fixture of ['locker', 'sink'] as const) {
      const a = AIRLOCK_FIXTURES[fixture].approach;
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'gown', fixture };
      }
    }
  }
  return best;
}
