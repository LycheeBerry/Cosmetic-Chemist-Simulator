# Unified 3D Cosmetic R&D & Contract Formulation Simulator

## 1. Gameplay Loop & Progressive Tiers
The game replaces linear story cutscenes with an **Independent Cosmetic R&D Contract Studio** loop:
**Accept Brand Commission $\rightarrow$ Synthesize / Formulate at Bench $\rightarrow$ Aliquot & Label Vial $\rightarrow$ Verify in QC Analyzers $\rightarrow$ Ship Certificate of Analysis (CoA) $\rightarrow$ Earn Reputation & Funds to Upgrade Lab.**

### Three Progressive Equipment & Science Tiers
*(All 3 tiers unlock progressively in Career Mode via Studio Reputation, or are immediately available in Open Sandbox Mode.)*

| Tier | Unlocked Equipment | Core Biochemical & Formulation Mechanics |
| :--- | :--- | :--- |
| **Tier 1: Bench Synthesis & Prep** | Analytical Balance (`0.01g`), Height-Adjustable Bunsen Burner + Ring Stand, Magnetic Stir Plate (`100–1,500 RPM`), Vial Label Printer, Digital pH & Purity Scanner | Mass/mole stoichiometry, acid-base neutralization, Henderson-Hasselbalch buffer prep (`0.1M Citrate`), simple esterification, thermal degradation limits |
| **Tier 2: Emulsions & Physical QC** | Overhead High-Shear Homogenizer, Benchtop Centrifuge (`3,000 RPM`), Rotational Viscometer (`cP`) | Oil-in-Water (O/W) & W/O phase balance, weighted Required HLB matching, electrolyte/carbomer incompatibility, accelerated creaming/coalescence checks |
| **Tier 3: Skin Delivery & Stability** | Franz Diffusion Cell & Stratum Corneum Microscope, Dual-Zone Stability Incubator (`4°C` / `45°C`) | 500 Dalton rule & $\log P$ epidermal partitioning, preservative protonated fraction ($pK_a$ vs. pH), 12-week Arrhenius potency & viscosity drift |

---

## 2. Spatial Flow & Camera Choreography

### Act 1: Title Desk & Mode Select (`TITLE_DESK`)
- Camera frames a sunlit close-up of a borosilicate beaker, closed pastel-pink Lab Tablet, and digital pH meter.
- Buttons: **Start Career Studio**, **Open Formulation Sandbox**, and a toggle **`[✓] Quick-Skip Airlock`** (unchecked by default on new profiles).

### Act 2: Sterilization & Gowning Airlock (`ROOM_WALK` — Airlock Zone)
- Player spawns in a bright tiled airlock room with a hand-sanitization sink, PPE locker, and frosted glass sliding doors with an LED status bar (`#EF4444` Locked).
- Clicking the **PPE Locker / Sink** triggers a gowning sequence: character puts on white R&D lab coat, nitrile gloves, and safety goggles. Airlock LED turns `#10B981` (Ready) and doors slide open into the Main Lab.

### Act 3: Main Lab Navigation & Station Focus (`ROOM_WALK` $\leftrightarrow$ `STATION_FOCUS`)
- **Movement:** Click any station (auto-walk) or move with `WASD`.
- **Engaging a Station:** Clicking **`[ Focus Bench ]`** (or double-clicking equipment) transitions `CameraMode` to `STATION_FOCUS`, gliding the camera (`0.75s` lerp) to a dedicated macro workspace:
  - *Bunsen Burner Rig:* Drag vertical ring-stand height (`2 cm – 18 cm`), adjust gas valve (`0–100%`), and rotate air collar (`0.0` luminous yellow soot flame $\rightarrow$ `1.0` roaring blue inner cone).
  - *Magnetic Stir Plate:* Drop PTFE stir bar into beaker and turn RPM dial (`0 – 1,500 RPM`) to form a viscosity-dependent liquid vortex.
  - *Reagent & Pipette Station:* Click reagents from the drawer to weigh solids or pipette liquids with live scale readout (`0.00 g`) and meniscus rise.
- **Manual Back-Out:** Camera stays locked on the active apparatus until the player presses `Esc` or clicks **`[ ← Step Back ]`**.

### Act 4: Persistent Rearrangeable Grid (`GRID_EDIT` — `[B]` Key)
- Toggles an elevated isometric view over the lab floor grid (`1.0m` tiles).
- Players can click-drag and rotate (`R` key) any owned bench, Bunsen stand, stir plate, shelf, or QC analyzer.
- Layout auto-saves to `localStorage` (`atelier_rd_lab_layout_v1`) and persists across sessions without clearing vessels or vials.

---

## 3. Core Data Schemas (`src/types/lab.ts`)

