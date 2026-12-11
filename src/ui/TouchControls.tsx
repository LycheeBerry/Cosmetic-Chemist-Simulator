import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Disc3,
  Droplets,
  Flame,
  FlaskConical,
  Grid3x3,
  Home,
  Library,
  Move,
  Printer,
  RotateCw,
  Scale,
  Settings2,
  Shirt,
  Tablet,
  TestTube,
  Undo2,
} from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import { playerRuntime } from '../store/playerRuntime';
import { STATION_CATALOG } from '../data/stations';
import type { StationType } from '../types/lab';

const STICK_MAX = 40; // px the knob can travel from the centre
const DEADZONE = 0.18;
const HINT_KEY = 'ccs_stick_hint_done';
const POS_KEY = 'ccs_stick_pos';
const HINT_TRAVEL = 600; // px of total dragging before "Drag to walk" goes away for good

type StickPos = { x: number; y: number } | null; // centre, as fractions of the screen; null = default corner

function loadPos(): StickPos {
  try {
    const v = JSON.parse(localStorage.getItem(POS_KEY) ?? 'null');
    return v && typeof v.x === 'number' && typeof v.y === 'number' ? v : null;
  } catch {
    return null;
  }
}

const STATION_ICON: Record<StationType, React.ReactNode> = {
  PREP_BENCH: <FlaskConical />,
  ANALYTICAL_BALANCE: <Scale />,
  BUNSEN_RIG: <Flame />,
  STIR_PLATE: <Disc3 />,
  REAGENT_SHELF: <Library />,
  PH_SCANNER: <TestTube />,
  VIAL_PRINTER: <Printer />,
};

/**
 * Small thumbstick: a knob in a see-through ring that only grows while you drag it.
 * In "move" mode (chosen on purpose from the settings button) dragging places it instead.
 */
function Joystick({ pos, moving, onPlace }: { pos: StickPos; moving: boolean; onPlace: (p: StickPos) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [hint, setHint] = useState(() => localStorage.getItem(HINT_KEY) !== '1');
  const pointer = useRef<number | null>(null);
  const travel = useRef(0);

  const release = () => {
    pointer.current = null;
    playerRuntime.stick = { x: 0, z: 0 };
    setKnob({ x: 0, y: 0 });
    setActive(false);
  };
  useEffect(() => release, []);

  const drive = (e: React.PointerEvent) => {
    if (pointer.current !== e.pointerId || !base.current) return;
    if (moving) {
      const x = Math.min(0.9, Math.max(0.1, e.clientX / innerWidth));
      const y = Math.min(0.92, Math.max(0.3, e.clientY / innerHeight));
      onPlace({ x, y });
      return;
    }
    const r = base.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > STICK_MAX) {
      dx = (dx / len) * STICK_MAX;
      dy = (dy / len) * STICK_MAX;
    }
    travel.current += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (hint && travel.current > HINT_TRAVEL) {
      setHint(false);
      localStorage.setItem(HINT_KEY, '1');
    }
    setKnob({ x: dx, y: dy });
    const nx = dx / STICK_MAX;
    const ny = dy / STICK_MAX;
    playerRuntime.stick = Math.hypot(nx, ny) < DEADZONE ? { x: 0, z: 0 } : { x: nx, z: ny };
    if (playerRuntime.walkTarget && (playerRuntime.stick.x || playerRuntime.stick.z)) playerRuntime.walkTarget = null;
  };

  const style: React.CSSProperties = pos
    ? { left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, right: 'auto', bottom: 'auto', transform: 'translate(-50%, -50%)' }
    : {};

  return (
    <div
      ref={base}
      className={`touch-stick ${active ? 'is-active' : ''} ${moving ? 'is-moving' : ''}`}
      style={style}
      aria-label="Walk joystick"
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(true);
        drive(e);
      }}
      onPointerMove={drive}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="touch-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}>
        {moving && <Move />}
      </div>
      {(hint || moving) && <span className="touch-stick-label">{moving ? 'Drag to place' : 'Drag to walk'}</span>}
    </div>
  );
}

