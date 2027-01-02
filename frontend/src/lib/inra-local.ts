import {
  AlertItem,
  AnimalCategory,
  AnimalProfile,
  ConstraintSetting,
  DairyBreed,
  IngredientItem,
  LactationStage,
  NutritionStandard,
  NutritionalRequirements,
  RationEvaluation,
  RationLineResult,
  YoungBullType,
} from "./types";

// Préréglages indicatifs par race laitière (tous les champs restent modifiables librement par l'utilisateur)
export const DAIRY_BREED_PRESETS: Record<
  Exclude<DairyBreed, "custom">,
  {
    liveWeightKg: number;
    milkYieldL: number;
    fatGL: number;
    proteinGL: number;
    lactationStage: LactationStage;
    activityFactor: number;
    parityMultiparous: boolean;
    bodyConditionScore: number;
  }
> = {
  prim_holstein: { liveWeightKg: 650, milkYieldL: 30, fatGL: 38, proteinGL: 32, lactationStage: "mid", activityFactor: 1.1, parityMultiparous: true, bodyConditionScore: 2.5 },
  montbeliarde: { liveWeightKg: 675, milkYieldL: 24, fatGL: 39, proteinGL: 33, lactationStage: "mid", activityFactor: 1.1, parityMultiparous: true, bodyConditionScore: 3.0 },
  normande: { liveWeightKg: 690, milkYieldL: 22, fatGL: 42, proteinGL: 35, lactationStage: "mid", activityFactor: 1.1, parityMultiparous: true, bodyConditionScore: 3.0 },
  fleckvieh: { liveWeightKg: 680, milkYieldL: 25, fatGL: 40, proteinGL: 34, lactationStage: "mid", activityFactor: 1.1, parityMultiparous: true, bodyConditionScore: 3.0 },
  brune_des_alpes: { liveWeightKg: 640, milkYieldL: 24, fatGL: 40, proteinGL: 35, lactationStage: "mid", activityFactor: 1.1, parityMultiparous: true, bodyConditionScore: 2.75 },
  jersiaise: { liveWeightKg: 420, milkYieldL: 20, fatGL: 52, proteinGL: 38, lactationStage: "mid", activityFactor: 1.1, parityMultiparous: true, bodyConditionScore: 2.5 },
  locale_amelioree: { liveWeightKg: 450, milkYieldL: 12, fatGL: 40, proteinGL: 33, lactationStage: "mid", activityFactor: 1.2, parityMultiparous: true, bodyConditionScore: 2.5 },
};

// Coefficients allométriques INRA 2018 (Chap. 19.4.1, Tableau 19.3, éq. 19.18) : CI (UEB/j) = itype × PV^c
// + % PV indicatif FEDNA/NRC (kg MS) différenciant les types laitiers (ingestion supérieure) et viande
export const YOUNG_BULL_INRA_2018: Record<
  YoungBullType,
  { itype: number; c: number; formulaLabel: string; fednaDmiPctLw: number }
> = {
  beef_ref: { itype: 0.284, c: 0.54, formulaLabel: "0,284 × PV^0,54", fednaDmiPctLw: 0.0245 },
  beef_limited: { itype: 0.22, c: 0.57, formulaLabel: "0,220 × PV^0,57", fednaDmiPctLw: 0.023 },
  beef_high: { itype: 0.233, c: 0.575, formulaLabel: "0,233 × PV^0,575", fednaDmiPctLw: 0.0255 },
  dairy: { itype: 0.157, c: 0.652, formulaLabel: "0,157 × PV^0,652", fednaDmiPctLw: 0.028 },
  dairy_cross: { itype: 0.2, c: 0.6, formulaLabel: "0,200 × PV^0,60", fednaDmiPctLw: 0.026 },
};

export const ANIMAL_CATEGORY_DEFAULTS: Record<
  AnimalCategory,
  {
    species: "beef_cattle" | "sheep";
    defaultWeightKg: number;
    defaultAdgG: number;
    inraUeFactor: number; // Coefficient appliqué à PV^0.75 (UEB ou UEM)
    fednaDmiPctLw: number; // % du poids vif en kg MS (FEDNA / NRC)
  }
> = {
  young_bull: { species: "beef_cattle", defaultWeightKg: 400, defaultAdgG: 1200, inraUeFactor: 0.085, fednaDmiPctLw: 0.026 }, // Tab. 9.10 INRA 2007/2010
  bull: { species: "beef_cattle", defaultWeightKg: 750, defaultAdgG: 300, inraUeFactor: 0.082, fednaDmiPctLw: 0.022 },        // Tab. 9.12 INRA 2007/2010
  steer: { species: "beef_cattle", defaultWeightKg: 500, defaultAdgG: 1000, inraUeFactor: 0.094, fednaDmiPctLw: 0.025 },      // Tab. 9.14 INRA 2007/2010
  cull_cow: { species: "beef_cattle", defaultWeightKg: 620, defaultAdgG: 900, inraUeFactor: 0.098, fednaDmiPctLw: 0.024 },    // Tab. 6.5 INRA 2007/2010
  lamb: { species: "sheep", defaultWeightKg: 30, defaultAdgG: 250, inraUeFactor: 0.075, fednaDmiPctLw: 0.032 },
  ram: { species: "sheep", defaultWeightKg: 85, defaultAdgG: 100, inraUeFactor: 0.081, fednaDmiPctLw: 0.022 },               // Tab. 10.3 (NEC 3) + p. 302
  cull_ewe: { species: "sheep", defaultWeightKg: 55, defaultAdgG: 150, inraUeFactor: 0.081, fednaDmiPctLw: 0.026 },           // Tab. 10.3 (NEC 3–3,5)
};

export const DEFAULT_ANIMAL_PROFILE: AnimalProfile = {
  id: "demo-vl-1",
  name: "Vaches laitières — Haute prod.",
  farmName: "Ferme Pilote",
  species: "dairy_cattle",
  headCount: 40,
  liveWeightKg: 650,
  activityFactor: 1.1,
  parityMultiparous: true,
  milkYieldL: 28,
  milkPriceDzdL: 90,
  fatGL: 38,
  proteinGL: 32,
  lactationStage: "mid",
  targetAdgG: 0,
  dairyBreed: "prim_holstein",
  bodyConditionScore: 2.5,
  climateMode: "normal",
  useInraInteractions: true,
};

import {
  DEFAULT_VISIBLE_CODES,
  FULL_INGREDIENTS_CATALOG,
  SPECIES_PRESET_VISIBLE_CODES,
} from "./inra-fedna-catalog";

export { DEFAULT_VISIBLE_CODES, SPECIES_PRESET_VISIBLE_CODES };

/**
 * Catalogue complet issu des tables officielles fournies par l'utilisateur :
 * INRA 2018 – Ruminants (Systali) & FEDNA 2019 (v. 15.01.2021), converti en base kg MS.
 */
export const INITIAL_INGREDIENTS: IngredientItem[] = FULL_INGREDIENTS_CATALOG;

export const INITIAL_QUANTITIES_AS_FED: Record<string, number> = {
  ENS_MAIS: 28.8,
  FOIN_GRAM: 4.65,
  PAILLE: 0.57,
  MAIS_GR: 1.8,
  SON_BLE: 1.38,
  TT_COLZA: 2.25,
  TT_SOJA: 1.14,
  CMV_18_6: 0.2,
  CARB_CA: 0.12,
};

export function computeBacaMeq(ing: {
  naG?: number;
  kG?: number;
  clG?: number;
  sG?: number;
}): number {
  const na = ing.naG ?? 0;
  const k = ing.kG ?? 0;
  const cl = ing.clG ?? 0;
  const s = ing.sG ?? 0;
  return Math.round(43.5 * na + 25.6 * k - 28.2 * cl - 62.4 * s);
}