```typescript
export type ChemicalPhase = 'water' | 'oil' | 'emulsifier' | 'active' | 'buffer_acid_base' | 'preservative' | 'thickener';

export interface ReagentSpec {
  id: string;
  inciName: string;
  commonName: string;
  casNumber: string;
  formula: string;
  phase: ChemicalPhase;
  molecularWeight: number;      // g/mol
  densityGPerMl: number;        // g/mL
  pKa?: number[];               // Ionizable dissociation constants
  hlb?: number;                 // Surfactant HLB (1–20)
  requiredHlb?: number;         // Oil phase Required HLB
  logP: number;                 // Octanol-water partition coefficient
  meltingPointC?: number;
  maxSafeTempC: number;         // Thermal degradation threshold
  intrinsicViscosityCp: number;
  costPer100g: number;
  unlockTier: 1 | 2 | 3;
  colorHex: string;
  opacity: number;              // 0.05 (clear) to 1.0 (opaque)
}

export interface VesselContentItem {
  reagentId: string;
  massGrams: number;
  isMelted: boolean;
  degradedFraction: number;     // 0.0 (intact) to 1.0 (ruined)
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
  phaseSeparationRisk: number;  // 0.0 to 1.0
  viscosityCp: number;
  activePreservativeFraction: number; // 0.0 to 1.0 (protonated acid %)
  purityOrPotencyPct: number;   // 0 to 100%
  epidermalDeliveryScore: number; // 0 to 100 (500 Da & LogP model)
  predictedShelfLifeMonths: number;
  reactionLog: ReactionEvent[];
}

export interface ReactionEvent {
  id: string;
  timestamp: number;
  type: 'EQUILIBRIUM' | 'SYNTHESIS' | 'PHASE_CHANGE' | 'WARNING';
  equation: string;
  summary: string;
}

export interface SampleVial {
  id: string;
  lotCode: string;              // e.g., "LOT-004"
  customLabel: string;          // e.g., "0.1M Citrate Buffer"
  createdAt: string;
  snapshot: VesselEvaluation;
  testedAnalyzers: ('PH_SCANNER' | 'CENTRIFUGE' | 'VISCOMETER' | 'UV_VIS' | 'FRANZ_CELL' | 'STABILITY_45C')[];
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
```
### 4. Pure Chemistry & Physics Engine (`src/engine/`)

1. **`stoichiometry.ts` & `bufferMath.ts`:**
    
    - Converts `massGrams` $\rightarrow$ moles ($n = m / M_w$) and molarity ($M = n / V_{\text{L}}$).
        
    - Computes pH via **Henderson-Hasselbalch** ($\text{pH} = pK_a + \log_{10}([\text{A}^-]/[\text{HA}])$) for weak acid/base buffers (e.g., Citric Acid / NaOH) and strong acid/base excess proton concentration.
        
    - Calculates **Active Preservative Fraction** for organic acid preservatives (Sorbic Acid $pK_a = 4.76$, Benzoic Acid $pK_a = 4.20$):
        
        $$f_{\text{active}} = \frac{1}{1 + 10^{(\text{pH} - pK_a)}}$$
        
2. **`thermalModel.ts` (Bunsen Burner & Ring Stand):**
    
    - Flame temperature $T_{\text{flame}}$ interpolates from $320^\circ\text{C}$ (air collar `0.0`, yellow flame) to $1,350^\circ\text{C}$ (air collar `1.0`, blue inner cone) scaled by gas valve flow.
        
    - Heat transfer rate scales inversely with squared ring-stand height above barrel ($h_{\text{cm}} \in [2, 18]$).
        
    - Exceeding a reagent's `maxSafeTempC` increments `degradedFraction` per second and emits a `WARNING` event to the Live Reaction Ticker.
        
3. **`emulsionPhysics.ts` (HLB, Vortex & Viscosity):**
    
    - Computes weighted `requiredHlb` across all `'oil'` phase ingredients and weighted `deliveredHlb` across all `'emulsifier'` ingredients.
        
    - Emulsification requires `tempC >= max(meltingPointC)`, `stirRpm >= 600`, and `|deliveredHlb - requiredHlb| <= 1.5`.
        
    - Viscosity (`viscosityCp`) combines base phase viscosities, thickener hydration curves, and **electrolyte crash penalty** (high ionic strength collapses carbomer gels).
        
4. **`skinFluxAndStability.ts` (Tier 3 Analyzers):**
    
    - **Franz Diffusion Cell:** Evaluates active ingredients against the **500 Dalton rule** ($M_w \le 500\text{ Da}$) and optimal lipophilicity window ($\log P \in [1.0, 3.5]$), boosted by penetration enhancers (Propanediol, Ethoxydiglycol).
        
    - **Arrhenius Stability Incubator ($45^\circ\text{C}$):** Models potency loss rate $k = A e^{-E_a / RT}$ amplified by out-of-range pH and prior thermal stress.
        

## 5. The 5-Tab Cute Lab Tablet (`[Tab]` / `[J]`)

1. **Commissions:** Filterable brand briefs (Tier 1–3) showing target tolerances, required QC analyzer stamps, payout, and a **"Pin to Bench HUD"** button.
    
2. **Synthesis & Formula Codex:** Interactive recipe cards for foundational compounds (e.g., _0.1M Citrate Buffer_, _Isopropyl Myristate Ester_, _Stearate O/W Base_, _Squalane Barrier Lotion_) plus a **"+ Create Custom Compound"** builder.
    
