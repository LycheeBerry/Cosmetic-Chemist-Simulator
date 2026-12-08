import type { LabGridItem, StationType } from '../types/lab';

export interface StationCatalogEntry {
  type: StationType;
  label: string;
  shortLabel: string;
  tier: 1 | 2 | 3;
  /** Footprint in 1.0 m tiles at rotation 0 (w along X, d along Z). */
  footprint: { w: number; d: number };
  /** Work-surface height in metres — used for the STATION_FOCUS camera anchor. */
  workHeight: number;
  blurb: string;
}

export const STATION_CATALOG: Record<StationType, StationCatalogEntry> = {
  PREP_BENCH: {
    type: 'PREP_BENCH',
    label: 'Reagent & Pipette Prep Bench',
    shortLabel: 'Prep Bench',
    tier: 1,
    footprint: { w: 2, d: 1 },
    workHeight: 0.92,
    blurb: 'Weigh solids and pipette liquids into borosilicate beakers.',
  },
  ANALYTICAL_BALANCE: {
    type: 'ANALYTICAL_BALANCE',
    label: 'Analytical Balance (0.01 g)',
    shortLabel: 'Balance',
    tier: 1,
    footprint: { w: 1, d: 1 },
    workHeight: 0.92,
    blurb: 'Draft-shielded analytical balance with tare.',
  },
  BUNSEN_RIG: {
    type: 'BUNSEN_RIG',
    label: 'Bunsen Burner & Ring Stand',
    shortLabel: 'Bunsen Rig',
    tier: 1,
    footprint: { w: 1, d: 1 },
    workHeight: 1.05,
    blurb: 'Height-adjustable ring stand, gas valve & air collar.',
  },
  STIR_PLATE: {
    type: 'STIR_PLATE',
    label: 'Magnetic Stir Plate (100–1,500 RPM)',
    shortLabel: 'Stir Plate',
    tier: 1,
    footprint: { w: 1, d: 1 },
    workHeight: 0.98,
    blurb: 'PTFE stir bar & RPM dial for vortex mixing.',
  },
  REAGENT_SHELF: {
    type: 'REAGENT_SHELF',
    label: 'Raw Material Reagent Shelf',
    shortLabel: 'Reagent Shelf',
    tier: 1,
    footprint: { w: 2, d: 1 },
    workHeight: 1.2,
    blurb: 'Starter stock of raw cosmetic & biochemical reagents.',
  },
  PH_SCANNER: {
    type: 'PH_SCANNER',
    label: 'Digital pH & Purity Scanner',
    shortLabel: 'pH Scanner',
    tier: 1,
    footprint: { w: 1, d: 1 },
    workHeight: 0.95,
    blurb: 'Glass-electrode pH probe and purity readout.',
  },
  VIAL_PRINTER: {
    type: 'VIAL_PRINTER',
    label: 'Vial Label Printer',
    shortLabel: 'Vial Printer',
    tier: 1,
    footprint: { w: 1, d: 1 },
    workHeight: 0.95,
    blurb: 'Aliquot samples and print LOT labels.',
  },
};

/** Starter Tier 1 layout for a brand-new studio profile. */
export const DEFAULT_LAB_LAYOUT: LabGridItem[] = [
  { id: 'st-reagent-shelf', stationType: 'REAGENT_SHELF', gridX: -5, gridZ: -8, rotationDeg: 0 },
  { id: 'st-prep-bench', stationType: 'PREP_BENCH', gridX: -4, gridZ: -5, rotationDeg: 0 },
  { id: 'st-balance', stationType: 'ANALYTICAL_BALANCE', gridX: -7, gridZ: -4, rotationDeg: 90 },
  { id: 'st-bunsen', stationType: 'BUNSEN_RIG', gridX: -1, gridZ: -5, rotationDeg: 0 },
  { id: 'st-stir-plate', stationType: 'STIR_PLATE', gridX: 1, gridZ: -5, rotationDeg: 0 },
  { id: 'st-ph-scanner', stationType: 'PH_SCANNER', gridX: 6, gridZ: -4, rotationDeg: 270 },
  { id: 'st-vial-printer', stationType: 'VIAL_PRINTER', gridX: 4, gridZ: -8, rotationDeg: 0 },
];