export interface BacaNormInfo {
  target: number;
  min: number;
  max: number;
  isAnionic: boolean;
}

export function getClimateModifiers(profile: AnimalProfile): {
  intakeFactor: number;
  maintFactor: number;
  bacaTarget: number;
  bacaMin: number;
  bacaMax: number;
} {
  const mode = profile.climateMode ?? "normal";
  if (mode === "heat_severe") {
    return { intakeFactor: 0.85, maintFactor: 1.16, bacaTarget: 360, bacaMin: 300, bacaMax: 440 };
  }
  if (mode === "heat_moderate") {
    return { intakeFactor: 0.92, maintFactor: 1.08, bacaTarget: 320, bacaMin: 260, bacaMax: 400 };
  }
  return { intakeFactor: 1.0, maintFactor: 1.0, bacaTarget: 250, bacaMin: 200, bacaMax: 350 };
}

export function getBacaNorm(profile: AnimalProfile): BacaNormInfo {
  if (profile.species === "dairy_cattle" && profile.lactationStage === "dry") {
    return { target: -50, min: -100, max: 0, isAnionic: true };
  }
  if (profile.species === "dairy_cattle" || profile.species === "goat") {
    const clim = getClimateModifiers(profile);
    return { target: clim.bacaTarget, min: clim.bacaMin, max: clim.bacaMax, isAnionic: false };
  }
  return { target: 150, min: 100, max: 250, isAnionic: false };
}

export function evaluateBacaCoverage(
  dcadMeqKgDm: number,
  norm: BacaNormInfo
): { pct: number; status: "ok" | "warning" | "critical" } {
  if (norm.isAnionic) {
    if (dcadMeqKgDm >= norm.min && dcadMeqKgDm <= norm.max) {
      return { pct: 100, status: "ok" };
    }
    if (dcadMeqKgDm < norm.min) {
      const pct = round(100 + ((norm.min - dcadMeqKgDm) / 100) * 50, 1);
      return { pct, status: dcadMeqKgDm < norm.min - 100 ? "critical" : "warning" };
    }
    const pct = round(Math.max(0, 100 - (dcadMeqKgDm / 200) * 100), 1);
    return { pct, status: dcadMeqKgDm > 100 ? "critical" : "warning" };
  }
  const pct = norm.target > 0 ? round((dcadMeqKgDm / norm.target) * 100, 1) : 0;
  if (dcadMeqKgDm >= norm.min && dcadMeqKgDm <= norm.max) {
    return { pct, status: "ok" };
  }
  if (dcadMeqKgDm < norm.min - 100 || dcadMeqKgDm > norm.max + 150) {
    return { pct, status: "critical" };
  }
  return { pct, status: "warning" };
}