3. **Supply & Lab Shop:** Spend earned credits on raw chemical refills, empty sample vials, upgraded 3D stations (Magnetic Stir Plate, Centrifuge, Viscometer, UV-Vis, Franz Cell, Stability Incubator), and studio room expansions.
    
4. **Cute Field Notes & Stickers:** Lined/grid scratchpad with draggable pastel lab stickers (beakers, sparkles, pH strips, warning badges) and one-click **"Save Current Vessel as Custom Formula"**.
    
5. **AI Formulation Copilot:** Prompt-driven assistant (accepts natural language cosmetic briefs or troubleshooting questions) returning structured reagent recommendations, target pH/HLB notes, and a **"Load Suggested Reagents to Bench"** button.
    

## 6. 4-Slice Build Plan (For Claude Code Execution)

- **Slice 1 — 3D Studio, Sterilization Airlock & Rearrangeable Grid:**
    
    - Scaffold Vite + React + R3F + Zustand.
        
    - Build `SterilizationRoom` (PPE gowning trigger + sliding airlock door), `MainLabRoom`, `CharacterController` (`WASD` + click-to-walk), `CameraRig` (`STATION_FOCUS` lerp + `Esc` step-back), and `[B]` `LabGridEditor` persisted to `localStorage`.
        
- **Slice 2 — Borosilicate Glassware, Viscosity/Flame Shaders & Chemistry Core:**
    
    - Implement `reagents.ts` (starter 22 chemicals), `stoichiometry.ts`, `bufferMath.ts`, `thermalModel.ts`, and `emulsionPhysics.ts`.
        
    - Build `LiquidBeaker` (`IOR 1.47` glass + viscosity-driven vertex shader + magnetic stir vortex), `BunsenBurner` (adjustable ring height + yellow-to-blue flame shader), and top-right **Live Reaction Ticker**.
        
- **Slice 3 — Labeled Vials, QC Analyzers & 5-Tab Lab Tablet (Tabs 1–4):**
    
    - Build `VialLabeler` station + `PHScanner`, `Centrifuge`, `Viscometer`, and `UVVisAnalyzer` 3D stations.
        
    - Build `LabTabletModal` with **Commissions**, **Synthesis Codex**, **Supply & Lab Shop**, and **Cute Field Notes & Stickers** + CoA payout loop.
        
- **Slice 4 — Tier 3 Skin/Stability Analyzers, Custom Compound Creator & AI Copilot:**
    
    - Add `FranzDiffusionCell` (interactive stratum corneum cross-section) and `StabilityIncubator` (`4°C/45°C` fast-forward).
        
    - Add the **Custom Compound Creator** modal and **Tab 5: AI Formulation Copilot** inside the Lab Tablet.
# 7. Folder Structure
src/
├── types/
│   └── lab.ts                  # ReagentSpec, VesselState, SampleVial, BrandCommission, GridItem
├── data/
│   ├── reagents.ts             # 22 accurate raw cosmetic & biochemical reagents
│   ├── synthesisRecipes.ts     # Tier 1–3 compound & formulation blueprints
│   └── commissions.ts          # Brand briefs across Tiers 1, 2, and 3
├── engine/
│   ├── stoichiometry.ts        # Moles, w/w%, reaction equations
│   ├── bufferMath.ts           # Henderson-Hasselbalch pH & active preservative fraction
│   ├── thermalModel.ts         # Bunsen height/flame heat transfer & thermal decay
│   ├── emulsionPhysics.ts      # HLB balance, vortex shear, viscosity (cP)
│   └── skinFluxAndStability.ts # 500 Da / LogP flux & Arrhenius 45°C shelf-life
├── store/
│   └── useLabStore.ts          # Zustand store (cameraMode, gridLayout, activeVessel, vials, credits)
├── scene/
│   ├── LabCanvas.tsx           # R3F Canvas, lighting, environment, CameraRig
│   ├── SterilizationRoom.tsx   # Airlock sink/locker PPE check & frosted door
│   ├── MainLabRoom.tsx         # Floor grid, walls, dynamic station placement
│   ├── CharacterController.tsx # Stylized R&D chemist avatar + walk target
│   └── stations/
│       ├── LiquidBeaker.tsx    # IOR 1.47 glass, viscosity liquid mesh, magnetic stir bar
│       ├── BunsenBurner.tsx    # Ring-stand height drag, air collar, flame shader
│       ├── VialLabeler.tsx     # Aliquot & custom LOT label printer
│       └── QcAnalyzers.tsx     # pH Scanner, Centrifuge, Viscometer, UV-Vis, Franz Cell
└── tablet/
    ├── LabTabletModal.tsx      # 5-tab cute coquette-science iPad shell
    ├── CommissionsTab.tsx      # Brand briefs & CoA shipping
    ├── CodexTab.tsx            # Synthesis recipes & Custom Compound Creator
    ├── ShopTab.tsx             # Equipment upgrades, reagent refills & [B] grid toggle
    ├── NotesTab.tsx            # Editable scratchpad, cute stickers & saved formulas
    └── AiCopilotTab.tsx        # Prompt-to-formulation assistant

