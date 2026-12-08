import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useLabStore } from '../store/useLabStore';
import { playerRuntime } from '../store/playerRuntime';
import { CAMERA, TITLE_DESK_CAMERA } from '../config/world';
import { dampAlpha, desiredCameraPose, easeInOutCubic, lerp3, type Vec3 } from '../engine/spatial';

/**
 * Deterministic camera state machine. Every mode change (or focus target change)
 * starts a 0.75 s eased glide from the current pose to the new mode's pose.
 * No orbit controls → no drift while focused; only Esc / Step Back leaves STATION_FOCUS.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const currentTarget = useRef<Vec3>({ ...TITLE_DESK_CAMERA.target });
  const tween = useRef<{ start: number; fromPos: Vec3; fromTarget: Vec3 } | null>(null);
  const clock = useThree((s) => s.clock);

  useEffect(() => {
    camera.position.set(TITLE_DESK_CAMERA.position.x, TITLE_DESK_CAMERA.position.y, TITLE_DESK_CAMERA.position.z);
    camera.lookAt(TITLE_DESK_CAMERA.target.x, TITLE_DESK_CAMERA.target.y, TITLE_DESK_CAMERA.target.z);
  }, [camera]);

  useEffect(
    () =>
      useLabStore.subscribe((s, prev) => {
        if (s.cameraMode !== prev.cameraMode || s.activeStationId !== prev.activeStationId) {
          tween.current = {
            start: clock.elapsedTime,
            fromPos: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
            fromTarget: { ...currentTarget.current },
          };
        }
      }),
    [camera, clock],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = useLabStore.getState();
    const focusedItem = s.activeStationId ? s.gridLayout.find((i) => i.id === s.activeStationId) ?? null : null;
    const desired = desiredCameraPose({
      mode: s.cameraMode,
      player: playerRuntime.position,
      focusedItem,
      titleDesk: TITLE_DESK_CAMERA,
    });

    let pos: Vec3;
    let target: Vec3;
    const tw = tween.current;
    if (tw) {
      const t = (clock.elapsedTime - tw.start) / CAMERA.transitionSeconds;
      const k = easeInOutCubic(t);
      pos = lerp3(tw.fromPos, desired.position, k);
      target = lerp3(tw.fromTarget, desired.target, k);
      if (t >= 1) tween.current = null;
    } else if (s.cameraMode === 'ROOM_WALK') {
      const a = dampAlpha(CAMERA.followDampLambda, dt);
      const cur = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
      pos = lerp3(cur, desired.position, a);
      target = lerp3(currentTarget.current, desired.target, a);
    } else {
      pos = desired.position;
      target = desired.target;
    }

    camera.position.set(pos.x, pos.y, pos.z);
    currentTarget.current = target;
    camera.lookAt(target.x, target.y, target.z);
  });

  return null;
}