export function calculateRequirementsLocal(
  p: AnimalProfile,
  standard: NutritionStandard = "INRA"
): NutritionalRequirements {
  const lw = Math.max(20, p.liveWeightKg);
  const mw = Math.pow(lw, 0.75);
  const clim = getClimateModifiers(p);
  const nec = Math.min(5, Math.max(0, p.bodyConditionScore ?? 2.5));
  const maxEePctDm = p.species === "beef_cattle" ? 6.0 : 5.5;
  const minForageNdfPctDm =
    p.species === "dairy_cattle" ? 19 : p.species === "goat" ? 16 : p.species === "sheep" ? 12 : 10;

  if (standard === "FEDNA") {
    if (p.species === "dairy_cattle") {
      const enlMaint = 0.08 * mw * p.activityFactor * clim.maintFactor;
      const milk = p.lactationStage === "dry" ? 0 : Math.max(0, p.milkYieldL);
      const enlPerL = 0.3512 + 0.0962 * (p.fatGL / 10); // ~0.72 Mcal/L à 38 g/L TB
      const enlProd = p.lactationStage === "dry" ? 2.7 : milk * enlPerL;
      const bcsDeltaUfl =
        p.lactationStage === "early" && nec > 2.25
          ? -Math.min(3.5, (nec - 2.0) * 1.8)
          : (p.lactationStage === "late" || p.lactationStage === "dry") && nec < 2.5
            ? (2.5 - nec) * 1.5
            : 0;
      const bcsDeltaEnl = bcsDeltaUfl * 1.7;
      const pbNeed = p.lactationStage === "dry" ? 1350 : 5.6 * mw + milk * (1.8 + 0.025 * p.proteinGL) * 32;
      const pdiaNeed = p.lactationStage === "dry" ? 420 : 1.5 * mw + milk * 18;
      const stageFactor = p.lactationStage === "early" ? 0.85 : p.lactationStage === "late" ? 1.02 : 1.0;
      const parityFactor = p.parityMultiparous ? 1.0 : 0.92;
      const fcm4 = milk * (0.4 + 0.015 * p.fatGL); // Lait corrigé à 4 % MG (NRC 2001 / FEDNA)
      const imsMax =
        (p.lactationStage === "dry"
          ? 0.02 * lw * (p.parityMultiparous ? 1.0 : 0.95) // 2,0 % du PV (tarissement)
          : (0.372 * fcm4 + 0.0968 * mw) * stageFactor * parityFactor) * clim.intakeFactor;

      return {
        standard: "FEDNA",
        energyUnit: "ENl (Mcal)",
        energyNeed: round(Math.max(4, enlMaint + enlProd + bcsDeltaEnl), 2),
        proteinPrimaryLabel: "PB",
        proteinPrimaryNeedG: round(pbNeed, 0),
        proteinSecondaryLabel: "PDIA",
        proteinSecondaryNeedG: round(pdiaNeed, 0),
        caNeedG: round(0.06 * lw + (p.lactationStage === "dry" ? 20 : milk * 3.5), 1),
        pNeedG: round(0.045 * lw + (p.lactationStage === "dry" ? 10 : milk * 1.8), 1),
        intakeUnit: "kg MS",
        maxIntake: round(imsMax, 1),
        minForagePctDm: 45,
        minCbPctDm: 15,
        minNdfPctDm: 28,
        minAdfPctDm: 18,
        maxStarchPctDm: 26,
        maxPdiGapGPerUf: 999,
        caPMin: 1.3,
        caPMax: 2.2,
        maxEePctDm,
        minForageNdfPctDm,
        bcsEnergyDelta: round(bcsDeltaEnl, 2),
        climateIntakeFactor: clim.intakeFactor,
        climateMaintFactor: clim.maintFactor,
      };
    }

    if (p.species === "beef_cattle") {
      const catKey =
        p.animalCategory && ANIMAL_CATEGORY_DEFAULTS[p.animalCategory]?.species === "beef_cattle"
          ? p.animalCategory
          : "young_bull";
      const cat = ANIMAL_CATEGORY_DEFAULTS[catKey];
      const dmiPct =
        catKey === "young_bull"
          ? (YOUNG_BULL_INRA_2018[p.youngBullType ?? "dairy_cross"] ?? YOUNG_BULL_INRA_2018.dairy_cross).fednaDmiPctLw
          : cat.fednaDmiPctLw;
      const adgKg = Math.max(0, p.targetAdgG) / 1000;
      return {
        standard: "FEDNA",
        energyUnit: "EM (Mcal)",
        energyNeed: round(0.125 * mw * p.activityFactor * clim.maintFactor + 5.8 * adgKg, 2),
        proteinPrimaryLabel: "PB",
        proteinPrimaryNeedG: round(4.8 * mw + 460 * adgKg, 0),
        proteinSecondaryLabel: "PDIA",
        proteinSecondaryNeedG: round(1.8 * mw + 160 * adgKg, 0),
        caNeedG: round(0.06 * lw + 18 * adgKg, 1),
        pNeedG: round(0.045 * lw + 10 * adgKg, 1),
        intakeUnit: "kg MS",
        maxIntake: round(dmiPct * lw * clim.intakeFactor, 1), // % PV selon catégorie + type génétique (NRC/FEDNA)
        minForagePctDm: 20,
        minCbPctDm: 10,
        minNdfPctDm: 22,
        minAdfPctDm: 14,
        maxStarchPctDm: 38,
        maxPdiGapGPerUf: 999,
        caPMin: 1.3,
        caPMax: 2.2,
        maxEePctDm,
        minForageNdfPctDm,
        climateIntakeFactor: clim.intakeFactor,
        climateMaintFactor: clim.maintFactor,
      };
    }

    const milk = Math.max(0, p.milkYieldL);
    const adgKgSmall = p.species === "sheep" ? Math.max(0, p.targetAdgG) / 1000 : 0;
    const sheepCat = p.species === "sheep"
      ? (p.animalCategory && ANIMAL_CATEGORY_DEFAULTS[p.animalCategory]?.species === "sheep"
          ? ANIMAL_CATEGORY_DEFAULTS[p.animalCategory]
          : ANIMAL_CATEGORY_DEFAULTS.lamb)
      : null;
    const dmiFactor = p.species === "goat" ? 0.03 : sheepCat!.fednaDmiPctLw;
    return {
      standard: "FEDNA",
      energyUnit: "ENl (Mcal)",
      energyNeed: round(0.06 * mw * p.activityFactor * clim.maintFactor + milk * 0.72 + adgKgSmall * 2.5, 2),
      proteinPrimaryLabel: "PB",
      proteinPrimaryNeedG: round(4.5 * mw + milk * 85 + adgKgSmall * 380, 0),
      proteinSecondaryLabel: "PDIA",
      proteinSecondaryNeedG: round(1.5 * mw + milk * 28 + adgKgSmall * 120, 0),
      caNeedG: round(0.08 * lw + milk * 3.8 + adgKgSmall * 8, 1),
      pNeedG: round(0.055 * lw + milk * 2.1 + adgKgSmall * 4.5, 1),
      intakeUnit: "kg MS",
      maxIntake: round((dmiFactor * lw + 0.35 * milk) * clim.intakeFactor, 1),
      minForagePctDm: p.species === "sheep" ? 30 : 40,
      minCbPctDm: p.species === "sheep" ? 12 : 14,
      minNdfPctDm: p.species === "sheep" ? 25 : 28,
      minAdfPctDm: p.species === "sheep" ? 16 : 18,
      maxStarchPctDm: p.species === "sheep" ? 30 : 25,
      maxPdiGapGPerUf: 999,
      caPMin: 1.3,
      caPMax: 2.2,
      maxEePctDm,
      minForageNdfPctDm,
      climateIntakeFactor: clim.intakeFactor,
      climateMaintFactor: clim.maintFactor,
    };
  }

  // ===== MODE INRA 2018 (Alimentation des ruminants, Éditions Quae, 2018) =====
  if (p.species === "dairy_cattle") {
    // Correspondance Iact INRA 2018 (p. 280) : 0,95 entravée | 1,0 stab. libre | 1,1 pâturage plaine
    const inraIact = p.activityFactor <= 1.0 ? 0.95 : p.activityFactor <= 1.1 ? 1.0 : 1.1;
    const uflMaint = 0.0536 * mw * inraIact * clim.maintFactor; // éq. 17.9 + climat
    const pdiMaint = 3.25 * mw;
    const caMaint = 0.06 * lw;
    const pMaint = 0.045 * lw;

    let uflProd = 0;
    let pdiProd = 0;
    let caProd = 0;
    let pProd = 0;
    let ciUel = 12.5;

    const bcsDeltaUfl =
      p.lactationStage === "early" && nec > 2.25
        ? -Math.min(3.5, (nec - 2.0) * 1.8)
        : (p.lactationStage === "late" || p.lactationStage === "dry") && nec < 2.5
          ? (2.5 - nec) * 1.5
          : 0;

    if (p.lactationStage === "dry") {
      uflProd = 1.6;
      pdiProd = 180;
      caProd = 20;
      pProd = 10;
      // éq. 17.36 (Ind_CIGest fin gestation ~0,88 + effet NEC)
      ciUel = Math.max(5, (14.25 + 0.015 * (lw - 600) + (2.5 - nec)) * 0.88 * (p.parityMultiparous ? 1.0 : 0.95));
    } else {
      const milk = Math.max(0, p.milkYieldL);
      // éq. 17.11 : 0,42 UFL/kg à TB 40, TP 31
      uflProd = milk * (0.42 + 0.0053 * (p.fatGL - 40) + 0.0032 * (p.proteinGL - 31));
      pdiProd = milk * (1.56 * p.proteinGL);
      caProd = milk * 3.5;
      pProd = milk * 1.8;
      // éq. 17.36 : [14,25 + 0,015×(PV−600) + 0,11×PLPot + (2,5−NEC)] × Ind_CILact
      const stageFactor = p.lactationStage === "early" ? 0.85 : 1.0;
      const parityFactor = p.parityMultiparous ? 1.0 : 0.9;
      ciUel = Math.max(5, (14.25 + 0.015 * (lw - 600) + 0.11 * milk + (2.5 - nec)) * stageFactor * parityFactor);
    }

    return {
      standard: "INRA",
      energyUnit: "UFL",
      energyNeed: round(Math.max(4, uflMaint + uflProd + bcsDeltaUfl), 2),
      proteinPrimaryLabel: "PDIN",
      proteinPrimaryNeedG: round(pdiMaint + pdiProd, 1),
      proteinSecondaryLabel: "PDIE",
      proteinSecondaryNeedG: round(pdiMaint + pdiProd, 1),
      caNeedG: round(caMaint + caProd, 1),
      pNeedG: round(pMaint + pProd, 1),
      intakeUnit: "UEL",
      maxIntake: round(ciUel * clim.intakeFactor, 2),
      minForagePctDm: 45,
      minCbPctDm: 15,
      minNdfPctDm: 30,
      minAdfPctDm: 18,
      maxStarchPctDm: 25,
      maxPdiGapGPerUf: 15,
      caPMin: 1.3,
      caPMax: 2.2,
      maxEePctDm,
      minForageNdfPctDm,
      bcsEnergyDelta: round(bcsDeltaUfl, 2),
      climateIntakeFactor: clim.intakeFactor,
      climateMaintFactor: clim.maintFactor,
    };
  }

  if (p.species === "beef_cattle") {
    const catKey =
      p.animalCategory && ANIMAL_CATEGORY_DEFAULTS[p.animalCategory]?.species === "beef_cattle"
        ? p.animalCategory
        : "young_bull";
    const adgKg = Math.max(0, p.targetAdgG) / 1000;
    const ufvMaint = (1.4 + 0.6 * (lw / 100)) * p.activityFactor * 0.93 * clim.maintFactor;
    const ufvGain = (2.1 * adgKg + 1.1 * adgKg * adgKg) * Math.pow(lw / 400, 0.75);
    let ciUeb: number;
    if (catKey === "young_bull") {
      // INRA 2018 éq. 19.18 & Tab. 19.3
      const yb = YOUNG_BULL_INRA_2018[p.youngBullType ?? "dairy_cross"] ?? YOUNG_BULL_INRA_2018.dairy_cross;
      ciUeb = yb.itype * Math.pow(lw, yb.c);
    } else if (catKey === "steer") {
      // INRA 2018 Tab. 19.3 : bœufs en finition tardifs
      ciUeb = 0.2205 * Math.pow(lw, 0.6);
    } else if (catKey === "cull_cow") {
      // INRA 2018 éq. 19.19 : CI = 3,2 + 0,015×PV − 0,002×PV×(NEC − 2,5)
      ciUeb = Math.max(4, 3.2 + 0.015 * lw - 0.002 * lw * (nec - 2.5));
    } else {
      // Taureau adulte 2 ans : réf. Tab. 9.12 (non séparé dans Tab. 19.3)
      ciUeb = 0.082 * mw;
    }
    return {
      standard: "INRA",
      energyUnit: "UFV",
      energyNeed: round(ufvMaint + ufvGain, 2),
      proteinPrimaryLabel: "PDIN",
      proteinPrimaryNeedG: round(3.25 * mw + 320 * adgKg, 1),
      proteinSecondaryLabel: "PDIE",
      proteinSecondaryNeedG: round(3.25 * mw + 320 * adgKg, 1),
      caNeedG: round(0.06 * lw + 18 * adgKg, 1),
      pNeedG: round(0.045 * lw + 10 * adgKg, 1),
      intakeUnit: "UEB",
      maxIntake: round(ciUeb * clim.intakeFactor, 2),
      minForagePctDm: 25,
      minCbPctDm: 12,
      minNdfPctDm: 24,
      minAdfPctDm: 14,
      maxStarchPctDm: 35,
      maxPdiGapGPerUf: 15,
      caPMin: 1.3,
      caPMax: 2.2,
      maxEePctDm,
      minForageNdfPctDm,
      climateIntakeFactor: clim.intakeFactor,
      climateMaintFactor: clim.maintFactor,
    };
  }

  // Caprin laitier — formules exactes INRA 2007/2010 (p. 322–327, Tab. 11.3 & 11.9) : en UEL !
  if (p.species === "goat") {
    const milk = Math.max(0, p.milkYieldL);
    const uflMaint = Math.max(0.2, 0.79 + 0.01 * (lw - 60)) * p.activityFactor * clim.maintFactor;
    const uflMilk = milk * (0.4 + 0.0055 * (p.fatGL - 35) + 0.0033 * (p.proteinGL - 31));
    const pdiMaint = Math.max(15, 50 + 0.62 * (lw - 60));
    const pdiMilk = 45 * milk;
    const ciUel = Math.max(0.5, 1.3 + 0.016 * (lw - 60) + 0.24 * milk) * clim.intakeFactor;
    return {
      standard: "INRA",
      energyUnit: "UFL",
      energyNeed: round(uflMaint + uflMilk, 2),
      proteinPrimaryLabel: "PDIN",
      proteinPrimaryNeedG: round(pdiMaint + pdiMilk, 1),
      proteinSecondaryLabel: "PDIE",
      proteinSecondaryNeedG: round(pdiMaint + pdiMilk, 1),
      caNeedG: round(0.08 * lw + milk * 3.8, 1),
      pNeedG: round(0.055 * lw + milk * 2.1, 1),
      intakeUnit: "UEL",
      maxIntake: round(ciUel, 2),
      minForagePctDm: 40,
      minCbPctDm: 14,
      minNdfPctDm: 28,
      minAdfPctDm: 17,
      maxStarchPctDm: 25,
      maxPdiGapGPerUf: 15,
      caPMin: 1.3,
      caPMax: 2.2,
      maxEePctDm,
      minForageNdfPctDm,
      climateIntakeFactor: clim.intakeFactor,
      climateMaintFactor: clim.maintFactor,
    };
  }

  // Ovin — formules exactes INRA 2018 (Chap. 20, p. 383–400, Tab. 20.3)
  const milk = Math.max(0, p.milkYieldL);
  const adgG = Math.max(0, p.targetAdgG);
  const adgKgSmall = adgG / 1000;
  const sheepCatKey =
    p.animalCategory && ANIMAL_CATEGORY_DEFAULTS[p.animalCategory]?.species === "sheep"
      ? p.animalCategory
      : "lamb";
  const sheepCat = ANIMAL_CATEGORY_DEFAULTS[sheepCatKey];
  if (sheepCatKey === "lamb") {
    // Agneaux en croissance/engraissement — modèle INRA 2018 en UFV (Tab. 20.3)
    return {
      standard: "INRA",
      energyUnit: "UFV",
      energyNeed: round(0.018 * lw * clim.maintFactor + 0.2 * (adgG / 100), 2),
      proteinPrimaryLabel: "PDIN",
      proteinPrimaryNeedG: round(1.56 * lw + 26.7 * (adgG / 100), 1),
      proteinSecondaryLabel: "PDIE",
      proteinSecondaryNeedG: round(1.56 * lw + 26.7 * (adgG / 100), 1),
      caNeedG: round(0.08 * lw + 8 * adgKgSmall, 1),
      pNeedG: round(0.055 * lw + 4.5 * adgKgSmall, 1),
      intakeUnit: "UEM",
      maxIntake: round(sheepCat.inraUeFactor * mw * clim.intakeFactor, 2),
      minForagePctDm: 20,
      minCbPctDm: 10,
      minNdfPctDm: 22,
      minAdfPctDm: 14,
      maxStarchPctDm: 38,
      maxPdiGapGPerUf: 15,
      caPMin: 1.3,
      caPMax: 2.2,
      maxEePctDm,
      minForageNdfPctDm,
      climateIntakeFactor: clim.intakeFactor,
      climateMaintFactor: clim.maintFactor,
    };
  }
  // Brebis de réforme / Bélier — INRA 2018 p. 383 : BesUF_ent = 0,0345 × PV^0,75 (bélier ×1,10)
  const ramMaintMult = sheepCatKey === "ram" ? 1.1 : 1.0;
  return {
    standard: "INRA",
    energyUnit: "UFL",
    energyNeed: round(
      0.0345 * mw * p.activityFactor * ramMaintMult * clim.maintFactor +
        milk * (0.44 * (0.4 + 0.015 * p.fatGL)) +
        adgKgSmall * 2.2,
      2
    ),
    proteinPrimaryLabel: "PDIN",
    proteinPrimaryNeedG: round(2.5 * mw * ramMaintMult + milk * (1.56 * p.proteinGL) + adgKgSmall * 310, 1),
    proteinSecondaryLabel: "PDIE",
    proteinSecondaryNeedG: round(2.5 * mw * ramMaintMult + milk * (1.56 * p.proteinGL) + adgKgSmall * 310, 1),
    caNeedG: round(0.08 * lw + milk * 3.8 + adgKgSmall * 8, 1),
    pNeedG: round(0.055 * lw + milk * 2.1 + adgKgSmall * 4.5, 1),
    intakeUnit: "UEM",
    maxIntake: round((sheepCat.inraUeFactor * mw + 0.35 * milk) * clim.intakeFactor, 2),
    minForagePctDm: 30,
    minCbPctDm: 12,
    minNdfPctDm: 25,
    minAdfPctDm: 16,
    maxStarchPctDm: 30,
    maxPdiGapGPerUf: 15,
    caPMin: 1.3,
    caPMax: 2.2,
    maxEePctDm,
    minForageNdfPctDm,
    climateIntakeFactor: clim.intakeFactor,
    climateMaintFactor: clim.maintFactor,
  };
}

