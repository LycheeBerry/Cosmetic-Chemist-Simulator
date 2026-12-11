import { create } from 'zustand';
import type {
  CameraMode,
  GameMode,
  GowningStep,
  LabGridItem,
  PlayerZone,
  SampleVial,
  VesselState,
} from '../types/lab';
import { DEFAULT_LAB_LAYOUT } from '../data/stations';
import { SPAWN } from '../config/world';
import { sanitizeLayout, tryMoveItem, tryRotateItem } from '../engine/labGrid';
import { stationApproachPoint, stationFacingYaw } from '../engine/spatial';
import { cancelWalk, teleportPlayer } from './playerRuntime';

export const LAYOUT_STORAGE_KEY = 'atelier_rd_lab_layout_v1';
export const PROFILE_STORAGE_KEY = 'atelier_rd_profile_v1';

export const GOWNING_SEQUENCE: { step: GowningStep; label: string; ms: number }[] = [
  { step: 'SANITIZE', label: 'Sanitizing hands at the sink…', ms: 900 },
  { step: 'LAB_COAT', label: 'Buttoning white R&D lab coat…', ms: 800 },
  { step: 'GOGGLES', label: 'Fitting safety goggles…', ms: 700 },
  { step: 'GLOVES', label: 'Snapping on nitrile gloves…', ms: 700 },
];

interface ProfilePrefs {
  quickSkipAirlock: boolean;
  lastGameMode: GameMode | null;
}

// ── localStorage helpers ─────────────────────────────────────────────────────

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable: layout simply won't persist */
  }
}

function loadLayout(): LabGridItem[] {
  const stored = readJson(LAYOUT_STORAGE_KEY) as { items?: unknown } | null;
  return sanitizeLayout(stored?.items, DEFAULT_LAB_LAYOUT);
}

function loadPrefs(): ProfilePrefs {
  const p = readJson(PROFILE_STORAGE_KEY) as Partial<ProfilePrefs> | null;
  return {
    quickSkipAirlock: typeof p?.quickSkipAirlock === 'boolean' ? p.quickSkipAirlock : false,
    lastGameMode: p?.lastGameMode === 'CAREER' || p?.lastGameMode === 'SANDBOX' ? p.lastGameMode : null,
  };
}

// ── Store ────────────────────────────────────────────────────────────────────

export interface LabState {
  cameraMode: CameraMode;
  gameMode: GameMode | null;
  quickSkipAirlock: boolean;

  hasPpeEquipped: boolean;
  gowningStep: GowningStep | null;
  playerZone: PlayerZone;

  gridLayout: LabGridItem[];
  selectedStationId: string | null; // clicked / walking toward
  nearStationId: string | null; // chemist is standing at its approach point
  nearGown: 'locker' | 'sink' | null; // chemist walked up to a gowning fixture (phone tool button)
  setNearGown: (f: 'locker' | 'sink' | null) => void;
  activeStationId: string | null; // STATION_FOCUS target
  gridSelectedId: string | null; // GRID_EDIT selection (R rotates this)
  draggingId: string | null;

  // Bench state carried untouched through grid edits (populated from Slice 2 on).
  vessels: VesselState[];
  vials: SampleVial[];

  // actions
  setQuickSkipAirlock: (v: boolean) => void;
  startGame: (mode: GameMode) => void;
  returnToTitle: () => void;
  beginGowning: () => void;
  setPlayerZone: (z: PlayerZone) => void;

  selectStation: (id: string | null) => void;
  setNearStation: (id: string | null) => void;
  focusStation: (id: string) => void;
  stepBack: () => void;

  toggleGridEdit: () => void;
  setGridSelected: (id: string | null) => void;
  setDragging: (id: string | null) => void;
  moveGridItem: (id: string, gridX: number, gridZ: number) => void;
  rotateGridItem: (id: string) => void;
  resetLayout: () => void;
}

const initialPrefs = loadPrefs();
let gowningTimers: number[] = [];

