import {
  ArrowLeft,
  Check,
  Crosshair,
  DoorClosed,
  DoorOpen,
  Grid3x3,
  Home,
  Lock,
  RotateCw,
  Undo2,
} from "lucide-react";
import { useLabStore, GOWNING_SEQUENCE } from "../store/useLabStore";
import { STATION_CATALOG } from "../data/stations";
import { Portrait } from "./Portrait";
import { TouchControls } from "./TouchControls";
import { useTouchUI } from "../lib/touch";

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-md border border-line bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink shadow-[0_1px_0_#eadce3]">
      {children}
    </kbd>
  );
}

function PpeChip({ label, on }: { label: string; on: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        on
          ? "border-mint/40 bg-mint/10 text-mint"
          : "border-line bg-blush text-muted"
      }`}
    >
      {on && <Check className="h-3 w-3" strokeWidth={3} />}
      {label}
    </span>
  );
}

function ChemistCard({ compact }: { compact?: boolean }) {
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const step = useLabStore((s) => s.gowningStep);
  const gameMode = useLabStore((s) => s.gameMode);
  const stepIdx = step
    ? GOWNING_SEQUENCE.findIndex((g) => g.step === step)
    : -1;
  const done = (i: number) => ppe || stepIdx > i;
  return (
    <div
      className={`panel pointer-events-auto flex items-center gap-3 p-2.5 pr-4 ${compact ? "origin-top-left scale-[0.82]" : ""}`}
    >
      <Portrait
        ppe={ppe}
        className="h-14 w-14 shrink-0 rounded-xl border border-line"
      />
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold">R&amp;D Chemist</span>
          <span className="rounded-full bg-rose-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-rose">
            {gameMode === "SANDBOX" ? "SANDBOX" : "CAREER"}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          <PpeChip label="Lab coat" on={done(1)} />
          <PpeChip label="Goggles" on={done(2)} />
          <PpeChip label="Nitrile gloves" on={done(3)} />
        </div>
      </div>
    </div>
  );
}

function Telemetry() {
  const mode = useLabStore((s) => s.cameraMode);
  const zone = useLabStore((s) => s.playerZone);
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const returnToTitle = useLabStore((s) => s.returnToTitle);
  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <div className="panel flex items-center gap-3 px-3 py-2 font-mono text-[11px] text-muted">
        <span>
          CAM <span className="font-semibold text-ink">{mode}</span>
        </span>
        <span className="h-3 w-px bg-line" />
        <span>
          ZONE{" "}
          <span className="font-semibold text-ink">
            {zone === "AIRLOCK" ? "AIRLOCK" : "MAIN LAB"}
          </span>
        </span>
        <span className="h-3 w-px bg-line" />
        <span
          className={`flex items-center gap-1 font-semibold ${ppe ? "text-mint" : "text-degrade"}`}
        >
          {ppe ? (
            <DoorOpen className="h-3.5 w-3.5" />
          ) : (
            <DoorClosed className="h-3.5 w-3.5" />
          )}
          {ppe ? "DOOR READY" : "DOOR LOCKED"}
        </span>
      </div>
      <button
        onClick={returnToTitle}
        title="Back to title desk"
        className="panel flex h-9 w-9 items-center justify-center text-muted transition hover:text-rose"
      >
        <Home className="h-4 w-4" />
      </button>
    </div>
  );
}

function GowningToast() {
  const step = useLabStore((s) => s.gowningStep);
  if (!step) return null;
  const idx = GOWNING_SEQUENCE.findIndex((g) => g.step === step);
  const entry = GOWNING_SEQUENCE[idx];
  return (
    <div className="panel pointer-events-none absolute left-1/2 top-24 w-[340px] -translate-x-1/2 p-4">
      <div className="text-sm font-semibold text-ink">{entry.label}</div>
      <div className="mt-2.5 flex gap-1.5">
        {GOWNING_SEQUENCE.map((g, i) => (
          <div
            key={g.step}
            className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-rose" : "bg-line"}`}
          />
        ))}
      </div>
    </div>
  );
}