function effUe(ing: IngredientItem, ueUnit: "UEL" | "UEB" | "UEM" | "kg MS", subRate: number): number {
  if (ueUnit === "kg MS") return 1.0;
  if (ing.category === "forage") {
    return ueUnit === "UEL" ? ing.uel : ueUnit === "UEB" ? ing.ueb : ing.uem;
  }
  if (ing.category === "concentrate" || ing.category === "byproduct") return subRate;
  return 0;
}

// Valeurs indicatives INRA/FEDNA par kg MS : EE (%), Sucres (%), Na, K, Cl, S (g/kg MS)
const EXTENDED_NUTRIENTS_MAP: Record<
  string,
  { eePct: number; sugarsPct: number; naG: number; kG: number; clG: number; sG: number }
> = {
  ENS_MAIS: { eePct: 3.1, sugarsPct: 1.5, naG: 0.2, kG: 11.5, clG: 2.5, sG: 1.3 },
  ENS_SORGHO: { eePct: 2.8, sugarsPct: 4.0, naG: 0.3, kG: 14.0, clG: 3.5, sG: 1.5 },
  FOIN_VA: { eePct: 2.2, sugarsPct: 6.0, naG: 1.2, kG: 20.0, clG: 6.5, sG: 1.9 },
  FOIN_GRAM: { eePct: 2.1, sugarsPct: 7.5, naG: 0.8, kG: 21.0, clG: 7.0, sG: 1.7 },
  LUZ_DESH: { eePct: 2.5, sugarsPct: 4.5, naG: 1.0, kG: 25.0, clG: 5.5, sG: 2.6 },
  PAILLE: { eePct: 1.5, sugarsPct: 1.5, naG: 0.6, kG: 13.0, clG: 4.0, sG: 1.0 },
  MAIS_GR: { eePct: 4.0, sugarsPct: 1.8, naG: 0.2, kG: 3.8, clG: 0.6, sG: 1.2 },
  ORGE: { eePct: 2.2, sugarsPct: 2.2, naG: 0.3, kG: 5.5, clG: 1.4, sG: 1.5 },
  SON_BLE: { eePct: 4.2, sugarsPct: 6.0, naG: 0.5, kG: 13.0, clG: 1.0, sG: 2.2 },
  DRECHES: { eePct: 8.5, sugarsPct: 1.0, naG: 0.4, kG: 1.5, clG: 1.5, sG: 3.5 },
  TT_SOJA: { eePct: 1.8, sugarsPct: 8.5, naG: 0.3, kG: 23.0, clG: 0.8, sG: 4.4 },
  TT_COLZA: { eePct: 3.2, sugarsPct: 7.0, naG: 0.4, kG: 14.5, clG: 0.8, sG: 7.5 },
  UREE_ENC: { eePct: 0, sugarsPct: 0, naG: 0, kG: 0, clG: 0, sG: 0 },
  CMV_18_6: { eePct: 0, sugarsPct: 0, naG: 65.0, kG: 0, clG: 95.0, sG: 8.0 },
  CARB_CA: { eePct: 0, sugarsPct: 0, naG: 0, kG: 0, clG: 0, sG: 0 },
};

