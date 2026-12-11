// Non-reactive, per-frame player state. Mutated inside useFrame without triggering React renders.
import type { Vec2 } from '../engine/spatial';

export const playerRuntime = {
  position: { x: 0, z: 8 } as Vec2,
  yaw: Math.PI,
  moving: false,
  walkTarget: null as Vec2 | null,
  /** Called once when the current click-to-walk target is reached. */
  onArrive: null as null | (() => void),
  /** Pressed movement keys (lower-cased `KeyboardEvent.code`). */
  keys: new Set<string>(),
  /** On-screen joystick on phones/tablets: x = right, z = down the screen, each -1..1. */
  stick: { x: 0, z: 0 } as Vec2,
};

export function teleportPlayer(p: Vec2, yaw?: number) {
  playerRuntime.position = { ...p };
  if (yaw !== undefined) playerRuntime.yaw = yaw;
  playerRuntime.walkTarget = null;
  playerRuntime.onArrive = null;
  playerRuntime.moving = false;
}

export function walkPlayerTo(p: Vec2, onArrive?: () => void) {
  playerRuntime.walkTarget = { ...p };
  playerRuntime.onArrive = onArrive ?? null;
}

export function cancelWalk() {
  playerRuntime.walkTarget = null;
  playerRuntime.onArrive = null;
}
