import {
  AlertItem,
  AnimalProfile,
  ConstraintSetting,
  IngredientItem,
  NutritionStandard,
  NutritionalRequirements,
  RationEvaluation,
  RationLineResult,
} from "./types";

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
};

/**
 * Catalogue pré-rempli avec valeurs INRA (France) et valeurs indicatives FEDNA (Espagne).
 * Chaque ligne démarre avec verificationStatus="pending" afin que l'administrateur
 * vérifie/valide les nutriments (ou ajuste selon analyses labo / tables officielles)
 * avant publication.
 */
export const INITIAL_INGREDIENTS: IngredientItem[] = [
  {
    id: "ing-1", code: "ENS_MAIS", name: "Ensilage de maïs", category: "forage", isGlobal: true,
    dmPct: 33, ufl: 0.90, ufv: 0.84, pdinG: 52, pdieG: 69, uel: 1.00, ueb: 1.08, uem: 1.15,
    crudeFiberPct: 19.0, ndfPct: 41.0, adfPct: 23.0, starchPct: 30.0,
    fednaEnlMcal: 1.53, fednaEmMcal: 2.52, fednaPbG: 80, fednaPdiaG: 26,
    caG: 2.2, pG: 2.0, priceDzdKg: 18, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif — vérifier % MS réel du silo.",
  },
  {
    id: "ing-2", code: "ENS_SORGHO", name: "Ensilage de sorgho", category: "forage", isGlobal: true,
    dmPct: 29, ufl: 0.78, ufv: 0.70, pdinG: 50, pdieG: 62, uel: 1.08, ueb: 1.18, uem: 1.25,
    crudeFiberPct: 27.0, ndfPct: 54.0, adfPct: 31.0, starchPct: 14.0,
    fednaEnlMcal: 1.32, fednaEmMcal: 2.20, fednaPbG: 78, fednaPdiaG: 24,
    caG: 3.5, pG: 2.1, priceDzdKg: 15, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-3", code: "FOIN_VA", name: "Foin de vesce-avoine", category: "forage", isGlobal: true,
    dmPct: 86, ufl: 0.70, ufv: 0.62, pdinG: 72, pdieG: 76, uel: 1.08, ueb: 1.15, uem: 1.18,
    crudeFiberPct: 30.0, ndfPct: 54.0, adfPct: 33.0, starchPct: 3.0,
    fednaEnlMcal: 1.20, fednaEmMcal: 2.05, fednaPbG: 112, fednaPdiaG: 34,
    caG: 7.5, pG: 2.6, priceDzdKg: 48, verificationStatus: "pending",
    sourceNote: "Fourrage local — analyse labo recommandée.",
  },
  {
    id: "ing-4", code: "FOIN_GRAM", name: "Foin de graminées", category: "forage", isGlobal: true,
    dmPct: 86, ufl: 0.72, ufv: 0.63, pdinG: 55, pdieG: 72, uel: 1.05, ueb: 1.12, uem: 1.20,
    crudeFiberPct: 31.0, ndfPct: 58.0, adfPct: 34.0, starchPct: 1.0,
    fednaEnlMcal: 1.22, fednaEmMcal: 2.08, fednaPbG: 88, fednaPdiaG: 28,
    caG: 5.5, pG: 2.5, priceDzdKg: 42, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-5", code: "LUZ_DESH", name: "Luzerne déshydratée 17%", category: "forage", isGlobal: true,
    dmPct: 90, ufl: 0.76, ufv: 0.67, pdinG: 118, pdieG: 94, uel: 0.90, ueb: 0.95, uem: 0.95,
    crudeFiberPct: 26.5, ndfPct: 44.0, adfPct: 32.0, starchPct: 2.0,
    fednaEnlMcal: 1.30, fednaEmMcal: 2.15, fednaPbG: 175, fednaPdiaG: 65,
    caG: 19.0, pG: 2.8, priceDzdKg: 72, verificationStatus: "pending",
    sourceNote: "Standard luzerne 17% PB.",
  },
  {
    id: "ing-6", code: "PAILLE", name: "Paille de blé", category: "forage", isGlobal: true,
    dmPct: 88, ufl: 0.42, ufv: 0.31, pdinG: 22, pdieG: 44, uel: 1.65, ueb: 1.80, uem: 2.10,
    crudeFiberPct: 42.0, ndfPct: 78.0, adfPct: 49.0, starchPct: 1.0,
    fednaEnlMcal: 0.74, fednaEmMcal: 1.48, fednaPbG: 36, fednaPdiaG: 14,
    caG: 3.0, pG: 0.8, priceDzdKg: 22, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-7", code: "MAIS_GR", name: "Maïs grain broyé", category: "concentrate", isGlobal: true,
    dmPct: 86, ufl: 1.21, ufv: 1.22, pdinG: 82, pdieG: 114, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 2.5, ndfPct: 11.0, adfPct: 3.0, starchPct: 72.0,
    fednaEnlMcal: 2.06, fednaEmMcal: 3.25, fednaPbG: 88, fednaPdiaG: 48,
    caG: 0.4, pG: 3.0, priceDzdKg: 58, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-8", code: "ORGE", name: "Orge aplatie", category: "concentrate", isGlobal: true,
    dmPct: 87, ufl: 1.09, ufv: 1.08, pdinG: 78, pdieG: 102, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 5.5, ndfPct: 20.0, adfPct: 6.5, starchPct: 59.0,
    fednaEnlMcal: 1.88, fednaEmMcal: 3.02, fednaPbG: 112, fednaPdiaG: 34,
    caG: 0.8, pG: 3.8, priceDzdKg: 52, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-9", code: "SON_BLE", name: "Son de blé", category: "byproduct", isGlobal: true,
    dmPct: 87, ufl: 0.87, ufv: 0.80, pdinG: 108, pdieG: 89, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 11.0, ndfPct: 45.0, adfPct: 13.5, starchPct: 22.0,
    fednaEnlMcal: 1.48, fednaEmMcal: 2.48, fednaPbG: 162, fednaPdiaG: 44,
    caG: 1.5, pG: 11.5, priceDzdKg: 38, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-10", code: "DRECHES", name: "Drêches de brasserie", category: "byproduct", isGlobal: true,
    dmPct: 91, ufl: 0.94, ufv: 0.88, pdinG: 182, pdieG: 155, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 16.0, ndfPct: 48.0, adfPct: 21.0, starchPct: 5.0,
    fednaEnlMcal: 1.62, fednaEmMcal: 2.68, fednaPbG: 265, fednaPdiaG: 140,
    caG: 3.5, pG: 6.5, priceDzdKg: 62, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-11", code: "TT_SOJA", name: "Tourteau de soja 48", category: "concentrate", isGlobal: true,
    dmPct: 88, ufl: 1.18, ufv: 1.19, pdinG: 375, pdieG: 255, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 4.5, ndfPct: 11.0, adfPct: 6.5, starchPct: 2.0,
    fednaEnlMcal: 2.02, fednaEmMcal: 3.18, fednaPbG: 525, fednaPdiaG: 185,
    caG: 3.5, pG: 7.0, priceDzdKg: 115, verificationStatus: "pending",
    sourceNote: "Tourteau soja 47-48% PB base brute.",
  },
  {
    id: "ing-12", code: "TT_COLZA", name: "Tourteau de colza", category: "concentrate", isGlobal: true,
    dmPct: 89, ufl: 1.04, ufv: 1.02, pdinG: 255, pdieG: 165, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 13.0, ndfPct: 28.0, adfPct: 18.0, starchPct: 2.0,
    fednaEnlMcal: 1.76, fednaEmMcal: 2.84, fednaPbG: 380, fednaPdiaG: 120,
    caG: 8.0, pG: 11.5, priceDzdKg: 88, verificationStatus: "pending",
    sourceNote: "Tables INRA / FEDNA indicatif.",
  },
  {
    id: "ing-13", code: "UREE_ENC", name: "Urée encapsulée", category: "urea_additive", isGlobal: true,
    dmPct: 99, ufl: 0, ufv: 0, pdinG: 1450, pdieG: 0, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 0, ndfPct: 0, adfPct: 0, starchPct: 0,
    fednaEnlMcal: 0, fednaEmMcal: 0, fednaPbG: 2550, fednaPdiaG: 0,
    caG: 0, pG: 0, priceDzdKg: 220, defaultMaxAsFedKg: 0.12, verificationStatus: "pending",
    sourceNote: "Vérifier fiche technique fournisseur Adicales.",
  },
  {
    id: "ing-14", code: "CMV_18_6", name: "CMV 18/6 VL", category: "mineral_cmv", isGlobal: true,
    dmPct: 98, ufl: 0, ufv: 0, pdinG: 0, pdieG: 0, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 0, ndfPct: 0, adfPct: 0, starchPct: 0,
    fednaEnlMcal: 0, fednaEmMcal: 0, fednaPbG: 0, fednaPdiaG: 0,
    caG: 180, pG: 60, priceDzdKg: 180, defaultMaxAsFedKg: 0.35, verificationStatus: "pending",
    sourceNote: "Vérifier étiquette prémix/CMV.",
  },
  {
    id: "ing-15", code: "CARB_CA", name: "Carbonate de calcium", category: "mineral_cmv", isGlobal: true,
    dmPct: 99, ufl: 0, ufv: 0, pdinG: 0, pdieG: 0, uel: 0, ueb: 0, uem: 0,
    crudeFiberPct: 0, ndfPct: 0, adfPct: 0, starchPct: 0,
    fednaEnlMcal: 0, fednaEmMcal: 0, fednaPbG: 0, fednaPdiaG: 0,
    caG: 380, pG: 0, priceDzdKg: 35, defaultMaxAsFedKg: 0.25, verificationStatus: "pending",
    sourceNote: "Produit Adicales — valider pureté Ca (38%).",
  },
];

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

