// ─────────────────────────────────────────────────────────────────────────────
// Atelier R&D — core data schemas (SPEC.md §3) + Slice 1 spatial/camera types.
// ─────────────────────────────────────────────────────────────────────────────

export type ChemicalPhase =
  | 'water'
  | 'oil'
  | 'emulsifier'
  | 'active'
  | 'buffer_acid_base'
  | 'preservative'
  | 'thickener';

export interface ReagentSpec {
  id: string;
  inciName: string;
  commonName: string;
  casNumber: string;
  formula: string;
  phase: ChemicalPhase;
  molecularWeight: number; // g/mol
  densityGPerMl: number; // g/mL
  pKa?: number[]; // Ionizable dissociation constants
  hlb?: number; // Surfactant HLB (1–20)
  requiredHlb?: number; // Oil phase Required HLB
  logP: number; // Octanol-water partition coefficient
  meltingPointC?: number;
  maxSafeTempC: number; // Thermal degradation threshold
  intrinsicViscosityCp: number;
  costPer100g: number;
  unlockTier: 1 | 2 | 3;
  colorHex: string;
  opacity: number; // 0.05 (clear) to 1.0 (opaque)
}

export interface VesselContentItem {
  reagentId: string;
  massGrams: number;
  isMelted: boolean;
  degradedFraction: number; // 0.0 (intact) to 1.0 (ruined)
}

export interface ReactionEvent {
  id: string;
  timestamp: number;
  type: 'EQUILIBRIUM' | 'SYNTHESIS' | 'PHASE_CHANGE' | 'WARNING';
  equation: string;
  summary: string;
}

export interface VesselEvaluation {
  totalMassGrams: number;
  volumeMl: number;
  pH: number;
  bufferCapacity: number;
  oilPhaseFraction: number;
  waterPhaseFraction: number;
  weightedRequiredHlb: number;
  deliveredHlb: number;
  hlbDelta: number;
  isEmulsified: boolean;
  phaseSeparationRisk: number; // 0.0 to 1.0
  viscosityCp: number;
  activePreservativeFraction: number; // 0.0 to 1.0 (protonated acid %)
  purityOrPotencyPct: number; // 0 to 100%
  epidermalDeliveryScore: number; // 0 to 100 (500 Da & LogP model)
  predictedShelfLifeMonths: number;
  reactionLog: ReactionEvent[];
}

export type AnalyzerId =
  | 'PH_SCANNER'
  | 'CENTRIFUGE'
  | 'VISCOMETER'
  | 'UV_VIS'
  | 'FRANZ_CELL'
  | 'STABILITY_45C';

export interface SampleVial {
  id: string;
  lotCode: string; // e.g., "LOT-004"
  customLabel: string; // e.g., "0.1M Citrate Buffer"
  createdAt: string;
  /** Immutable snapshot of the vessel evaluation at the moment of bottling. */
  readonly snapshot: Readonly<VesselEvaluation>;
  testedAnalyzers: AnalyzerId[];
  coaPassed: boolean;
}

export interface BrandCommission {
  id: string;
  brandName: string;
  title: string;
  tier: 1 | 2 | 3;
  briefDescription: string;
  targetSpecs: {
    requiredReagentIds?: string[];
    pHRange?: [number, number];
    viscosityRangeCp?: [number, number];
    minPurityPct?: number;
    maxHlbDelta?: number;
    minPreservativeActivePct?: number;
    minEpidermalDelivery?: number;
    minShelfLifeMonths?: number;
    requiredAnalyzers: SampleVial['testedAnalyzers'];
  };
  payoutCredits: number;
  reputationReward: number;
}

/** Single-source state for an active beaker / flask on the bench (CLAUDE.md §3.1). */
export interface VesselState {
  id: string;
  label: string;
  capacityMl: number;
  contents: VesselContentItem[];
  tempC: number;
  stirRpm: number;
  viscosityCp: number;
  stationId: string | null; // grid item the vessel currently sits on
}

// ── Slice 1: camera, modes & rearrangeable grid ─────────────────────────────

export type CameraMode = 'TITLE_DESK' | 'ROOM_WALK' | 'STATION_FOCUS' | 'GRID_EDIT';

export type GameMode = 'CAREER' | 'SANDBOX';

export type RotationDeg = 0 | 90 | 180 | 270;

export type StationType =
  | 'PREP_BENCH'
  | 'ANALYTICAL_BALANCE'
  | 'BUNSEN_RIG'
  | 'STIR_PLATE'
  | 'REAGENT_SHELF'
  | 'PH_SCANNER'
  | 'VIAL_PRINTER';

/**
 * One owned station on the 1.0 m lab snap grid.
 * (gridX, gridZ) is the integer cell of the footprint's minimum corner;
 * the footprint spans [gridX, gridX + w) × [gridZ, gridZ + d) metres after rotation.
 */
export interface LabGridItem {
  id: string;
  stationType: StationType;
  gridX: number;
  gridZ: number;
  rotationDeg: RotationDeg;
}

export type PlayerZone = 'AIRLOCK' | 'MAIN_LAB';

export type GowningStep = 'SANITIZE' | 'LAB_COAT' | 'GOGGLES' | 'GLOVES';
