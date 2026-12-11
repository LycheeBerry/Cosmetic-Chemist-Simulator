import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Crosshair,
  Grid3x3,
  Home,
  RotateCw,
  Tablet,
  Undo2,
} from "lucide-react";
import { useLabStore } from "../store/useLabStore";
import { playerRuntime } from "../store/playerRuntime";
import { STATION_CATALOG } from "../data/stations";

const STICK_MAX = 44; // px the knob can travel from the centre
const DEADZONE = 0.18;

/** Bottom-left thumbstick. Writes to playerRuntime.stick; the controller reads it each frame. */
function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);

  const release = () => {
    pointer.current = null;
    playerRuntime.stick = { x: 0, z: 0 };
    setKnob({ x: 0, y: 0 });
  };
  useEffect(() => release, []);

  const move = (e: React.PointerEvent) => {
    if (pointer.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > STICK_MAX) {
      dx = (dx / len) * STICK_MAX;
      dy = (dy / len) * STICK_MAX;
    }
    setKnob({ x: dx, y: dy });
    const nx = dx / STICK_MAX;
    const ny = dy / STICK_MAX;
    playerRuntime.stick =
      Math.hypot(nx, ny) < DEADZONE ? { x: 0, z: 0 } : { x: nx, z: ny };
    if (
      playerRuntime.walkTarget &&
      (playerRuntime.stick.x || playerRuntime.stick.z)
    )
      playerRuntime.walkTarget = null;
  };

  return (
    <div
      ref={base}
      className="touch-stick"
      aria-label="Walk joystick"
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="touch-knob"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

function Round({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      className="touch-round"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      <small>{label}</small>
    </button>
  );
}

/**
 * Phone/tablet layout: joystick bottom-left (or tap the floor to walk), one big pink
 * action button bottom-right that changes with what you're doing, small round buttons
 * above it. Keyboard and mouse still work alongside it.
 */
export function TouchControls() {
  const mode = useLabStore((s) => s.cameraMode);
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const nearId = useLabStore((s) => s.nearStationId);
  const gridSel = useLabStore((s) => s.gridSelectedId);
  const layout = useLabStore((s) => s.gridLayout);
  const s = useLabStore.getState();
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);

  const say = (msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const near = nearId ? layout.find((i) => i.id === nearId) : null;

  let action: { label: string; icon: React.ReactNode; run?: () => void };
  if (mode === "STATION_FOCUS")
    action = { label: "Step back", icon: <ArrowLeft />, run: s.stepBack };
  else if (mode === "GRID_EDIT")
    action = { label: "Done", icon: <Check />, run: s.toggleGridEdit };
  else if (near)
    action = {
      label: `Focus · ${STATION_CATALOG[near.stationType].shortLabel}`,
      icon: <Crosshair />,
      run: () => s.focusStation(near.id),
    };
  else action = { label: "Tap a bench", icon: <Crosshair /> };

  return (
    <div className="touch-ui">
      <div className="touch-top">
        <Round label="Home" onClick={s.returnToTitle}>
          <Home />
        </Round>
      </div>

      {mode === "GRID_EDIT" && (
        <div className="touch-hint">
          Drag benches to move them · turn the selected one with ⟳
        </div>
      )}
      {toast && <div className="touch-hint">{toast}</div>}

      {mode === "ROOM_WALK" && <Joystick />}

      <div className="touch-side">
        {mode === "GRID_EDIT" ? (
          <>
            <Round label="Reset" onClick={s.resetLayout}>
              <Undo2 />
            </Round>
            <Round
              label="Turn"
              onClick={() => gridSel && s.rotateGridItem(gridSel)}
              disabled={!gridSel}
            >
              <RotateCw />
            </Round>
          </>
        ) : (
          <>
            <Round
              label="Rearrange"
              onClick={() =>
                ppe
                  ? s.toggleGridEdit()
                  : say("Gown up first to rearrange the lab")
              }
            >
              <Grid3x3 />
            </Round>
            <Round
              label="Tablet"
              onClick={() => say("The Lab Tablet comes in a later step")}
            >
              <Tablet />
            </Round>
          </>
        )}
        <button
          className="touch-act"
          onClick={action.run}
          disabled={!action.run}
        >
          {action.icon}
          <span>{action.label}</span>
        </button>
      </div>
    </div>
  );
}