export function getExtendedNutrients(ing: IngredientItem) {
  const def = EXTENDED_NUTRIENTS_MAP[ing.code] ?? {
    eePct: ing.category === "forage" ? 2.0 : ing.category === "mineral_cmv" || ing.category === "urea_additive" ? 0 : 2.5,
    sugarsPct: 2.0,
    naG: 0.5,
    kG: 8.0,
    clG: 2.0,
    sG: 1.5,
  };
  const fallbackBpr =
    ing.category === "mineral_cmv"
      ? 0
      : Math.round(ing.fednaPbG - ing.fednaPdiaG * 1.25 - Math.max(0, ing.pdieG - ing.fednaPdiaG) * 1.56);
  return {
    eePct: ing.eePct ?? def.eePct,
    sugarsPct: ing.sugarsPct ?? def.sugarsPct,
    naG: ing.naG ?? def.naG,
    kG: ing.kG ?? def.kG,
    clG: ing.clG ?? def.clG,
    sG: ing.sG ?? def.sG,
    bprG: ing.bprG ?? fallbackBpr,
    lysDiPctPdie:
      ing.lysDiPctPdie ??
      (ing.category === "mineral_cmv" || ing.category === "urea_additive"
        ? 0
        : ing.category === "forage"
          ? 6.9
          : 6.5),
    metDiPctPdie:
      ing.metDiPctPdie ??
      (ing.category === "mineral_cmv" || ing.category === "urea_additive" ? 0 : 1.9),
  };
}