function Mini({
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
    <button className="touch-mini" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

/**
 * Phone/tablet layout (like a cozy mobile life-sim):
 * - a tool button pops up in the bottom-left corner only when the chemist has walked up to
 *   something they can use (it also becomes Step back / Done while focused or rearranging);
 * - a small see-through joystick, bottom-right by default, movable from the settings button;
 * - small round buttons in a column on the right edge.
 * Tapping the floor or a bench still walks there. Keyboard and mouse keep working.
 */
export function TouchControls() {
  const mode = useLabStore((s) => s.cameraMode);
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const nearId = useLabStore((s) => s.nearStationId);
  const nearGown = useLabStore((s) => s.nearGown);
  const gridSel = useLabStore((s) => s.gridSelectedId);
  const layout = useLabStore((s) => s.gridLayout);
  const s = useLabStore.getState();
  const [toast, setToast] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [pos, setPos] = useState<StickPos>(loadPos);
  const toastTimer = useRef<number>(0);

  const say = (msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const finishPlacing = () => {
    setPlacing(false);
    if (pos) localStorage.setItem(POS_KEY, JSON.stringify(pos));
    else localStorage.removeItem(POS_KEY);
  };

  // The one tool button: what you can do right here, right now.
  const near = nearId ? layout.find((i) => i.id === nearId) : null;
  let tool: { key: string; label: string; icon: React.ReactNode; run: () => void } | null = null;
  if (mode === 'STATION_FOCUS') tool = { key: 'back', label: 'Step back', icon: <ArrowLeft />, run: s.stepBack };
  else if (mode === 'GRID_EDIT') tool = { key: 'done', label: 'Done', icon: <Check />, run: s.toggleGridEdit };
  else if (mode === 'ROOM_WALK' && near)
    tool = {
      key: near.id,
      label: STATION_CATALOG[near.stationType].shortLabel,
      icon: STATION_ICON[near.stationType],
      run: () => s.focusStation(near.id),
    };
  else if (mode === 'ROOM_WALK' && nearGown)
    tool = {
      key: nearGown,
      label: 'Gown up',
      icon: nearGown === 'sink' ? <Droplets /> : <Shirt />,
      run: () => {
        playerRuntime.yaw = nearGown === 'sink' ? Math.PI / 2 : -Math.PI / 2;
        s.beginGowning();
      },
    };

  return (
    <div className="touch-ui">
      <div className="touch-column">
        <Mini label="Home" onClick={s.returnToTitle}>
          <Home />
        </Mini>
        {mode === 'GRID_EDIT' ? (
          <>
            <Mini label="Turn bench" onClick={() => gridSel && s.rotateGridItem(gridSel)} disabled={!gridSel}>
              <RotateCw />
            </Mini>
            <Mini label="Reset layout" onClick={s.resetLayout}>
              <Undo2 />
            </Mini>
          </>
        ) : (
          <>
            <Mini
              label="Rearrange lab"
              onClick={() => (ppe ? s.toggleGridEdit() : say('Gown up first to rearrange the lab'))}
            >
              <Grid3x3 />
            </Mini>
            <Mini label="Lab tablet" onClick={() => say('The Lab Tablet comes in a later step')}>
              <Tablet />
            </Mini>
          </>
        )}
        <Mini label="Control settings" onClick={() => setMenu((m) => !m)}>
          <Settings2 />
        </Mini>
        {menu && (
          <div className="touch-menu">
            <button
              onClick={() => {
                setMenu(false);
                setPlacing(true);
              }}
            >
              <Move /> Move joystick
            </button>
            <button
              onClick={() => {
                setMenu(false);
                setPos(null);
                localStorage.removeItem(POS_KEY);
                say('Joystick is back in the corner');
              }}
            >
              <Undo2 /> Reset joystick
            </button>
          </div>
        )}
      </div>

      {mode === 'GRID_EDIT' && <div className="touch-hint">Drag benches to move them · turn the selected one with ⟳</div>}
      {placing && (
        <div className="touch-hint touch-hint-action">
          Drag the joystick where you like it
          <button onClick={finishPlacing}>
            <Check /> Done
          </button>
        </div>
      )}
      {toast && !placing && <div className="touch-hint">{toast}</div>}

      {(mode === 'ROOM_WALK' || placing) && <Joystick pos={pos} moving={placing} onPlace={setPos} />}

      {tool && !placing && (
        <button key={tool.key} className="touch-tool" onClick={tool.run}>
          {tool.icon}
          <span>{tool.label}</span>
        </button>
      )}
    </div>
  );
}
