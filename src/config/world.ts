// World layout constants (metres). Main lab sits on negative Z, airlock on positive Z.

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Lab grid cells: integer X in [minX, maxX), integer Z in [minZ, maxZ). Each cell is 1.0 m. */
export const LAB_GRID = { minX: -7, maxX: 7, minZ: -8, maxZ: 4, cellSize: 1.0 } as const;

export const WALL_HEIGHT = 3.0;
export const PARTITION_Z = 4; // wall between airlock and main lab
export const DOOR_HALF_WIDTH = 1.0;
export const DOOR_HEIGHT = 2.4;

export const AIRLOCK_BOUNDS: Rect = { minX: -3, maxX: 3, minZ: 4, maxZ: 9 };

export const PLAYER_RADIUS = 0.3;

/** Walkable regions, already shrunk by the player radius. */
export const WALKABLE = {
  lab: { minX: -7 + PLAYER_RADIUS, maxX: 7 - PLAYER_RADIUS, minZ: -8 + PLAYER_RADIUS, maxZ: 4 - PLAYER_RADIUS },
  airlock: { minX: -3 + PLAYER_RADIUS, maxX: 3 - PLAYER_RADIUS, minZ: 4 + PLAYER_RADIUS, maxZ: 9 - PLAYER_RADIUS },
  doorway: {
    minX: -DOOR_HALF_WIDTH + PLAYER_RADIUS,
    maxX: DOOR_HALF_WIDTH - PLAYER_RADIUS,
    minZ: 4 - PLAYER_RADIUS - 0.05,
    maxZ: 4 + PLAYER_RADIUS + 0.05,
  },
} satisfies Record<string, Rect>;

/** Cells kept clear in front of the airlock door so the lab can always be entered. */
export const RESERVED_CELLS: Array<[number, number]> = [
  [-1, 3],
  [0, 3],
  [-1, 2],
  [0, 2],
];

/** Static airlock fixtures (obstacles + interactables). */
export const AIRLOCK_FIXTURES = {
  locker: { x: -2.68, z: 6.6, w: 0.62, d: 1.4, approach: { x: -1.75, z: 6.6 } },
  sink: { x: 2.66, z: 6.6, w: 0.62, d: 1.1, approach: { x: 1.75, z: 6.6 } },
} as const;

export const SPAWN = {
  airlock: { x: 0, z: 8.0 },
  labEntry: { x: -0.5, z: 2.6 },
} as const;

/** Off-site title desk vignette. */
export const TITLE_DESK_ORIGIN = { x: 40, y: 0, z: 0 } as const;
export const TITLE_DESK_CAMERA = {
  position: { x: 39.62, y: 1.12, z: 0.78 },
  target: { x: 39.9, y: 0.8, z: 0.0 },
} as const;

export const CAMERA = {
  transitionSeconds: 0.75,
  followOffset: { x: 0, y: 4.6, z: 5.6 },
  followLookOffset: { x: 0, y: 0.9, z: -0.6 },
  followDampLambda: 6,
  focusDistance: 1.35,
  focusHeightAboveWork: 0.62,
  gridEdit: { position: { x: 0, y: 15, z: 8.5 }, target: { x: 0, y: 0, z: -2.2 } },
} as const;

export const WALK_SPEED = 3.2; // m/s