export function evaluateRationLocal(
  profile: AnimalProfile,
  reqs: NutritionalRequirements,
  ingredients: IngredientItem[],
  quantitiesAsFed: Record<string, number>,
  substitutionRate = 0.45
): RationEvaluation {
  let totalAsFed = 0;
  let totalDm = 0;
  const dmByCode: Record<string, number> = {};

  for (const ing of ingredients) {
    const qty = Math.max(0, Number(quantitiesAsFed[ing.code] || 0));
    const dm = qty * (ing.dmPct / 100);
    dmByCode[ing.code] = dm;
    totalAsFed += qty;
    totalDm += dm;
  }

  const lines: RationLineResult[] = [];
  let energy = 0;
  let p1 = 0;
  let p2 = 0;
  let intake = 0;
  let forageDm = 0;
  let concDm = 0;
  let forageNdfSum = 0;
  let cbSum = 0;
  let ndfSum = 0;
  let adfSum = 0;
  let starchSum = 0;
  let ca = 0;
  let p = 0;
  let eeSum = 0;
  let sugarsSum = 0;
  let naSum = 0;
  let kSum = 0;
  let clSum = 0;
  let sSum = 0;
  let bprSum = 0;
  let lysDiSupplyG = 0;
  let metDiSupplyG = 0;
  let cost = 0;

  for (const ing of ingredients) {
    const qty = Math.max(0, Number(quantitiesAsFed[ing.code] || 0));
    if (qty <= 0) continue;
    const dm = dmByCode[ing.code];
    const lineCost = qty * ing.priceDzdKg;
    cost += lineCost;

    if (reqs.standard === "FEDNA") {
      energy += dm * (reqs.energyUnit === "ENl (Mcal)" ? ing.fednaEnlMcal : ing.fednaEmMcal);
      p1 += dm * ing.fednaPbG;
      p2 += dm * ing.fednaPdiaG;
    } else {
      energy += dm * (reqs.energyUnit === "UFL" ? ing.ufl : ing.ufv);
      p1 += dm * ing.pdinG;
      p2 += dm * ing.pdieG;
    }
    intake += dm * effUe(ing, reqs.intakeUnit, substitutionRate);
    if (ing.category === "forage") {
      forageDm += dm;
      forageNdfSum += dm * ing.ndfPct;
    } else if (ing.category === "concentrate" || ing.category === "byproduct") {
      concDm += dm;
    }
    cbSum += dm * ing.crudeFiberPct;
    ndfSum += dm * ing.ndfPct;
    adfSum += dm * ing.adfPct;
    starchSum += dm * ing.starchPct;
    ca += dm * ing.caG;
    p += dm * ing.pG;
    const ext = getExtendedNutrients(ing);
    eeSum += dm * ext.eePct;
    sugarsSum += dm * ext.sugarsPct;
    naSum += dm * ext.naG;
    kSum += dm * ext.kG;
    clSum += dm * ext.clG;
    sSum += dm * ext.sG;
    bprSum += dm * ext.bprG;
    if (ing.code === "AD3010") {
      metDiSupplyG += dm * 850;
    } else if (ing.code === "AD4010") {
      lysDiSupplyG += dm * 800;
    } else {
      const pdiFeed = dm * ing.pdieG;
      lysDiSupplyG += (pdiFeed * ext.lysDiPctPdie) / 100;
      metDiSupplyG += (pdiFeed * ext.metDiPctPdie) / 100;
    }

    lines.push({
      code: ing.code,
      name: ing.name,
      qtyAsFedKg: round(qty, 2),
      qtyDmKg: round(dm, 2),
      pctDm: totalDm > 0 ? round((dm / totalDm) * 100, 1) : 0,
      costPerHeadDay: round(lineCost, 2),
      batchAsFedKg: round(qty * profile.headCount, 1),
    });
  }

  const foragePct = totalDm > 0 ? (forageDm / totalDm) * 100 : 0;
  const forageNdfPct = totalDm > 0 ? forageNdfSum / totalDm : 0;
  const cbPct = totalDm > 0 ? cbSum / totalDm : 0;
  const ndfPct = totalDm > 0 ? ndfSum / totalDm : 0;
  const adfPct = totalDm > 0 ? adfSum / totalDm : 0;
  const starchPct = totalDm > 0 ? starchSum / totalDm : 0;
  const caPRatio = p > 0 ? ca / p : null;
  const eePctDm = totalDm > 0 ? eeSum / totalDm : 0;
  const sugarsPctDm = totalDm > 0 ? sugarsSum / totalDm : 0;
  const bprGPerKgDm = totalDm > 0 ? bprSum / totalDm : 0;

  // Passe 2 : Interactions digestives INRA 2018 (Eq. 3.4, 3.5, 3.9, 3.10 + compensation CH4 Eq. 3.12)
  const energyRaw = energy;
  let deltaDmoTotalPct = 0;
  if (reqs.standard === "INRA" && profile.useInraInteractions !== false && totalDm > 0) {
    const niPctLw = (totalDm / Math.max(20, profile.liveWeightKg)) * 100;
    const pco = concDm / totalDm;
    const deltaNi = -2.74 * (niPctLw - 2.0);
    const smallRumFactor = profile.species === "sheep" || profile.species === "goat" ? 0.5 : 1.0;
    const deltaCo = pco > 0.01 ? (-6.5 / (1 + Math.pow(0.35 / pco, 3))) * smallRumFactor : 0;
    const deltaBpr =
      bprGPerKgDm < 0
        ? Math.max(-3.0, 0.06 * bprGPerKgDm)
        : Math.min(2.0, 0.042 * bprGPerKgDm);
    deltaDmoTotalPct = deltaNi + deltaCo + deltaBpr;
    const kInteraction = Math.max(0.92, Math.min(1.03, 1.0 + (deltaDmoTotalPct / 72.0) * 0.5));
    energy = energyRaw * kInteraction;
  }

  const pdiGap = reqs.standard === "INRA" && energy > 0 ? (p1 - p2) / energy : null;
  const totalPdieG = ingredients.reduce(
    (acc, ing) => acc + (dmByCode[ing.code] || 0) * ing.pdieG,
    0
  );
  const lysDiPctPdie = totalPdieG > 0 ? (lysDiSupplyG / totalPdieG) * 100 : 0;
  const metDiPctPdie = totalPdieG > 0 ? (metDiSupplyG / totalPdieG) * 100 : 0;
  // BACA / DCAD (mEq/kg MS) = (Na/0.023 + K/0.039) - (Cl/0.0355 + S/0.016)
  const dcadMeqKgDm =
    totalDm > 0
      ? ((naSum / totalDm) / 0.023 + (kSum / totalDm) / 0.039) -
        ((clSum / totalDm) / 0.0355 + (sSum / totalDm) / 0.016)
      : 0;

  const milkPrice = profile.milkPriceDzdL ?? 90;
  const milkRevenueHeadDay = profile.milkYieldL > 0 ? profile.milkYieldL * milkPrice : null;
  const iofcPerHeadDay = milkRevenueHeadDay !== null ? milkRevenueHeadDay - cost : null;
  const iofcPerBatchMonth = iofcPerHeadDay !== null ? iofcPerHeadDay * profile.headCount * 30 : null;

  const bacaNorm = getBacaNorm(profile);
  const bacaEval = evaluateBacaCoverage(dcadMeqKgDm, bacaNorm);

  const coveragePct: Record<string, number> = {
    [reqs.energyUnit]: reqs.energyNeed > 0 ? round((energy / reqs.energyNeed) * 100, 1) : 0,
    [reqs.proteinPrimaryLabel]: reqs.proteinPrimaryNeedG > 0 ? round((p1 / reqs.proteinPrimaryNeedG) * 100, 1) : 0,
    [reqs.proteinSecondaryLabel]: reqs.proteinSecondaryNeedG > 0 ? round((p2 / reqs.proteinSecondaryNeedG) * 100, 1) : 0,
    Ca: reqs.caNeedG > 0 ? round((ca / reqs.caNeedG) * 100, 1) : 0,
    P: reqs.pNeedG > 0 ? round((p / reqs.pNeedG) * 100, 1) : 0,
    [reqs.intakeUnit]: reqs.maxIntake > 0 ? round((intake / reqs.maxIntake) * 100, 1) : 0,
    BACA: bacaEval.pct,
  };

  const alerts: AlertItem[] = [];
  const intakePct = reqs.maxIntake > 0 ? (intake / reqs.maxIntake) * 100 : 0;
  if (intakePct > 100.1) {
    alerts.push({
      level: "critical",
      code: "CI_EXCEEDED",
      message: `Capacité d'ingestion dépassée (${intake.toFixed(2)} > ${reqs.maxIntake.toFixed(2)} ${reqs.intakeUnit}).`,
    });
  }
  if (totalDm > 0 && starchPct > reqs.maxStarchPctDm) {
    alerts.push({
      level: "critical",
      code: "ACIDOSIS_STARCH",
      message: `Risque d'acidose : amidon élevé (${starchPct.toFixed(1)}% MS > ${reqs.maxStarchPctDm}%).`,
    });
  }
  if (reqs.standard === "INRA" && totalDm > 0 && cbPct < reqs.minCbPctDm) {
    alerts.push({
      level: "critical",
      code: "LOW_CB_FIBER",
      message: `Déficit en cellulose brute (${cbPct.toFixed(1)}% MS < ${reqs.minCbPctDm}%).`,
    });
  }
  if (reqs.standard === "FEDNA" && totalDm > 0 && adfPct < reqs.minAdfPctDm) {
    alerts.push({
      level: "critical",
      code: "LOW_ADF",
      message: `ADF bas selon FEDNA (${adfPct.toFixed(1)}% MS < ${reqs.minAdfPctDm}%).`,
    });
  }
  if (totalDm > 0 && ndfPct < reqs.minNdfPctDm) {
    alerts.push({
      level: "warning",
      code: "LOW_NDF",
      message: `NDF bas (${ndfPct.toFixed(1)}% MS < ${reqs.minNdfPctDm}%).`,
    });
  }
  if (pdiGap !== null && Math.abs(pdiGap) > reqs.maxPdiGapGPerUf) {
    alerts.push({
      level: "warning",
      code: "PDI_IMBALANCE",
      message: `Déséquilibre PDIN/PDIE (${pdiGap > 0 ? "+" : ""}${pdiGap.toFixed(1)} g/${reqs.energyUnit}) : ${pdiGap > 0 ? "excès PDIN (perte azotée)" : "excès PDIE"}.`,
    });
  }
  const caPRatioDisp = caPRatio !== null ? round(caPRatio, 2) : null;
  if (caPRatioDisp !== null && (caPRatioDisp < reqs.caPMin || caPRatioDisp > reqs.caPMax)) {
    alerts.push({
      level: "warning",
      code: "CA_P_RATIO",
      message: `Rapport Ca/P hors cible (${caPRatioDisp.toFixed(2)}, idéal ${reqs.caPMin}–${reqs.caPMax}).`,
    });
  }
  const minFNdf = reqs.minForageNdfPctDm ?? 19;
  if (totalDm > 0 && forageNdfPct < minFNdf) {
    alerts.push({
      level: "warning",
      code: "LOW_FORAGE_NDF",
      message: `NDF fourrager bas (${forageNdfPct.toFixed(1)}% MS < ${minFNdf}% : risque d'acidose subclinique SARA).`,
    });
  }
  const maxEe = reqs.maxEePctDm ?? 5.5;
  if (totalDm > 0 && eePctDm > maxEe) {
    alerts.push({
      level: eePctDm > maxEe + 1.0 ? "critical" : "warning",
      code: "HIGH_FAT_EE",
      message: `Matière grasse élevée (${eePctDm.toFixed(1)}% MS > ${maxEe}% : risque baisse du TB et perturbation ruminale).`,
    });
  }
  if (reqs.standard === "INRA" && totalDm > 0 && bprGPerKgDm < -20) {
    alerts.push({
      level: "warning",
      code: "BPR_DEFICIT",
      message: `Déficit azoté ruminal (BPR ${round(bprGPerKgDm, 0)} g/kg MS < -20) : dégradation des fibres freinée.`,
    });
  }
  if (
    profile.species === "dairy_cattle" &&
    profile.milkYieldL >= 28 &&
    totalDm > 0 &&
    totalPdieG > 0 &&
    (lysDiPctPdie < 6.4 || metDiPctPdie < 1.95)
  ) {
    alerts.push({
      level: "info",
      code: "AA_LIMITING",
      message: `Acides aminés limitants pour le TP : LysDI ${lysDiPctPdie.toFixed(1)}% (cible ≥ 6,8%) · MetDI ${metDiPctPdie.toFixed(1)}% (cible ≥ 2,1% PDIE).`,
    });
  }

  return {
    standard: reqs.standard,
    lines,
    totalAsFedKg: round(totalAsFed, 2),
    totalDmKg: round(totalDm, 2),
    energySupply: round(energy, 2),
    proteinPrimarySupplyG: round(p1, 1),
    proteinSecondarySupplyG: round(p2, 1),
    intakeEffective: round(intake, 2),
    foragePctDm: round(foragePct, 1),
    forageNdfPctDm: round(forageNdfPct, 1),
    cbPctDm: round(cbPct, 1),
    ndfPctDm: round(ndfPct, 1),
    adfPctDm: round(adfPct, 1),
    starchPctDm: round(starchPct, 1),
    caSupplyG: round(ca, 1),
    pSupplyG: round(p, 1),
    caPRatio: caPRatio !== null ? round(caPRatio, 2) : null,
    pdiGapGPerUf: pdiGap !== null ? round(pdiGap, 1) : null,
    eePctDm: round(eePctDm, 1),
    sugarsPctDm: round(sugarsPctDm, 1),
    dcadMeqKgDm: round(dcadMeqKgDm, 0),
    bprGPerKgDm: round(bprGPerKgDm, 0),
    deltaDmoTotalPct: round(deltaDmoTotalPct, 1),
    energyRawSupply: round(energyRaw, 2),
    lysDiPctPdie: round(lysDiPctPdie, 2),
    metDiPctPdie: round(metDiPctPdie, 2),
    lysDiSupplyG: round(lysDiSupplyG, 1),
    metDiSupplyG: round(metDiSupplyG, 1),
    milkRevenueHeadDay: milkRevenueHeadDay !== null ? round(milkRevenueHeadDay, 2) : null,
    iofcPerHeadDay: iofcPerHeadDay !== null ? round(iofcPerHeadDay, 2) : null,
    iofcPerBatchMonth: iofcPerBatchMonth !== null ? round(iofcPerBatchMonth, 0) : null,
    coveragePct,
    costPerHeadDay: round(cost, 2),
    costPerBatchDay: round(cost * profile.headCount, 2),
    costPerLiterMilk: profile.milkYieldL > 0 ? round(cost / profile.milkYieldL, 2) : null,
    alerts,
  };
}