function ContextBar({ touch }: { touch: boolean }) {
  const mode = useLabStore((s) => s.cameraMode);
  const zone = useLabStore((s) => s.playerZone);
  const ppe = useLabStore((s) => s.hasPpeEquipped);
  const nearId = useLabStore((s) => s.nearStationId);
  const layout = useLabStore((s) => s.gridLayout);
  const focusStation = useLabStore((s) => s.focusStation);
  const near = nearId ? layout.find((i) => i.id === nearId) : null;

  if (mode !== "ROOM_WALK") return null;
  if (touch)
    return zone === "AIRLOCK" && !ppe ? (
      <div className="pointer-events-none absolute inset-x-0 top-24 flex justify-center pl-4 pr-[72px]">
        <div className="panel flex items-center gap-2 px-4 py-2 text-sm text-ink">
          <Lock className="h-4 w-4 shrink-0 text-degrade" />
          <span>
            Gown up at the <b className="text-rose">PPE Locker</b> or{" "}
            <b className="text-rose">Hand Sink</b> to unlock the lab.
          </span>
        </div>
      </div>
    ) : null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center gap-3">
      {near && (
        <button
          onClick={() => focusStation(near.id)}
          className="pointer-events-auto flex items-center gap-2 rounded-full bg-rose px-5 py-2.5 font-semibold text-white shadow-lg shadow-rose/30 transition hover:brightness-105"
        >
          <Crosshair className="h-4 w-4" />[ Focus Bench ]
          <span className="font-normal opacity-90">
            · {STATION_CATALOG[near.stationType].shortLabel}
          </span>
          <Kbd>E</Kbd>
        </button>
      )}
      {zone === "AIRLOCK" && !ppe && (
        <div className="panel flex items-center gap-2 px-4 py-2 text-sm text-ink">
          <Lock className="h-4 w-4 text-degrade" />
          Gown up at the <b className="text-rose">PPE Locker</b> or{" "}
          <b className="text-rose">Hand Sink</b> to unlock the lab.
        </div>
      )}
      <div className="panel flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <Kbd>W</Kbd>
          <Kbd>A</Kbd>
          <Kbd>S</Kbd>
          <Kbd>D</Kbd> walk
        </span>
        <span>Click floor / station to walk</span>
        <span>Double-click station to focus</span>
        {ppe && (
          <span className="flex items-center gap-1.5">
            <Kbd>B</Kbd> rearrange lab
          </span>
        )}
      </div>
    </div>
  );
}

function FocusPanel({ touch }: { touch: boolean }) {
  const mode = useLabStore((s) => s.cameraMode);
  const activeId = useLabStore((s) => s.activeStationId);
  const layout = useLabStore((s) => s.gridLayout);
  const stepBack = useLabStore((s) => s.stepBack);
  const item = activeId ? layout.find((i) => i.id === activeId) : null;
  if (mode !== "STATION_FOCUS" || !item) return null;
  const entry = STATION_CATALOG[item.stationType];
  return (
    <>
      {!touch && (
        <button
          onClick={stepBack}
          className="panel pointer-events-auto absolute left-4 top-24 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-rose hover:text-rose"
        >
          <ArrowLeft className="h-4 w-4" />[ ← Step Back ]<Kbd>Esc</Kbd>
        </button>
      )}
      <div
        className={`panel pointer-events-none absolute left-1/2 -translate-x-1/2 px-5 py-3 text-center ${
          touch ? "top-24 w-max max-w-[calc(100%-140px)]" : "bottom-5"
        }`}
      >
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-rose">
          Station Focus · Tier {entry.tier}
        </div>
        <div className="mt-0.5 text-base font-bold">{entry.label}</div>
        <div className="text-xs text-muted">{entry.blurb}</div>
      </div>
    </>
  );
}

function GridEditBanner() {
  const mode = useLabStore((s) => s.cameraMode);
  const selectedId = useLabStore((s) => s.gridSelectedId);
  const layout = useLabStore((s) => s.gridLayout);
  const rotate = useLabStore((s) => s.rotateGridItem);
  const reset = useLabStore((s) => s.resetLayout);
  const toggle = useLabStore((s) => s.toggleGridEdit);
  if (mode !== "GRID_EDIT") return null;
  const sel = selectedId ? layout.find((i) => i.id === selectedId) : null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
      <div className="panel pointer-events-auto flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
        <Grid3x3 className="h-5 w-5 text-rose" />
        <div>
          <div className="font-bold">Rearrange Lab Grid</div>
          <div className="text-xs text-muted">
            Drag stations on the 1.0 m grid · <Kbd>R</Kbd> rotate · auto-saved ·
            vessels &amp; vials are untouched
          </div>
        </div>
        <span className="mx-1 h-8 w-px bg-line" />
        <div className="font-mono text-xs text-muted">
          {sel ? (
            <>
              <span className="font-semibold text-ink">
                {STATION_CATALOG[sel.stationType].shortLabel}
              </span>{" "}
              · X{sel.gridX} Z{sel.gridZ} · {sel.rotationDeg}°
            </>
          ) : (
            "No station selected"
          )}
        </div>
        <button
          disabled={!sel}
          onClick={() => sel && rotate(sel.id)}
          className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold transition enabled:hover:border-rose enabled:hover:text-rose disabled:opacity-40"
        >
          <RotateCw className="h-4 w-4" /> Rotate
        </button>
        <button
          onClick={reset}
          className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold transition hover:border-amber hover:text-amber"
        >
          <Undo2 className="h-4 w-4" /> Reset
        </button>
        <button
          onClick={toggle}
          className="flex items-center gap-1.5 rounded-lg bg-rose px-3 py-1.5 font-semibold text-white transition hover:brightness-105"
        >
          <Check className="h-4 w-4" /> Done <Kbd>B</Kbd>
        </button>
      </div>
    </div>
  );
}

export function GameHud() {
  const touch = useTouchUI();
  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <div className="absolute left-4 top-4">
        <ChemistCard compact={touch} />
      </div>
      {!touch && (
        <div className="absolute right-4 top-4">
          <Telemetry />
        </div>
      )}
      <GowningToast />
      <ContextBar touch={touch} />
      <FocusPanel touch={touch} />
      {!touch && <GridEditBanner />}
      {touch && <TouchControls />}
    </div>
  );
}