export function calculateRequirementsLocal(
  p: AnimalProfile,
  standard: NutritionStandard = "INRA"
): NutritionalRequirements {
  const lw = Math.max(20, p.liveWeightKg);
  const mw = Math.pow(lw, 0.75);

  if (standard === "FEDNA") {
    if (p.species === "dairy_cattle") {
      const enlMaint = 0.08 * mw * p.activityFactor;
      const milk = p.lactationStage === "dry" ? 0 : Math.max(0, p.milkYieldL);
      const enlPerL = 0.3512 + 0.0962 * (p.fatGL / 10); // ~0.72 Mcal/L à 38 g/L TB
      const enlProd = p.lactationStage === "dry" ? 2.7 : milk * enlPerL;
      const pbNeed = p.lactationStage === "dry" ? 1350 : 5.6 * mw + milk * (1.8 + 0.025 * p.proteinGL) * 32;
      const pdiaNeed = p.lactationStage === "dry" ? 420 : 2.1 * mw + milk * 24;
      const stageFactor = p.lactationStage === "early" ? 0.90 : p.lactationStage === "late" ? 1.02 : 1.0;
      const imsMax =
        p.lactationStage === "dry"
          ? 12.0 + 0.01 * (lw - 600)
          : (0.0185 * lw + 0.305 * milk) * stageFactor; // Équation classique NRC/FEDNA kg MS

      return {
        standard: "FEDNA",
        energyUnit: "ENl (Mcal)",
        energyNeed: round(enlMaint + enlProd, 2),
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
      };
    }

    if (p.species === "beef_cattle") {
      const adgKg = Math.max(0, p.targetAdgG) / 1000;
      return {
        standard: "FEDNA",
        energyUnit: "EM (Mcal)",
        energyNeed: round(0.125 * mw * p.activityFactor + 5.8 * adgKg, 2),
        proteinPrimaryLabel: "PB",
        proteinPrimaryNeedG: round(4.8 * mw + 460 * adgKg, 0),
        proteinSecondaryLabel: "PDIA",
        proteinSecondaryNeedG: round(1.8 * mw + 160 * adgKg, 0),
        caNeedG: round(0.06 * lw + 18 * adgKg, 1),
        pNeedG: round(0.045 * lw + 10 * adgKg, 1),
        intakeUnit: "kg MS",
        maxIntake: round(0.022 * lw, 1),
        minForagePctDm: 20,
        minCbPctDm: 10,
        minNdfPctDm: 22,
        minAdfPctDm: 14,
        maxStarchPctDm: 38,
        maxPdiGapGPerUf: 999,
        caPMin: 1.3,
        caPMax: 2.2,
      };
    }

    const milk = Math.max(0, p.milkYieldL);
    return {
      standard: "FEDNA",
      energyUnit: "ENl (Mcal)",
      energyNeed: round(0.06 * mw * p.activityFactor + milk * 0.72, 2),
      proteinPrimaryLabel: "PB",
      proteinPrimaryNeedG: round(4.5 * mw + milk * 85, 0),
      proteinSecondaryLabel: "PDIA",
      proteinSecondaryNeedG: round(1.5 * mw + milk * 28, 0),
      caNeedG: round(0.08 * lw + milk * 3.8, 1),
      pNeedG: round(0.055 * lw + milk * 2.1, 1),
      intakeUnit: "kg MS",
      maxIntake: round(0.035 * lw + 0.35 * milk, 1),
      minForagePctDm: 40,
      minCbPctDm: 14,
      minNdfPctDm: 28,
      minAdfPctDm: 18,
      maxStarchPctDm: 25,
      maxPdiGapGPerUf: 999,
      caPMin: 1.3,
      caPMax: 2.2,
    };
  }

  // ===== MODE INRA (France) =====
  if (p.species === "dairy_cattle") {
    const uflMaint = (1.4 + 0.6 * (lw / 100)) * p.activityFactor;
    const pdiMaint = 3.25 * mw;
    const caMaint = 0.06 * lw;
    const pMaint = 0.045 * lw;

    let uflProd = 0;
    let pdiProd = 0;
    let caProd = 0;
    let pProd = 0;
    let ciUel = 12.5;

    if (p.lactationStage === "dry") {
      uflProd = 1.6;
      pdiProd = 180;
      caProd = 20;
      pProd = 10;
      ciUel = (12.5 + 0.01 * (lw - 600)) * (p.parityMultiparous ? 1.0 : 0.95);
    } else {
      const milk = Math.max(0, p.milkYieldL);
      uflProd = milk * (0.44 * (0.4 + 0.015 * p.fatGL));
      pdiProd = milk * (1.56 * p.proteinGL);
      caProd = milk * 3.5;
      pProd = milk * 1.8;
      const stageFactor =
        p.lactationStage === "early" ? 0.9 : p.lactationStage === "late" ? 1.02 : 1.0;
      const parityFactor = p.parityMultiparous ? 1.0 : 0.92;
      ciUel = (13.9 + 0.015 * (lw - 600) + 0.15 * milk) * stageFactor * parityFactor;
    }

    return {
      standard: "INRA",
      energyUnit: "UFL",
      energyNeed: round(uflMaint + uflProd, 2),
      proteinPrimaryLabel: "PDIN",
      proteinPrimaryNeedG: round(pdiMaint + pdiProd, 1),
      proteinSecondaryLabel: "PDIE",
      proteinSecondaryNeedG: round(pdiMaint + pdiProd, 1),
      caNeedG: round(caMaint + caProd, 1),
      pNeedG: round(pMaint + pProd, 1),
      intakeUnit: "UEL",
      maxIntake: round(ciUel, 2),
      minForagePctDm: 45,
      minCbPctDm: 15,
      minNdfPctDm: 30,
      minAdfPctDm: 18,
      maxStarchPctDm: 25,
      maxPdiGapGPerUf: 15,
      caPMin: 1.3,
      caPMax: 2.2,
    };
  }

  if (p.species === "beef_cattle") {
    const adgKg = Math.max(0, p.targetAdgG) / 1000;
    const ufvMaint = (1.4 + 0.6 * (lw / 100)) * p.activityFactor * 0.93;
    const ufvGain = (2.1 * adgKg + 1.1 * adgKg * adgKg) * Math.pow(lw / 400, 0.75);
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
      maxIntake: round(0.095 * mw, 2),
      minForagePctDm: 25,
      minCbPctDm: 12,
      minNdfPctDm: 24,
      minAdfPctDm: 14,
      maxStarchPctDm: 35,
      maxPdiGapGPerUf: 15,
      caPMin: 1.3,
      caPMax: 2.2,
    };
  }

  const milk = Math.max(0, p.milkYieldL);
  return {
    standard: "INRA",
    energyUnit: "UFL",
    energyNeed: round(0.035 * mw * p.activityFactor + milk * (0.44 * (0.4 + 0.015 * p.fatGL)), 2),
    proteinPrimaryLabel: "PDIN",
    proteinPrimaryNeedG: round(2.5 * mw + milk * (1.56 * p.proteinGL), 1),
    proteinSecondaryLabel: "PDIE",
    proteinSecondaryNeedG: round(2.5 * mw + milk * (1.56 * p.proteinGL), 1),
    caNeedG: round(0.08 * lw + milk * 3.8, 1),
    pNeedG: round(0.055 * lw + milk * 2.1, 1),
    intakeUnit: "UEM",
    maxIntake: round(0.08 * mw + 0.35 * milk, 2),
    minForagePctDm: 40,
    minCbPctDm: 14,
    minNdfPctDm: 28,
    minAdfPctDm: 17,
    maxStarchPctDm: 25,
    maxPdiGapGPerUf: 15,
    caPMin: 1.3,
    caPMax: 2.2,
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
    eePct: 2.0, sugarsPct: 2.0, naG: 0.5, kG: 8.0, clG: 2.0, sG: 1.5,
  };
  return {
    eePct: ing.eePct ?? def.eePct,
    sugarsPct: ing.sugarsPct ?? def.sugarsPct,
    naG: ing.naG ?? def.naG,
    kG: ing.kG ?? def.kG,
    clG: ing.clG ?? def.clG,
    sG: ing.sG ?? def.sG,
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
    if (ing.category === "forage") forageDm += dm;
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
  const cbPct = totalDm > 0 ? cbSum / totalDm : 0;
  const ndfPct = totalDm > 0 ? ndfSum / totalDm : 0;
  const adfPct = totalDm > 0 ? adfSum / totalDm : 0;
  const starchPct = totalDm > 0 ? starchSum / totalDm : 0;
  const caPRatio = p > 0 ? ca / p : null;
  const pdiGap = reqs.standard === "INRA" && energy > 0 ? (p1 - p2) / energy : null;
  const eePctDm = totalDm > 0 ? eeSum / totalDm : 0;
  const sugarsPctDm = totalDm > 0 ? sugarsSum / totalDm : 0;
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

  const coveragePct: Record<string, number> = {
    [reqs.energyUnit]: reqs.energyNeed > 0 ? round((energy / reqs.energyNeed) * 100, 1) : 0,
    [reqs.proteinPrimaryLabel]: reqs.proteinPrimaryNeedG > 0 ? round((p1 / reqs.proteinPrimaryNeedG) * 100, 1) : 0,
    [reqs.proteinSecondaryLabel]: reqs.proteinSecondaryNeedG > 0 ? round((p2 / reqs.proteinSecondaryNeedG) * 100, 1) : 0,
    Ca: reqs.caNeedG > 0 ? round((ca / reqs.caNeedG) * 100, 1) : 0,
    P: reqs.pNeedG > 0 ? round((p / reqs.pNeedG) * 100, 1) : 0,
    [reqs.intakeUnit]: reqs.maxIntake > 0 ? round((intake / reqs.maxIntake) * 100, 1) : 0,
  };

  const alerts: AlertItem[] = [];
  if (intake > reqs.maxIntake) {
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
      message: `FAD (ADF) bas selon FEDNA (${adfPct.toFixed(1)}% MS < ${reqs.minAdfPctDm}%).`,
    });
  }
  if (totalDm > 0 && ndfPct < reqs.minNdfPctDm) {
    alerts.push({
      level: "warning",
      code: "LOW_NDF",
      message: `${reqs.standard === "FEDNA" ? "FND" : "NDF"} bas (${ndfPct.toFixed(1)}% MS < ${reqs.minNdfPctDm}%).`,
    });
  }
  if (pdiGap !== null && Math.abs(pdiGap) > reqs.maxPdiGapGPerUf) {
    alerts.push({
      level: "warning",
      code: "PDI_IMBALANCE",
      message: `Déséquilibre PDIN/PDIE (${pdiGap > 0 ? "+" : ""}${pdiGap.toFixed(1)} g/${reqs.energyUnit}) : ${pdiGap > 0 ? "excès PDIN (perte azotée)" : "excès PDIE"}.`,
    });
  }
  if (caPRatio !== null && (caPRatio < reqs.caPMin || caPRatio > reqs.caPMax)) {
    alerts.push({
      level: "warning",
      code: "CA_P_RATIO",
      message: `Rapport Ca/P hors cible (${caPRatio.toFixed(2)}, idéal ${reqs.caPMin}–${reqs.caPMax}).`,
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

  const clamp = (ing: IngredientItem, val: number): number => {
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
    return Math.min(hi, Math.max(lo, val));
  };

  for (const ing of active) qty[ing.code] = clamp(ing, qty[ing.code]);

  const objective = (q: Record<string, number>): number => {
    const ev = evaluateRationLocal(profile, reqs, ingredients, q);
    let penalty = 0;
    if (ev.energySupply < reqs.energyNeed) penalty += Math.pow(reqs.energyNeed - ev.energySupply, 2) * 8000;
    if (ev.proteinPrimarySupplyG < reqs.proteinPrimaryNeedG) {
      penalty += Math.pow((reqs.proteinPrimaryNeedG - ev.proteinPrimarySupplyG) / 100, 2) * 5000;
    }
    if (ev.proteinSecondarySupplyG < reqs.proteinSecondaryNeedG) {
      penalty += Math.pow((reqs.proteinSecondaryNeedG - ev.proteinSecondarySupplyG) / 100, 2) * 4000;
    }
    if (ev.caSupplyG < reqs.caNeedG) penalty += Math.pow((reqs.caNeedG - ev.caSupplyG) / 20, 2) * 1500;
    if (ev.pSupplyG < reqs.pNeedG) penalty += Math.pow((reqs.pNeedG - ev.pSupplyG) / 20, 2) * 1500;
    if (ev.intakeEffective > reqs.maxIntake) penalty += Math.pow(ev.intakeEffective - reqs.maxIntake, 2) * 10000;
    if (ev.starchPctDm > reqs.maxStarchPctDm) penalty += Math.pow(ev.starchPctDm - reqs.maxStarchPctDm, 2) * 2000;
    if (reqs.standard === "INRA" && ev.cbPctDm < reqs.minCbPctDm) penalty += Math.pow(reqs.minCbPctDm - ev.cbPctDm, 2) * 2000;
    if (reqs.standard === "FEDNA" && ev.adfPctDm < reqs.minAdfPctDm) penalty += Math.pow(reqs.minAdfPctDm - ev.adfPctDm, 2) * 2000;
    if (ev.foragePctDm < reqs.minForagePctDm) penalty += Math.pow(reqs.minForagePctDm - ev.foragePctDm, 2) * 1200;
    if (ev.pdiGapGPerUf !== null && Math.abs(ev.pdiGapGPerUf) > reqs.maxPdiGapGPerUf) {
      penalty += Math.pow(Math.abs(ev.pdiGapGPerUf) - reqs.maxPdiGapGPerUf, 2) * 80;
    }
    if (ev.caPRatio !== null) {
      if (ev.caPRatio < reqs.caPMin) penalty += Math.pow((reqs.caPMin - ev.caPRatio) * 10, 2) * 300;
      if (ev.caPRatio > reqs.caPMax) penalty += Math.pow((ev.caPRatio - reqs.caPMax) * 10, 2) * 300;
    }
    return ev.costPerHeadDay + penalty;
  };

  let bestScore = objective(qty);
  const steps = [2.0, 1.0, 0.5, 0.25, 0.1, 0.05];
  for (const baseStep of steps) {
    for (let iter = 0; iter < 3; iter++) {
      for (const ing of active) {
        const s = ing.category === "mineral_cmv" || ing.category === "urea_additive" ? baseStep * 0.05 : baseStep;
        for (const dir of [-1, 1]) {
          const prev = qty[ing.code];
          const next = clamp(ing, prev + dir * s);
          if (Math.abs(next - prev) < 1e-4) continue;
          qty[ing.code] = next;
          const score = objective(qty);
          if (score < bestScore) bestScore = score;
          else qty[ing.code] = prev;
        }
      }
    }
  }

  for (const k of Object.keys(qty)) qty[k] = round(qty[k], 2);
  return qty;
}

function round(v: number, digits: number): number {
  const f = Math.pow(10, digits);
  return Math.round(v * f) / f;
}