export function optimizeRationHeuristicLocal(
  profile: AnimalProfile,
  reqs: NutritionalRequirements,
  ingredients: IngredientItem[],
  currentQty: Record<string, number>,
  constraints: Record<string, ConstraintSetting>
): Record<string, number> {
  const active = ingredients.filter((i) => constraints[i.code]?.enabled !== false);
  const qty: Record<string, number> = {};
  for (const ing of ingredients) {
    qty[ing.code] = active.some((a) => a.code === ing.code)
      ? Math.max(0, currentQty[ing.code] ?? 0)
      : 0;
  }

  const boundsOf = (ing: IngredientItem): { lo: number; hi: number } => {
    const c = constraints[ing.code];
    let lo = 0;
    let hi = ing.defaultMaxAsFedKg ?? (ing.category === "forage" ? 40 : ing.category === "mineral_cmv" ? 0.5 : 10);
    if (c && c.unit === "kg_as_fed") {
      if (c.minValue !== "") lo = Math.max(lo, Number(c.minValue));
      if (c.maxValue !== "") hi = Math.min(hi, Number(c.maxValue));
    } else if (c && c.unit === "kg_dm") {
      if (c.minValue !== "") lo = Math.max(lo, Number(c.minValue) / (ing.dmPct / 100));
      if (c.maxValue !== "") hi = Math.min(hi, Number(c.maxValue) / (ing.dmPct / 100));
    }
    if (hi < lo) hi = lo;
    return { lo, hi };
  };

  const clamp = (ing: IngredientItem, val: number): number => {
    const { lo, hi } = boundsOf(ing);
    return Math.min(hi, Math.max(lo, val));
  };

  const intakeCoeffAsFed = (ing: IngredientItem): number => {
    const dmFrac = ing.dmPct / 100;
    if (reqs.standard === "FEDNA") return dmFrac;
    if (ing.category === "forage") {
      const ue = reqs.intakeUnit === "UEL" ? ing.uel : reqs.intakeUnit === "UEB" ? ing.ueb : ing.uem;
      return dmFrac * ue;
    }
    if (ing.category === "concentrate" || ing.category === "byproduct") return dmFrac * 0.45;
    return 0;
  };

  const calcTotalIntake = (q: Record<string, number>): number => {
    let sum = 0;
    for (const ing of active) {
      sum += Math.max(0, q[ing.code] ?? 0) * intakeCoeffAsFed(ing);
    }
    return sum;
  };

  const reduceToIntakeCap = (q: Record<string, number>, allowBelowMin: boolean): void => {
    // Trie les ingrédients du plus encombrant au moins encombrant (par kg brut)
    const bulky = [...active]
      .filter((ing) => intakeCoeffAsFed(ing) > 0)
      .sort((a, b) => intakeCoeffAsFed(b) - intakeCoeffAsFed(a));
    for (let guard = 0; guard < 1200; guard++) {
      const total = calcTotalIntake(q);
      if (total <= reqs.maxIntake - 1e-4) break;
      const excess = total - reqs.maxIntake;
      let changed = false;
      for (const ing of bulky) {
        const minAllowed = allowBelowMin ? 0 : boundsOf(ing).lo;
        const avail = (q[ing.code] ?? 0) - minAllowed;
        if (avail <= 1e-4) continue;
        const coeff = intakeCoeffAsFed(ing);
        const drop = Math.min(avail, Math.max(0.01, excess / coeff));
        q[ing.code] = Math.max(minAllowed, (q[ing.code] ?? 0) - drop);
        changed = true;
        break;
      }
      if (!changed) break;
    }
  };

  const objective = (q: Record<string, number>): number => {
    const ev = evaluateRationLocal(profile, reqs, ingredients, q);
    let penalty = 0;
    // Plafond STRICT : la capacité d'ingestion ne doit JAMAIS dépasser 100 %
    if (ev.intakeEffective > reqs.maxIntake) {
      const excess = ev.intakeEffective - reqs.maxIntake;
      penalty += 10_000_000 + excess * 1_000_000 + Math.pow(excess, 2) * 1_000_000;
    }
    if (ev.energySupply < reqs.energyNeed) penalty += Math.pow(reqs.energyNeed - ev.energySupply, 2) * 8000;
    if (ev.proteinPrimarySupplyG < reqs.proteinPrimaryNeedG) {
      penalty += Math.pow((reqs.proteinPrimaryNeedG - ev.proteinPrimarySupplyG) / 100, 2) * 5000;
    }
    if (ev.proteinSecondarySupplyG < reqs.proteinSecondaryNeedG) {
      penalty += Math.pow((reqs.proteinSecondaryNeedG - ev.proteinSecondarySupplyG) / 100, 2) * 4000;
    }
    if (ev.caSupplyG < reqs.caNeedG) penalty += Math.pow((reqs.caNeedG - ev.caSupplyG) / 20, 2) * 5000;
    if (ev.pSupplyG < reqs.pNeedG) penalty += Math.pow((reqs.pNeedG - ev.pSupplyG) / 20, 2) * 5000;
    if (ev.starchPctDm > reqs.maxStarchPctDm) penalty += Math.pow(ev.starchPctDm - reqs.maxStarchPctDm, 2) * 2000;
    if (reqs.standard === "INRA" && ev.cbPctDm < reqs.minCbPctDm) penalty += Math.pow(reqs.minCbPctDm - ev.cbPctDm, 2) * 2000;
    if (reqs.standard === "FEDNA" && ev.adfPctDm < reqs.minAdfPctDm) penalty += Math.pow(reqs.minAdfPctDm - ev.adfPctDm, 2) * 2000;
    if (ev.foragePctDm < reqs.minForagePctDm) penalty += Math.pow(reqs.minForagePctDm - ev.foragePctDm, 2) * 1200;
    const minFNdf = reqs.minForageNdfPctDm ?? 19;
    if ((ev.forageNdfPctDm ?? 20) < minFNdf) {
      penalty += Math.pow(minFNdf - (ev.forageNdfPctDm ?? 20), 2) * 1400;
    }
    const maxEe = reqs.maxEePctDm ?? 5.5;
    if (ev.eePctDm > maxEe) {
      penalty += Math.pow(ev.eePctDm - maxEe, 2) * 2500;
    }
    if (ev.pdiGapGPerUf !== null && Math.abs(ev.pdiGapGPerUf) > reqs.maxPdiGapGPerUf) {
      penalty += Math.pow(Math.abs(ev.pdiGapGPerUf) - reqs.maxPdiGapGPerUf, 2) * 80;
    }
    if (ev.caPRatio !== null) {
      const caPMinSafe = reqs.caPMin + 0.015;
      if (ev.caPRatio < caPMinSafe) penalty += Math.pow((caPMinSafe - ev.caPRatio) * 10, 2) * 1200;
      if (ev.caPRatio > reqs.caPMax) penalty += Math.pow((ev.caPRatio - reqs.caPMax) * 10, 2) * 1200;
    }
    return ev.costPerHeadDay + penalty;
  };

  const runSearch = (seed: Record<string, number>): { q: Record<string, number>; score: number } => {
    const q: Record<string, number> = { ...seed };
    for (const ing of active) q[ing.code] = clamp(ing, q[ing.code] ?? 0);
    // Ramène immédiatement sous 100 % d'encombrement avant de chercher l'optimum
    reduceToIntakeCap(q, false);

    let bestScore = objective(q);
    const steps = [2.0, 1.0, 0.5, 0.25, 0.1, 0.05, 0.02];
    for (const baseStep of steps) {
      for (let iter = 0; iter < 3; iter++) {
        // 1) Descente de coordonnées (1 ingrédient)
        for (const ing of active) {
          const s = ing.category === "mineral_cmv" || ing.category === "urea_additive" ? baseStep * 0.05 : baseStep;
          for (const dir of [-1, 1]) {
            const prev = q[ing.code];
            const next = clamp(ing, prev + dir * s);
            if (Math.abs(next - prev) < 1e-4) continue;
            q[ing.code] = next;
            const score = objective(q);
            if (score < bestScore) bestScore = score;
            else q[ing.code] = prev;
          }
        }
        // 2) Substitutions couplées (diminue un ingrédient, augmente un autre) pour rester <= 100 % UEL
        if (baseStep >= 0.1) {
          for (const a of active) {
            if (a.category === "mineral_cmv" || a.category === "urea_additive") continue;
            const prevA = q[a.code];
            const nextA = clamp(a, prevA - baseStep);
            if (Math.abs(nextA - prevA) < 1e-4) continue;
            for (const b of active) {
              if (a.code === b.code || b.category === "mineral_cmv" || b.category === "urea_additive") continue;
              const prevB = q[b.code];
              const nextB = clamp(b, prevB + baseStep);
              if (Math.abs(nextB - prevB) < 1e-4) continue;
              q[a.code] = nextA;
              q[b.code] = nextB;
              const score = objective(q);
              if (score < bestScore) {
                bestScore = score;
                break;
              }
              q[a.code] = prevA;
              q[b.code] = prevB;
            }
          }
        }
      }
    }
    return { q, score: bestScore };
  };

  // Multi-départ : ration actuelle + départ équilibré moins encombrant
  const seedCurrent: Record<string, number> = { ...qty };
  const seedLean: Record<string, number> = {};
  for (const ing of ingredients) seedLean[ing.code] = 0;
  for (const ing of active) {
    const { lo, hi } = boundsOf(ing);
    seedLean[ing.code] = ing.category === "forage" ? lo : Math.min(hi, Math.max(lo, (lo + hi) * 0.35));
  }

  const cand1 = runSearch(seedCurrent);
  const cand2 = runSearch(seedLean);
  const best = cand2.score < cand1.score ? cand2.q : cand1.q;

  for (const k of Object.keys(best)) best[k] = round(best[k], 2);

  // Verrou final après arrondi : garantit strictement <= 100,0 % d'UEL / UEB / UEM / kg MS
  const finalIntake = () => evaluateRationLocal(profile, reqs, ingredients, best).intakeEffective;
  if (finalIntake() > reqs.maxIntake) {
    const trim = (allowBelowMin: boolean) => {
      const bulky = [...active]
        .filter((ing) => intakeCoeffAsFed(ing) > 0)
        .sort((a, b) => intakeCoeffAsFed(b) - intakeCoeffAsFed(a));
      for (let guard = 0; guard < 2000 && finalIntake() > reqs.maxIntake; guard++) {
        let trimmed = false;
        for (const ing of bulky) {
          const minAllowed = allowBelowMin ? 0 : boundsOf(ing).lo;
          if ((best[ing.code] ?? 0) - minAllowed >= 0.01) {
            best[ing.code] = round(Math.max(minAllowed, best[ing.code] - 0.01), 2);
            trimmed = true;
            break;
          }
        }
        if (!trimmed) break;
      }
    };
    trim(false);
    if (finalIntake() > reqs.maxIntake) {
      trim(true);
    }
  }

  return best;
}

function round(v: number, digits: number): number {
  const f = Math.pow(10, digits);
  return Math.round(v * f) / f;
}
