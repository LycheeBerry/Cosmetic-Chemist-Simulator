# Cosmetic R&D & Contract Formulation Studio

## 1. Project Identity & Core Vision
- **Working Title:** Atelier R&D: Cosmetic Formulation & Synthesis Studio
- **Genre:** Stylized 3D Cosmetic Chemistry & Contract Formulation Simulator (inspired by *HoloLAB Champions* tactile 3D, *CHEMIST* reaction tickers, *Night Lab Simulator* vial routing & rearrangeable grids, and *TCG Card Shop Simulator* progression).
- **Tech Stack:** Vite + React 18 + TypeScript + `@react-three/fiber` + `@react-three/drei` + `three` + `zustand` + Tailwind CSS + Lucide Icons.
- **Core Architectural Rule:** All chemistry, thermodynamics, stoichiometry, HLB balance, Henderson-Hasselbalch buffer math, skin permeation, and stability calculations live in pure, unit-testable TypeScript modules under `src/engine/`. **Never embed chemical formulas or physics calculations inside React components or R3F `useFrame` loops.**

---

## 2. Visual & Aesthetic Direction ("Coquette-Clean R&D Studio")
- **3D Scene Atmosphere:** Bright, warm daylight studio with soft ambient occlusion, frosted glass airlock doors, brushed stainless steel instruments, pale birch/white lab benches, and clear borosilicate glassware (`IOR 1.47`).
- **UI Palette & Design Tokens:**
  - **Canvas / Tablet Base:** `#FAF6F8` (Soft Alabaster Blush)
  - **Elevated Cards / Panels:** `#FFFFFF` with `1px solid #EADCE3` border
  - **Primary Accent:** `#E85D9E` (Lab Rose / Pipette Pink)
  - **Secondary Scientific Accent:** `#38BDF8` (Bunsen Blue) & `#10B981` (Pass / Mint LED)
  - **Warning / Thermal Alert:** `#F59E0B` (Amber) & `#EF4444` (Degradation Red)
  - **Ink / Primary Text:** `#231F22` | **Muted Metadata:** `#6E636A`
  - **Typography:** Clean geometric sans (`Plus Jakarta Sans` / `Inter`) for UI; monospace (`JetBrains Mono`) for telemetry readouts (`pH`, `°C`, `cP`, `g`, `RPM`), CAS numbers, and balanced chemical equations.
- **No Unrendered Markdown or Clutter:** Keep the 3D viewport 90%+ unobstructed. Dock telemetry cleanly at screen edges and house all progression, recipes, shop catalogs, notes, and AI chat inside the 5-tab **Lab Tablet** (`[Tab]` or `[J]`).

---

## 3. Non-Negotiable Engineering Laws
1. **Single-Source Vessel & Vial State:**
   - Every active beaker/flask is represented by a `VesselState` object.
   - Every aliquoted vial is a `SampleVial` object containing an immutable snapshot of `VesselEvaluation` at the moment of bottling.
   - All QC analyzers (`pH Scanner`, `Centrifuge`, `Viscometer`, `UV-Vis/HPLC`, `Franz Diffusion Cell`, `Stability Incubator`) read `SampleVial.snapshot`—never duplicate physics per machine.
2. **Smooth Camera State Machine (`CameraMode`):**
   - Must support four deterministic states: `'TITLE_DESK' | 'ROOM_WALK' | 'STATION_FOCUS' | 'GRID_EDIT'`.
   - `STATION_FOCUS` smoothly lerps camera position and target (`0.75s` damped interpolation) to the engaged station's anchor and locks orbit drift until the user explicitly presses `Esc` or clicks **`[ ← Step Back ]`**.
3. **Persistent Rearrangeable Lab Grid (`[B]` Key):**
   - All stations sit on a `1.0m` snap grid (`gridX`, `gridZ`, `rotationDeg`) persisted to `localStorage` under `atelier_rd_lab_layout_v1`.
   - Entering `GRID_EDIT` mode must never reset or clear active vessels, reagent inventory, or labeled vials.
4. **Borosilicate Glass & Shader Standards:**
   - Glassware uses `THREE.MeshPhysicalMaterial` (`transmission: 0.94`, `ior: 1.47`, `roughness: 0.06`, `thickness: 0.15`, `transparent: true`).
   - Liquid fill meshes must read `viscosityCp` and `stirRpm` from `VesselState` to drive vertex wave amplitude, damping, and magnetic vortex depth.
5. **Vertical-Slice Discipline:**
   - Build strictly in the 4 slices defined in `SPEC.md`. Do not scaffold Slice 3 or Slice 4 UI until Slice 1 and Slice 2 compile cleanly with zero TypeScript errors.