export const useLabStore = create<LabState>()((set, get) => ({
  cameraMode: 'TITLE_DESK',
  gameMode: initialPrefs.lastGameMode,
  quickSkipAirlock: initialPrefs.quickSkipAirlock,

  hasPpeEquipped: false,
  gowningStep: null,
  playerZone: 'AIRLOCK',

  gridLayout: loadLayout(),
  selectedStationId: null,
  nearStationId: null,
  nearGown: null,
  activeStationId: null,
  gridSelectedId: null,
  draggingId: null,

  vessels: [],
  vials: [],

  setQuickSkipAirlock: (v) => set({ quickSkipAirlock: v }),

  startGame: (mode) => {
    gowningTimers.forEach((t) => window.clearTimeout(t));
    gowningTimers = [];
    const skip = get().quickSkipAirlock;
    if (skip) teleportPlayer(SPAWN.labEntry, Math.PI);
    else teleportPlayer(SPAWN.airlock, Math.PI);
    set({
      gameMode: mode,
      cameraMode: 'ROOM_WALK',
      hasPpeEquipped: skip,
      gowningStep: null,
      playerZone: skip ? 'MAIN_LAB' : 'AIRLOCK',
      selectedStationId: null,
      nearStationId: null,
      activeStationId: null,
      gridSelectedId: null,
      draggingId: null,
    });
  },

  returnToTitle: () => {
    cancelWalk();
    set({ cameraMode: 'TITLE_DESK', activeStationId: null, selectedStationId: null, draggingId: null });
  },

  beginGowning: () => {
    const s = get();
    if (s.hasPpeEquipped || s.gowningStep) return;
    let elapsed = 0;
    GOWNING_SEQUENCE.forEach(({ step, ms }) => {
      gowningTimers.push(window.setTimeout(() => set({ gowningStep: step }), elapsed));
      elapsed += ms;
    });
    gowningTimers.push(
      window.setTimeout(() => {
        gowningTimers = [];
        set({ gowningStep: null, hasPpeEquipped: true });
      }, elapsed),
    );
  },

  setPlayerZone: (z) => {
    if (get().playerZone !== z) set({ playerZone: z });
  },

  selectStation: (id) => set({ selectedStationId: id }),
  setNearGown: (f) => {
    if (get().nearGown !== f) set({ nearGown: f });
  },
  setNearStation: (id) => {
    if (get().nearStationId !== id) set({ nearStationId: id });
  },

  focusStation: (id) => {
    const s = get();
    if (s.cameraMode !== 'ROOM_WALK') return;
    const item = s.gridLayout.find((i) => i.id === id);
    if (!item) return;
    teleportPlayer(stationApproachPoint(item), stationFacingYaw(item));
    set({ cameraMode: 'STATION_FOCUS', activeStationId: id, selectedStationId: id, nearStationId: id });
  },

  stepBack: () => {
    const mode = get().cameraMode;
    if (mode === 'STATION_FOCUS') set({ cameraMode: 'ROOM_WALK', activeStationId: null });
    else if (mode === 'GRID_EDIT') get().toggleGridEdit();
  },

  toggleGridEdit: () => {
    const s = get();
    if (s.cameraMode === 'GRID_EDIT') {
      set({ cameraMode: 'ROOM_WALK', draggingId: null, gridSelectedId: null });
      return;
    }
    if ((s.cameraMode === 'ROOM_WALK' || s.cameraMode === 'STATION_FOCUS') && s.hasPpeEquipped) {
      cancelWalk();
      // Note: vessels, vials and inventory are intentionally left untouched.
      set({
        cameraMode: 'GRID_EDIT',
        activeStationId: null,
        selectedStationId: null,
        nearStationId: null,
        gridSelectedId: s.activeStationId,
      });
    }
  },

  setGridSelected: (id) => set({ gridSelectedId: id }),
  setDragging: (id) => set({ draggingId: id }),

  moveGridItem: (id, gridX, gridZ) => {
    const layout = get().gridLayout;
    const next = tryMoveItem(layout, id, gridX, gridZ);
    if (next !== layout) set({ gridLayout: next });
  },

  rotateGridItem: (id) => {
    const layout = get().gridLayout;
    const next = tryRotateItem(layout, id);
    if (next !== layout) set({ gridLayout: next });
  },

  resetLayout: () => set({ gridLayout: DEFAULT_LAB_LAYOUT.map((i) => ({ ...i })) }),
}));

// ── Persistence (auto-save on change) ────────────────────────────────────────

useLabStore.subscribe((state, prev) => {
  if (state.gridLayout !== prev.gridLayout) {
    writeJson(LAYOUT_STORAGE_KEY, { version: 1, items: state.gridLayout });
  }
  if (state.quickSkipAirlock !== prev.quickSkipAirlock || state.gameMode !== prev.gameMode) {
    writeJson(PROFILE_STORAGE_KEY, { quickSkipAirlock: state.quickSkipAirlock, lastGameMode: state.gameMode });
  }
});
