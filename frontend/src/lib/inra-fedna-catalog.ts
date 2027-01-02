import { IngredientItem, Species } from "./types";

/**
 * Catalogue complet issu des 2 fichiers Excel officiels fournis par l'utilisateur :
 *   1. Tables INRA 2018 – Ruminants (Systali)
 *   2. Tablas FEDNA 2019 (v. 15.01.2021)
 *
 * Conventions scientifiques :
 *   - Toutes les valeurs nutritionnelles sont exprimées PAR KG DE MATIÈRE SÈCHE (MS).
 *   - Dans le fichier FEDNA 2019 (exprimé sur brut), chaque valeur a été convertie :
 *       dmPct = 100 - HUMEDAD
 *       Mcal/kg MS = (Kcal/kg brut / 1000) / (dmPct / 100)
 *       g/kg MS    = (% brut * 10) / (dmPct / 100)
 *       % MS       = % brut / (dmPct / 100)
 *   - Ca et P sont stockés en Ca / P TOTAL (g/kg MS) pour cohérence avec les besoins totaux.
 *     (Les colonnes Ca abs. / P abs. d'INRA 2018 étant absorbables, ne pas les mélanger avec Ca/P total.)
 *   - Les farines animales interdites aux ruminants (TSE) ne sont pas incluses par défaut.
 */

export const DEFAULT_VISIBLE_CODES: string[] = [
  "ENS_MAIS",       // 1. Ensilage de maïs
  "FH3010",         // 2. Foin de luzerne (bouton floral)
  "PAILLE",         // 3. Paille de blé
  "DZ_FOIN_AVOINE", // 4. Foin d'avoine
  "SON_BLE",        // 5. Son de blé tendre
  "CARB_CA",        // Carbonate de calcium (CaCO₃ 38%)
  "CR7010",         // Bicarbonate de sodium (NaHCO₃)
  "MN4010",         // Chlorure de sodium (Sel NaCl)
];

export const SPECIES_PRESET_VISIBLE_CODES: Record<Species, string[]> = {
  dairy_cattle: [
    "ENS_MAIS",
    "FOIN_GRAM",
    "FOIN_VA",
    "LUZ_DESH",
    "PAILLE",
    "MAIS_GR",
    "ORGE",
    "SON_BLE",
    "TT_SOJA",
    "TT_COLZA",
    "UREE_ENC",
    "CMV_18_6",
    "CARB_CA",
  ],
  beef_cattle: [
    "ENS_MAIS",
    "FOIN_GRAM",
    "PAILLE",
    "MAIS_GR",
    "ORGE",
    "SON_BLE",
    "DRECHES",
    "TT_SOJA",
    "UREE_ENC",
    "CMV_18_6",
    "CARB_CA",
  ],
  sheep: [
    "FOIN_VA",
    "FOIN_GRAM",
    "LUZ_DESH",
    "PAILLE",
    "ORGE",
    "MAIS_GR",
    "SON_BLE",
    "TT_SOJA",
    "CM5010",
    "CARB_CA",
  ],
  goat: [
    "FOIN_VA",
    "LUZ_DESH",
    "FE3010",
    "PAILLE",
    "ORGE",
    "MAIS_GR",
    "SON_BLE",
    "TT_SOJA",
    "CM5010",
    "CARB_CA",
  ],
};

// Valeurs complémentaires issues des tables FEDNA 2019 (EE, LysDI %PDIE, MetDI %PDIE)
// et INRA 2018 Systali (BPR g/kg MS) pour le calcul complet (Lots 1, 2 & 3)
const EXTRA_TABLE_VALUES: Record<
  string,
  { eePct?: number; bprG?: number; lysDiPctPdie?: number; metDiPctPdie?: number }
> = {
  // Fourrages
  ENS_MAIS: { eePct: 2.4, bprG: -35, lysDiPctPdie: 6.7, metDiPctPdie: 2.0 },
  FE1010: { eePct: 2.3, bprG: -34, lysDiPctPdie: 6.7, metDiPctPdie: 2.0 },
  FE1030: { eePct: 2.6, bprG: -38, lysDiPctPdie: 6.6, metDiPctPdie: 2.0 },
  ENS_SORGHO: { eePct: 2.8, bprG: -25, lysDiPctPdie: 6.5, metDiPctPdie: 1.9 },
  FOIN_VA: { eePct: 2.2, bprG: 8, lysDiPctPdie: 6.9, metDiPctPdie: 1.9 },
  FOIN_GRAM: { eePct: 2.1, bprG: -5, lysDiPctPdie: 6.9, metDiPctPdie: 1.9 },
  FH1020: { eePct: 2.2, bprG: 5, lysDiPctPdie: 6.9, metDiPctPdie: 1.9 },
  FH2010: { eePct: 2.1, bprG: 0, lysDiPctPdie: 6.9, metDiPctPdie: 1.9 },
  FH3010: { eePct: 2.0, bprG: 42, lysDiPctPdie: 6.8, metDiPctPdie: 1.8 },
  FH3020: { eePct: 1.9, bprG: 30, lysDiPctPdie: 6.7, metDiPctPdie: 1.8 },
  LUZ_DESH: { eePct: 1.9, bprG: 21, lysDiPctPdie: 6.7, metDiPctPdie: 1.8 },
  PAILLE: { eePct: 1.0, bprG: -25, lysDiPctPdie: 6.5, metDiPctPdie: 1.8 },
  FH7020: { eePct: 1.1, bprG: -22, lysDiPctPdie: 6.5, metDiPctPdie: 1.8 },
  FP0040: { eePct: 1.4, bprG: 10, lysDiPctPdie: 6.6, metDiPctPdie: 1.8 },
  DZ_FOIN_AVOINE: { eePct: 2.0, bprG: -12, lysDiPctPdie: 6.8, metDiPctPdie: 1.9 },
  DZ_BERSIM: { eePct: 2.4, bprG: 22, lysDiPctPdie: 6.9, metDiPctPdie: 1.8 },
  // Céréales & coproduits (Tablas FEDNA 2019 + INRA 2018 Systali)
  MAIS_GR: { eePct: 3.8, bprG: -53, lysDiPctPdie: 6.1, metDiPctPdie: 2.0 },
  ORGE: { eePct: 1.9, bprG: -23, lysDiPctPdie: 7.0, metDiPctPdie: 2.0 },
  CC2010: { eePct: 1.6, bprG: -13, lysDiPctPdie: 7.1, metDiPctPdie: 2.1 },
  CC4010: { eePct: 5.4, bprG: -14, lysDiPctPdie: 7.6, metDiPctPdie: 2.2 },
  CC5010: { eePct: 1.7, bprG: -21, lysDiPctPdie: 7.1, metDiPctPdie: 2.0 },
  CC6010: { eePct: 3.4, bprG: -48, lysDiPctPdie: 5.5, metDiPctPdie: 1.8 },
  CC7010: { eePct: 1.5, bprG: -34, lysDiPctPdie: 7.8, metDiPctPdie: 2.2 },
  SON_BLE: { eePct: 3.8, bprG: 34, lysDiPctPdie: 6.8, metDiPctPdie: 1.9 },
  CS0120: { eePct: 4.0, bprG: 35, lysDiPctPdie: 6.8, metDiPctPdie: 1.9 },
  DRECHES: { eePct: 7.9, bprG: 34, lysDiPctPdie: 5.8, metDiPctPdie: 1.6 },
  DZ_DRECHES_HUM: { eePct: 7.9, bprG: 34, lysDiPctPdie: 5.8, metDiPctPdie: 1.6 },
  CC9010: { eePct: 0.7, bprG: -57, lysDiPctPdie: 7.4, metDiPctPdie: 1.9 },
  CC9020: { eePct: 0.7, bprG: -55, lysDiPctPdie: 7.4, metDiPctPdie: 1.9 },
  FEDNA_CITR: { eePct: 1.8, bprG: -45, lysDiPctPdie: 7.0, metDiPctPdie: 1.9 },
  FEDNA_SOJH: { eePct: 2.5, bprG: -15, lysDiPctPdie: 7.5, metDiPctPdie: 1.8 },
  FEDNA_ORUJ: { eePct: 0.6, bprG: 18, lysDiPctPdie: 7.1, metDiPctPdie: 1.5 },
  CC0100: { eePct: 0.1, bprG: 25, lysDiPctPdie: 8.0, metDiPctPdie: 2.1 },
  CC0110: { eePct: 0.1, bprG: -48, lysDiPctPdie: 8.0, metDiPctPdie: 2.1 },
  CC0130: { eePct: 8.5, bprG: 74, lysDiPctPdie: 5.3, metDiPctPdie: 1.9 },
  CC0140: { eePct: 2.9, bprG: 54, lysDiPctPdie: 6.2, metDiPctPdie: 1.9 },
  CC0150: { eePct: 3.0, bprG: 118, lysDiPctPdie: 3.5, metDiPctPdie: 2.1 },
  CR3010: { eePct: 0.8, bprG: -71, lysDiPctPdie: 7.3, metDiPctPdie: 2.1 },
  CR4010: { eePct: 4.5, bprG: -20, lysDiPctPdie: 6.8, metDiPctPdie: 1.8 },
  CR5010: { eePct: 0.6, bprG: -60, lysDiPctPdie: 7.5, metDiPctPdie: 2.0 },
  DZ_DATTES: { eePct: 1.0, bprG: -65, lysDiPctPdie: 6.5, metDiPctPdie: 1.8 },
  // Protéines & oléagineux (FEDNA 2019 + INRA 2018 Systali)
  TT_SOJA: { eePct: 1.9, bprG: 244, lysDiPctPdie: 6.9, metDiPctPdie: 1.6 },
  CP1010: { eePct: 1.9, bprG: 224, lysDiPctPdie: 6.9, metDiPctPdie: 1.5 },
  TT_COLZA: { eePct: 2.5, bprG: 169, lysDiPctPdie: 6.8, metDiPctPdie: 1.9 },
  CP3010: { eePct: 1.5, bprG: 150, lysDiPctPdie: 5.9, metDiPctPdie: 2.0 },
  CP3020: { eePct: 1.2, bprG: 216, lysDiPctPdie: 5.7, metDiPctPdie: 2.0 },
  CP4010: { eePct: 3.1, bprG: 115, lysDiPctPdie: 5.6, metDiPctPdie: 1.7 },
  CP5010: { eePct: 1.1, bprG: 83, lysDiPctPdie: 7.8, metDiPctPdie: 1.9 },
  CP5020: { eePct: 1.7, bprG: 129, lysDiPctPdie: 7.4, metDiPctPdie: 1.6 },
  CP5030: { eePct: 5.4, bprG: 201, lysDiPctPdie: 6.8, metDiPctPdie: 1.5 },
  CP6010: { eePct: 22.0, bprG: 163, lysDiPctPdie: 6.8, metDiPctPdie: 1.5 },
  CP6020: { eePct: 44.6, bprG: 65, lysDiPctPdie: 7.2, metDiPctPdie: 2.0 },
  CR6030: { eePct: 19.6, bprG: 75, lysDiPctPdie: 6.3, metDiPctPdie: 1.8 },
  CP7010: { eePct: 2.0, bprG: 15, lysDiPctPdie: 5.6, metDiPctPdie: 1.8 },
  CP7020: { eePct: 2.7, bprG: 35, lysDiPctPdie: 5.0, metDiPctPdie: 1.6 },
  CP8010: { eePct: 2.2, bprG: 190, lysDiPctPdie: 7.4, metDiPctPdie: 1.7 },
  CR6010: { eePct: 99.0, bprG: 0, lysDiPctPdie: 0, metDiPctPdie: 0 },
  CR6020: { eePct: 99.0, bprG: 0, lysDiPctPdie: 0, metDiPctPdie: 0 },
  FEDNA_JABON: { eePct: 84.0, bprG: 0, lysDiPctPdie: 0, metDiPctPdie: 0 },
  UREE_ENC: { eePct: 0.0, bprG: 2444, lysDiPctPdie: 0, metDiPctPdie: 0 },
  AD3010: { eePct: 0.0, bprG: 0, lysDiPctPdie: 0, metDiPctPdie: 85.0 },
  AD4010: { eePct: 0.0, bprG: 0, lysDiPctPdie: 80.0, metDiPctPdie: 0 },
};

// Valeurs par défaut si un ingrédient n'a pas de données spécifiques d'encombrement
function fRow(
  code: string,
  name: string,
  category: IngredientItem["category"],
  dmPct: number,
  ufl: number,
  ufv: number,
  pdinG: number,
  pdieG: number,
  ueb: number,
  cb: number,
  ndf: number,
  adf: number,
  starch: number,
  enlMcal: number,
  emMcal: number,
  pbG: number,
  pdiaG: number,
  caG: number,
  pG: number,
  priceDzdKg: number,
  sourceNote: string,
  extra?: Partial<IngredientItem>
): IngredientItem {
  const isForage = category === "forage";
  const tbl = EXTRA_TABLE_VALUES[code];
  const defaultEe = isForage ? 2.0 : category === "mineral_cmv" || category === "urea_additive" ? 0 : 2.5;
  const fallbackBpr =
    category === "mineral_cmv"
      ? 0
      : Math.round(pbG - pdiaG * 1.25 - Math.max(0, pdieG - pdiaG) * 1.56);
  return {
    id: `cat-${code.toLowerCase()}`,
    code,
    name,
    category,
    isGlobal: true,
    dmPct,
    ufl,
    ufv,
    pdinG,
    pdieG,
    uel: isForage ? Number((ueb * 0.94).toFixed(2)) : 0,
    ueb: isForage ? ueb : 0,
    uem: isForage ? Number((ueb * 1.05).toFixed(2)) : 0,
    crudeFiberPct: cb,
    ndfPct: ndf,
    adfPct: adf,
    starchPct: starch,
    fednaEnlMcal: enlMcal,
    fednaEmMcal: emMcal,
    fednaPbG: pbG,
    fednaPdiaG: pdiaG,
    caG,
    pG,
    eePct: tbl?.eePct ?? defaultEe,
    bprG: tbl?.bprG ?? fallbackBpr,
    lysDiPctPdie: tbl?.lysDiPctPdie ?? (category === "mineral_cmv" || category === "urea_additive" ? 0 : isForage ? 6.9 : 6.5),
    metDiPctPdie: tbl?.metDiPctPdie ?? (category === "mineral_cmv" || category === "urea_additive" ? 0 : 1.9),
    priceDzdKg,
    verificationStatus: "verified",
    sourceNote,
    ...extra,
  };
}

/**
 * 15 matières premières de base (codes historiques conservés pour compatibilité rations existantes)
 * enrichies avec INRA 2018 (Systali) & FEDNA 2019 (base MS).
 */
export const CORE_INGREDIENTS: IngredientItem[] = [
  fRow(
    "ENS_MAIS", "Ensilage de maïs (standard 35% MS)", "forage", 34.7, 0.96, 0.92, 48, 62, 1.04,
    20.0, 40.0, 20.4, 31.0, 1.56, 2.55, 76, 12, 2.0, 1.8, 18,
    "INRA 2018 officiel FE4720 (MS 34.7%, UFL 0.96, UFV 0.92, PDI 62, BPR -35, PDIA 12, Ca/P totaux 2.0/1.8).",
    { uel: 0.95, ueb: 1.04, uem: 1.28, eePct: 2.4, sugarsPct: 1.5, naG: 0.2, kG: 11.5, clG: 2.5, sG: 1.3 }
  ),
  fRow(
    "ENS_SORGHO", "Ensilage de sorgho fourrager", "forage", 28, 0.87, 0.87, 48, 65, 1.05,
    27.0, 54.0, 31.0, 14.0, 1.46, 2.38, 90, 12, 3.5, 2.1, 15,
    "INRA 2018 FE4010 (MS 28%, UFL 0.87, PDIN 48, PDIE 65) + fibres/Ca-P totaux réf. INRA.",
    { uel: 1.05, ueb: 1.05, uem: 1.15, eePct: 2.8, sugarsPct: 4.0, naG: 0.3, kG: 14.0, clG: 3.5, sG: 1.5 }
  ),
  fRow(
    "FOIN_VA", "Foin de vesce-avoine", "forage", 86, 0.70, 0.62, 72, 76, 1.15,
    30.0, 54.0, 33.0, 3.0, 1.20, 2.05, 112, 34, 7.5, 2.6, 48,
    "Fourrage local méditerranéen — réf. INRA/FEDNA (analyse labo recommandée).",
    { uel: 1.08, ueb: 1.15, uem: 1.18, eePct: 2.2, sugarsPct: 6.0, naG: 1.2, kG: 20.0, clG: 6.5, sG: 1.9 }
  ),
  fRow(
    "FOIN_GRAM", "Foin de prairie naturelle (1ère coupe)", "forage", 86, 0.72, 0.64, 65, 62, 1.20,
    31.0, 58.0, 34.0, 1.0, 1.22, 2.08, 100, 16, 5.5, 2.5, 42,
    "INRA 2018 FH1010 (UFL 0.72, UFV 0.64, PDIN 65, PDIE 62, PDIA 16) + fibres/Ca-P totaux réf. INRA.",
    { uel: 1.10, ueb: 1.20, uem: 1.25, eePct: 2.1, sugarsPct: 7.5, naG: 0.8, kG: 21.0, clG: 7.0, sG: 1.7 }
  ),
  fRow(
    "LUZ_DESH", "Luzerne déshydratée 17-19%", "forage", 90.6, 0.75, 0.66, 114, 100, 0.95,
    29.0, 45.3, 33.0, 3.1, 1.35, 2.19, 179, 53, 23.3, 2.7, 72,
    "INRA 2018 officiel CD0030 (UFL 0.75, UFV 0.66, PDI 100, PDIA 53, BPR +21) + PDIN/PDIE Tables 2007/2010.",
    { uel: 0.90, ueb: 0.95, uem: 0.95, eePct: 1.2, sugarsPct: 11.9, naG: 0.9, kG: 19.3, clG: 0.3, sG: 2.7 }
  ),
  fRow(
    "PAILLE", "Paille de blé", "forage", 88.0, 0.43, 0.32, 22, 35, 1.80,
    42.0, 79.8, 50.4, 0.0, 0.83, 1.38, 35, 7, 2.0, 1.0, 22,
    "INRA 2018 officiel FP0020 (UFL 0.43, UFV 0.32, UEL 1.60, UEB 1.80, UEM 2.41, CB 42%, NDF 79.8%, Ca/P 2.0/1.0).",
    { uel: 1.60, ueb: 1.80, uem: 2.41, eePct: 1.5, sugarsPct: 0.0, naG: 0.7, kG: 10.9, clG: 4.4, sG: 1.5 }
  ),
  fRow(
    "MAIS_GR", "Maïs grain", "concentrate", 86.3, 1.24, 1.26, 74, 97, 0,
    2.6, 12.5, 3.1, 73.9, 2.14, 3.29, 89, 43, 0.5, 2.9, 58,
    "INRA 2018 officiel CC0020 (UFL 1.24, UFV 1.26, PDI 94, PDIA 43, BPR -53, Amidon 73.9%) + PDIN/PDIE Tables 2007/2010.",
    { eePct: 4.3, sugarsPct: 2.0, naG: 0.1, kG: 3.4, clG: 0.6, sG: 1.5 }
  ),
  fRow(
    "ORGE", "Orge grain", "concentrate", 87.2, 1.09, 1.08, 79, 101, 0,
    5.4, 21.5, 6.5, 60.0, 1.94, 3.01, 112, 29, 0.8, 3.9, 52,
    "INRA 2018 officiel CC0010 (UFL 1.09, UFV 1.08, PDI 86, PDIA 29, BPR -23, Amidon 60.0%) + PDIN/PDIE Tables 2007/2010.",
    { eePct: 1.5, sugarsPct: 1.8, naG: 0.2, kG: 4.4, clG: 1.3, sG: 1.7 }
  ),
  fRow(
    "SON_BLE", "Son de blé tendre", "byproduct", 86.9, 0.91, 0.85, 108, 91, 0,
    10.6, 45.8, 13.6, 22.3, 1.73, 2.72, 176, 37, 1.4, 11.0, 38,
    "INRA 2018 officiel CS0010 (UFL 0.91, UFV 0.85, PDI 89, PDIA 37, BPR +34, Amidon 22.3%) + PDIN/PDIE Tables 2007/2010.",
    { eePct: 3.0, sugarsPct: 6.6, naG: 0.3, kG: 13.5, clG: 0.9, sG: 2.3 }
  ),
  fRow(
    "DRECHES", "Drêches de brasserie déshydratées", "byproduct", 90.9, 0.83, 0.74, 194, 171, 0,
    15.6, 57.0, 22.0, 6.4, 1.89, 2.95, 263, 121, 2.5, 5.9, 62,
    "INRA 2018 officiel CS0340 (UFL 0.83, UFV 0.74, PDI 166, PDIA 121, BPR +34) + PDIN/PDIE Tables 2007/2010.",
    { eePct: 3.9, sugarsPct: 0.9, naG: 0.5, kG: 4.2, clG: 1.1, sG: 2.8 }
  ),
  fRow(
    "TT_SOJA", "Tourteau de soja 48%", "concentrate", 88.0, 1.28, 1.29, 377, 261, 0,
    6.8, 14.2, 8.4, 5.7, 2.06, 3.19, 526, 172, 3.8, 7.0, 115,
    "INRA 2018 officiel CX0240 (UFL 1.28, UFV 1.29, PDI 227, PDIA 172, BPR +244) + PDIN/PDIE Tables 2007/2010.",
    { eePct: 1.3, sugarsPct: 7.6, naG: 0.3, kG: 23.2, clG: 0.6, sG: 4.8 }
  ),
  fRow(
    "TT_COLZA", "Tourteau de colza (<5% huile)", "concentrate", 89.0, 0.99, 0.95, 247, 155, 0,
    14.4, 31.6, 20.8, 6.2, 1.63, 2.59, 381, 92, 8.6, 12.7, 88,
    "INRA 2018 officiel CX0200 (UFL 0.99, UFV 0.95, PDI 144, PDIA 92, BPR +169) + PDIN/PDIE Tables 2007/2010.",
    { eePct: 1.9, sugarsPct: 9.0, naG: 0.6, kG: 14.4, clG: 0.9, sG: 6.8 }
  ),
  fRow(
    "UREE_ENC", "Urée alimentaire / encapsulée (46% N)", "urea_additive", 99.1, 0.36, 0.34, 1233, 0, 0,
    0, 0, 0, 0, 0.63, 0.97, 2444, 0, 0, 0, 220,
    "INRA 2018 CR7020 / Urée encapsulée (MS 99,1%, UFL 0,36, UFV 0,34, PDIN 1233, PB 2444 g/kg MS). Max 50–120 g/j.",
    { defaultMaxAsFedKg: 0.12, eePct: 0, sugarsPct: 0, naG: 0, kG: 0, clG: 0, sG: 0 }
  ),
  fRow(
    "CMV_18_6", "CMV vaches laitières 18/6", "mineral_cmv", 98, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 180, 60, 180,
    "Prémix/CMV standard — vérifier étiquette fournisseur Adicales.",
    { defaultMaxAsFedKg: 0.35, eePct: 0, sugarsPct: 0, naG: 65, kG: 0, clG: 95, sG: 8 }
  ),
  fRow(
    "CARB_CA", "Carbonate de calcium (CaCO₃ 38%)", "mineral_cmv", 98, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 386, 0, 35,
    "INRA 2018 MN1010 / FEDNA 2019 Carbonato cálcico (Ca 38.6%, MS 98%).",
    { defaultMaxAsFedKg: 0.25, eePct: 0, sugarsPct: 0, naG: 0.7, kG: 0.7, clG: 0.2, sG: 0.7 }
  ),
];

/**
 * Catalogue étendu extrait des tableaux Excel INRA 2018 & FEDNA 2019.
 */
export const EXTENDED_CATALOG: IngredientItem[] = [
  // ===== FOURRAGES VERTS (INRA 2018) =====
  fRow("FV1010", "Ray-grass anglais pâturé (feuillu)", "forage", 18, 1.03, 0.98, 115, 95, 0.85, 19.0, 42.0, 22.0, 0, 1.72, 2.80, 180, 28, 6.0, 3.8, 8, "INRA 2018 FV1010 (fibres/Ca-P totaux réf. INRA)."),
  fRow("FV1020", "Ray-grass anglais pâturé (épiaison)", "forage", 18, 0.88, 0.81, 80, 75, 1.00, 25.0, 52.0, 28.0, 0, 1.48, 2.45, 130, 20, 5.0, 3.2, 7, "INRA 2018 FV1020."),
  fRow("FV2010", "Luzerne verte (bouton floral)", "forage", 20, 0.84, 0.75, 150, 82, 1.10, 23.0, 38.0, 28.0, 1.5, 1.42, 2.35, 220, 62, 18.0, 3.0, 10, "INRA 2018 FV2010 — riche en Ca et PDIN."),
  fRow("FV2020", "Luzerne verte (début floraison)", "forage", 22, 0.80, 0.70, 135, 80, 1.15, 26.0, 42.0, 31.0, 1.5, 1.35, 2.24, 190, 55, 16.0, 2.7, 10, "INRA 2018 FV2020."),
  fRow("FV3010", "Trèfle violet vert", "forage", 18, 0.87, 0.79, 130, 88, 1.05, 22.0, 40.0, 26.0, 2.0, 1.47, 2.42, 200, 45, 15.0, 2.9, 9, "INRA 2018 FV3010."),
  fRow("FV4010", "Dactyle pâturé (feuillu)", "forage", 18, 0.94, 0.88, 105, 86, 0.90, 23.0, 48.0, 26.0, 0, 1.58, 2.58, 155, 24, 4.5, 3.6, 7, "INRA 2018 FV4010."),
  fRow("FV5010", "Maïs plante entière verte (pâteux)", "forage", 22, 0.90, 0.89, 50, 68, 0.92, 20.0, 44.0, 24.0, 26.0, 1.52, 2.50, 88, 12, 2.5, 2.2, 11, "INRA 2018 FV5010."),
  fRow("FV6010", "Sorgho fourrager vert", "forage", 20, 0.84, 0.84, 52, 65, 1.00, 27.0, 54.0, 31.0, 10.0, 1.41, 2.34, 90, 12, 3.5, 2.0, 9, "INRA 2018 FV6010."),
  fRow("DZ_BERSIM", "Bersim vert (trèfle d'Alexandrie)", "forage", 14.0, 0.82, 0.73, 108, 92, 1.02, 22.0, 40.0, 26.0, 1.0, 1.38, 2.28, 180, 38, 16.0, 2.8, 8, "Réf. Feedipedia / INRA Méditerranée — légumineuse d'hiver très appétente (Algérie).", { uel: 0.98, ueb: 1.02, uem: 1.05 }),

  // ===== ENSILAGES (INRA 2018) =====
  fRow("FE1010", "Ensilage de maïs (laiteux)", "forage", 28, 0.90, 0.89, 44, 65, 1.00, 21.0, 45.0, 25.0, 24.0, 1.51, 2.48, 82, 12, 2.2, 1.9, 15, "INRA 2018 FE1010."),
  fRow("FE1030", "Ensilage de maïs (tardif riche amidon)", "forage", 34, 0.97, 0.96, 46, 70, 0.95, 17.5, 38.0, 21.0, 34.0, 1.64, 2.68, 82, 12, 2.1, 2.0, 20, "INRA 2018 FE1030 — amidon > 33% MS."),
  fRow("FE2010", "Ensilage de dactyle (1er cycle)", "forage", 30, 0.96, 0.90, 112, 75, 1.05, 26.0, 52.0, 29.0, 0, 1.60, 2.60, 150, 24, 4.8, 3.2, 17, "INRA 2018 FE2010."),
  fRow("FE2020", "Ensilage de ray-grass anglais", "forage", 28, 0.87, 0.80, 95, 72, 1.08, 27.0, 54.0, 31.0, 0, 1.46, 2.38, 130, 20, 5.2, 3.0, 16, "INRA 2018 FE2020."),
  fRow("FE2030", "Ensilage de ray-grass hybride", "forage", 28, 0.90, 0.84, 100, 74, 1.05, 26.0, 52.0, 30.0, 0, 1.51, 2.46, 140, 22, 5.5, 3.1, 16, "INRA 2018 FE2030."),
  fRow("FE3010", "Ensilage de luzerne (1er cycle)", "forage", 30, 0.80, 0.70, 148, 80, 1.15, 25.0, 40.0, 30.0, 1.0, 1.34, 2.20, 210, 58, 17.5, 2.6, 22, "INRA 2018 FE3010 — PDIN très élevé."),
  fRow("FE5010", "Ensilage de trèfle violet", "forage", 28, 0.84, 0.77, 125, 84, 1.10, 23.0, 42.0, 28.0, 1.5, 1.41, 2.32, 190, 42, 14.5, 2.7, 20, "INRA 2018 FE5010."),
  fRow("FE6010", "Ensilage de céréales immatures (triticale)", "forage", 32, 0.89, 0.88, 72, 75, 1.00, 25.0, 50.0, 29.0, 16.0, 1.50, 2.46, 110, 22, 3.5, 2.7, 17, "INRA 2018 FE6010."),

  // ===== FOINS & PAILLES (INRA 2018) =====
  fRow("FH1020", "Foin de prairie naturelle (2ème coupe)", "forage", 86, 0.74, 0.67, 75, 68, 1.15, 28.0, 55.0, 31.0, 1.0, 1.25, 2.12, 120, 19, 6.2, 2.8, 46, "INRA 2018 FH1020 (regain)."),
  fRow("FH2010", "Foin de ray-grass anglais (1ère coupe)", "forage", 86, 0.74, 0.67, 70, 65, 1.15, 29.0, 57.0, 32.0, 1.0, 1.25, 2.10, 110, 17, 5.2, 2.7, 45, "INRA 2018 FH2010."),
  fRow("FH3010", "Foin de luzerne (bouton floral)", "forage", 88, 0.74, 0.65, 130, 75, 1.25, 26.0, 42.0, 31.0, 1.5, 1.25, 2.08, 190, 48, 17.0, 2.6, 68, "INRA 2018 FH3010 — riche Ca/PDIN."),
  fRow("FH3020", "Foin de luzerne (début floraison)", "forage", 88, 0.70, 0.62, 115, 72, 1.30, 28.5, 45.0, 34.0, 1.5, 1.18, 1.98, 175, 42, 15.5, 2.4, 62, "INRA 2018 FH3020."),
  fRow("FH4010", "Foin de dactyle (1er cycle)", "forage", 86, 0.70, 0.62, 72, 65, 1.25, 31.0, 59.0, 34.0, 0.5, 1.18, 2.00, 110, 16, 4.5, 2.5, 42, "INRA 2018 FH4010."),
  fRow("FH5010", "Foin de trèfle violet", "forage", 86, 0.74, 0.66, 118, 74, 1.20, 26.0, 46.0, 31.0, 1.5, 1.25, 2.08, 175, 40, 14.0, 2.3, 60, "INRA 2018 FH5010."),
  fRow("FH6010", "Foin de fétuque", "forage", 86, 0.72, 0.65, 68, 63, 1.20, 30.0, 58.0, 33.0, 0.5, 1.22, 2.04, 108, 15, 4.6, 2.4, 42, "INRA 2018 FH6010."),
  fRow("FH7020", "Paille d'orge", "forage", 88.0, 0.46, 0.35, 25, 38, 1.80, 42.0, 79.8, 50.4, 0.0, 0.78, 1.45, 38, 7, 3.5, 1.0, 24, "INRA 2018 officiel FP0060 (UFL 0.46, UFV 0.35, UEL 1.60, UEB 1.80, UEM 2.47).", { uel: 1.60, ueb: 1.80, uem: 2.47, eePct: 1.5 }),
  fRow("FH7030", "Paille de triticale", "forage", 88, 0.42, 0.34, 24, 36, 1.58, 40.0, 77.0, 48.0, 1.0, 0.76, 1.42, 48, 5, 3.1, 0.9, 23, "INRA 2018 FH7030."),
  fRow("PAJA_SOSA", "Paille traitée à la soude", "forage", 91.8, 0.63, 0.57, 25, 58, 1.35, 40.4, 76.5, 48.4, 0.8, 1.16, 1.90, 39, 19, 3.1, 1.0, 38, "FEDNA 2019 Paja tratada con sosa (conv. MS 91.8%).", { naG: 19.2, kG: 18.5, clG: 4.2, sG: 1.4 }),
  fRow("PAJA_LENT", "Paille de lentille", "forage", 90.0, 0.50, 0.40, 41, 61, 1.45, 47.8, 66.7, 50.0, 0.0, 0.89, 1.49, 67, 27, 30.0, 0.8, 30, "FEDNA 2019 Paja de lenteja (conv. MS 90%)."),
  fRow("DZ_FOIN_AVOINE", "Foin d'avoine", "forage", 87.0, 0.66, 0.58, 58, 64, 1.25, 32.0, 60.0, 37.0, 2.0, 1.12, 1.92, 92, 20, 4.0, 2.2, 42, "Réf. Feedipedia / INRA Méditerranée — analyse labo recommandée selon stade de fauche.", { uel: 1.15, ueb: 1.25, uem: 1.35 }),
  fRow("FP0040", "Paille de blé traitée (urée / ammoniac)", "forage", 88.0, 0.61, 0.51, 62, 67, 1.30, 41.9, 76.6, 50.4, 0.0, 1.08, 1.80, 100, 21, 3.5, 1.0, 32, "INRA 2018 officiel FP0040 (UFL 0.61, UFV 0.51, PDI 67, UEL 1.15, UEB 1.30, UEM 1.70).", { uel: 1.15, ueb: 1.30, uem: 1.70, eePct: 1.5 }),

  // ===== ENRUBANNAGES (INRA 2018) =====
  fRow("FW1010", "Enrubannage d'herbe (feuillu)", "forage", 45, 0.90, 0.84, 100, 80, 1.02, 24.0, 48.0, 27.0, 0, 1.51, 2.48, 140, 22, 5.2, 3.0, 32, "INRA 2018 FW1010."),
  fRow("FW1020", "Enrubannage d'herbe (épiaison)", "forage", 45, 0.84, 0.77, 88, 73, 1.08, 27.0, 54.0, 30.0, 0, 1.41, 2.32, 120, 20, 4.8, 2.7, 30, "INRA 2018 FW1020."),
  fRow("FW2010", "Enrubannage de luzerne (bouton)", "forage", 45, 0.80, 0.72, 140, 82, 1.12, 25.0, 41.0, 30.0, 1.0, 1.35, 2.22, 210, 55, 16.5, 2.5, 40, "INRA 2018 FW2010."),
  fRow("FW2020", "Enrubannage de trèfle violet", "forage", 45, 0.84, 0.77, 122, 80, 1.08, 23.0, 42.0, 28.0, 1.5, 1.41, 2.32, 185, 42, 14.0, 2.4, 38, "INRA 2018 FW2020."),
  fRow("FW3010", "Enrubannage ray-grass hybride", "forage", 45, 0.88, 0.82, 95, 77, 1.04, 25.0, 50.0, 28.0, 0, 1.48, 2.42, 132, 20, 5.0, 2.9, 32, "INRA 2018 FW3010."),

  // ===== CÉRÉALES & SOUS-PRODUITS (vérifiés INRA 2018 officiel Quae + PDIN/PDIE 2007/2010) =====
  fRow("CC2010", "Blé grain tendre", "concentrate", 86.9, 1.19, 1.21, 81, 102, 0, 2.8, 14.9, 3.8, 69.1, 2.03, 3.14, 126, 28, 0.7, 3.5, 60, "INRA 2018 officiel CC0150 (UFL 1.19, UFV 1.21, PDI 89, PDIA 28, BPR -13, Amidon 69.1%)."),
  fRow("CC4010", "Avoine grain", "concentrate", 87.6, 0.99, 0.95, 69, 69, 0, 13.3, 36.1, 16.5, 41.9, 1.75, 2.75, 108, 20, 1.1, 3.6, 50, "INRA 2018 officiel CC0070 (UFL 0.99, UFV 0.95, PDI 73, PDIA 20, BPR -14, Amidon 41.9%)."),
  fRow("CC5010", "Triticale grain", "concentrate", 86.8, 1.17, 1.19, 72, 96, 0, 2.9, 15.0, 3.8, 67.8, 2.02, 3.12, 115, 24, 0.7, 3.9, 56, "INRA 2018 officiel CC0130 (UFL 1.17, UFV 1.19, PDI 85, PDIA 24, BPR -21, Amidon 67.8%)."),
  fRow("CC6010", "Sorgho grain", "concentrate", 87.9, 1.21, 1.23, 78, 100, 0, 2.8, 11.0, 4.5, 73.6, 2.07, 3.18, 105, 47, 0.3, 3.5, 55, "INRA 2018 officiel CC0120 (UFL 1.21, UFV 1.23, PDI 97, PDIA 47, BPR -48, Amidon 73.6%)."),
  fRow("CC7010", "Seigle grain", "concentrate", 86.7, 1.19, 1.21, 67, 97, 0, 2.3, 14.8, 3.3, 62.0, 2.02, 3.13, 97, 20, 0.7, 3.4, 54, "INRA 2018 officiel CC0110 (UFL 1.19, UFV 1.21, PDI 81, PDIA 20, BPR -34, Amidon 62.0%)."),
  fRow("CC9010", "Pulpe de betterave déshydratée (PBS)", "byproduct", 88.8, 1.04, 1.03, 42, 68, 0, 19.4, 47.1, 23.8, 0.9, 1.89, 2.95, 89, 33, 14.5, 1.0, 48, "INRA 2018 officiel CP0010 (UFL 1.04, UFV 1.03, PDI 92, PDIA 33, BPR -57, Ca 14.5)."),
  fRow("CC9020", "Pulpe de betterave surpressée", "byproduct", 24.3, 1.01, 1.01, 40, 65, 0, 20.8, 49.5, 24.8, 0.5, 1.82, 2.85, 87, 29, 14.3, 1.0, 14, "INRA 2018 officiel CP0020 (UFL 1.01, UFV 1.01, PDI 88, PDIA 29, Ca 14.3)."),
  fRow("CC0100", "Mélasse de betterave", "byproduct", 75.5, 0.95, 0.95, 35, 48, 0, 0.0, 0.0, 0.0, 0.0, 1.66, 2.62, 142, 10, 1.2, 0.3, 42, "INRA 2018 officiel CP0170 (UFL 0.95, UFV 0.95, PDI 70, BPR +25)."),
  fRow("CC0110", "Mélasse de canne", "byproduct", 72.3, 0.79, 0.76, 30, 43, 0, 0.0, 0.0, 0.0, 0.0, 1.74, 2.73, 58, 2, 9.1, 0.7, 40, "INRA 2018 officiel CP0180 (UFL 0.79, UFV 0.76, PDI 58, BPR -48)."),
  fRow("CC0130", "Drêches de maïs (DDGS)", "byproduct", 89.6, 1.37, 1.38, 218, 182, 0, 7.9, 35.6, 10.5, 5.2, 2.06, 3.19, 303, 118, 1.3, 8.5, 72, "INRA 2018 officiel CS0220 (UFL 1.37, UFV 1.38, PDI 172, PDIA 118, BPR +74)."),
  fRow("CC0140", "Corn gluten feed (CGF 20%)", "byproduct", 87.8, 1.04, 1.02, 144, 115, 0, 9.0, 39.9, 10.6, 20.5, 1.97, 3.06, 215, 53, 1.6, 9.8, 58, "INRA 2018 officiel CS0180 (UFL 1.04, UFV 1.02, PDI 107, PDIA 53, BPR +54)."),
  fRow("CC0150", "Corn gluten meal (CGM 60%)", "concentrate", 90.9, 1.62, 1.68, 562, 514, 0, 1.5, 3.9, 1.4, 17.3, 2.24, 3.43, 676, 423, 0.3, 4.3, 185, "INRA 2018 officiel CS0190 (UFL 1.62, UFV 1.68, PDI 470, PDIA 423, BPR +118)."),
  fRow("CC0160", "Betterave fourragère", "forage", 16.0, 0.99, 0.98, 18, 32, 0.35, 6.0, 14.0, 7.0, 0.0, 1.75, 2.75, 70, 6, 3.0, 1.8, 12, "INRA 2018 CC0160 — riche en sucres."),
  fRow("FEDNA_CITR", "Pulpe d'agrumes déshydratée", "byproduct", 90.2, 1.12, 1.13, 48, 95, 0, 14.0, 21.6, 15.9, 1.6, 1.90, 2.96, 69, 22, 16.9, 1.0, 46, "INRA 2018 officiel CP0120 (UFL 1.12, UFV 1.13, PDI 83, Ca 16.9)."),
  fRow("FEDNA_SOJH", "Coques de soja", "byproduct", 88.8, 1.08, 1.07, 84, 109, 0, 39.1, 65.2, 46.4, 5.7, 1.77, 2.78, 129, 38, 5.6, 1.7, 45, "INRA 2018 officiel CP0280 (UFL 1.08, UFV 1.07, PDI 95, PDIA 38)."),
  fRow("FEDNA_ORUJ", "Grignon d'olive épuisé (<5% huile)", "byproduct", 89.3, 0.22, 0.11, 54, 40, 0, 40.2, 70.2, 54.5, 0.0, 0.51, 0.88, 116, 27, 8.6, 1.1, 16, "INRA 2018 officiel CX0140 (UFL 0.22, UFV 0.11, PDI 60, PDIA 27)."),
  fRow("FEDNA_OLIV", "Feuilles d'olivier sèches", "forage", 91.3, 0.35, 0.26, 42, 45, 1.30, 21.1, 47.1, 33.7, 0.0, 0.65, 1.10, 92, 26, 12.0, 1.0, 18, "FEDNA 2019 Hoja de olivo (conv. MS 91.3%)."),
  fRow("CS0120", "Remoulage de blé tendre", "byproduct", 87.9, 1.04, 1.00, 115, 99, 0, 7.9, 35.1, 10.2, 32.5, 1.86, 2.90, 179, 39, 1.3, 9.4, 42, "INRA 2018 officiel CS0120 (UFL 1.04, UFV 1.00, PDI 93, PDIA 39, BPR +35, Amidon 32.5%).", { eePct: 3.6 }),
  fRow("DZ_DRECHES_HUM", "Drêches de brasserie humides", "byproduct", 25.0, 0.83, 0.74, 194, 171, 0, 15.6, 57.0, 22.0, 6.4, 1.89, 2.95, 263, 121, 2.5, 5.9, 14, "INRA 2018 officiel CS0340 (base MS) à 25% MS — distribution rapide / ensilage.", { eePct: 3.9 }),
  fRow("DZ_DATTES", "Rebuts de dattes (entières / écarts de tri)", "byproduct", 84.0, 1.05, 1.03, 22, 58, 0, 6.0, 14.0, 9.0, 0.0, 1.85, 2.88, 35, 10, 1.5, 0.9, 35, "Réf. Feedipedia / ENSA Alger — sucres ~70% MS, pauvre en azote (associer urée/tourteau).", { sugarsPct: 70.0, eePct: 1.0 }),

  // ===== PROTÉINES VÉGÉTALES (vérifiés INRA 2018 officiel Quae + PDIN/PDIE 2007/2010) =====
  fRow("CP1010", "Tourteau de soja 46%", "concentrate", 87.7, 1.26, 1.28, 360, 253, 0, 7.1, 14.8, 8.8, 6.8, 2.04, 3.15, 496, 163, 3.9, 7.1, 105, "INRA 2018 officiel CX0230 (UFL 1.26, UFV 1.28, PDI 218, PDIA 163, BPR +224)."),
  fRow("CP3010", "Tourteau de tournesol non décortiqué", "concentrate", 88.9, 0.64, 0.53, 201, 105, 0, 29.6, 47.1, 33.8, 3.8, 1.36, 2.20, 307, 62, 4.3, 10.9, 68, "INRA 2018 officiel CX0300 (UFL 0.64, UFV 0.53, PDI 106, PDIA 62, BPR +150)."),
  fRow("CP3020", "Tourteau de tournesol décortiqué", "concentrate", 90.5, 0.86, 0.79, 245, 128, 0, 19.7, 34.9, 23.3, 3.6, 1.50, 2.39, 405, 87, 4.4, 11.5, 78, "INRA 2018 officiel CX0290 (UFL 0.86, UFV 0.79, PDI 137, PDIA 87, BPR +216)."),
  fRow("CP4010", "Tourteau de lin (<5% huile)", "concentrate", 87.8, 1.03, 0.99, 281, 192, 0, 11.1, 24.8, 15.5, 9.4, 1.69, 2.67, 366, 135, 4.5, 9.7, 110, "INRA 2018 officiel CX0120 (UFL 1.03, UFV 0.99, PDI 185, PDIA 135, BPR +115)."),
  fRow("CP5010", "Pois protéagineux", "concentrate", 87.2, 1.25, 1.28, 150, 97, 0, 6.4, 14.5, 7.2, 51.3, 2.04, 3.15, 233, 40, 1.2, 4.4, 76, "INRA 2018 officiel CN0150 (UFL 1.25, UFV 1.28, PDI 99, PDIA 40, BPR +83)."),
  fRow("CP5020", "Féverole grain", "concentrate", 86.6, 1.26, 1.28, 198, 112, 0, 9.0, 15.5, 11.2, 44.2, 2.03, 3.15, 295, 54, 1.5, 5.5, 72, "INRA 2018 officiel CN0060 (UFL 1.26, UFV 1.28, PDI 112, PDIA 54, BPR +129)."),
  fRow("CP5030", "Lupin blanc doux", "concentrate", 88.1, 1.43, 1.47, 240, 120, 0, 13.7, 21.9, 16.5, 8.1, 2.12, 3.26, 380, 65, 3.0, 4.3, 86, "INRA 2018 officiel CN0130 (UFL 1.43, UFV 1.47, PDI 124, PDIA 65, BPR +201)."),
  fRow("CP6010", "Graine de soja toastée (full-fat)", "concentrate", 88.5, 1.53, 1.55, 269, 177, 0, 6.5, 13.9, 8.2, 5.8, 2.68, 3.99, 403, 120, 3.5, 6.0, 135, "INRA 2018 officiel CN0210 (UFL 1.53, UFV 1.55, PDI 171, PDIA 120, BPR +163)."),
  fRow("CP6020", "Graine de colza", "concentrate", 92.4, 2.02, 2.08, 161, 84, 0, 9.2, 20.0, 14.0, 3.9, 3.26, 4.73, 202, 37, 4.9, 7.2, 110, "INRA 2018 officiel CN0170 (UFL 2.02, UFV 2.08, PDI 86, PDIA 37, EE 45.2%)."),
  fRow("CP7010", "Tourteau de palmiste (<5% huile)", "byproduct", 90.6, 0.86, 0.79, 116, 124, 0, 20.6, 72.9, 43.9, 0.8, 1.69, 2.67, 161, 79, 3.1, 6.0, 48, "INRA 2018 officiel CX0180 (UFL 0.86, UFV 0.79, PDI 128, PDIA 79)."),
  fRow("CP7020", "Tourteau de coprah (<5% huile)", "byproduct", 90.6, 0.97, 0.93, 169, 159, 0, 13.6, 53.6, 27.5, 0.3, 1.88, 2.94, 233, 99, 1.0, 5.8, 55, "INRA 2018 officiel CX0020 (UFL 0.97, UFV 0.93, PDI 150, PDIA 99)."),
  fRow("CP8010", "Levure de bière déshydratée", "concentrate", 91.8, 1.07, 1.03, 285, 220, 0, 2.6, 7.1, 3.8, 5.4, 1.90, 2.95, 501, 95, 2.4, 14.3, 195, "FEDNA 2019 Levadura cerveza + réf. INRA (vit. B)."),

  // ===== CONCENTRÉS, RACINES & TAMPONS (vérifiés INRA 2018 officiel Quae) =====
  fRow("CR1010", "Pomme de terre fraîche", "concentrate", 22, 1.12, 1.10, 65, 72, 0, 2.7, 7.9, 3.3, 68.5, 1.81, 2.83, 100, 28, 0.7, 2.2, 20, "INRA 2018 CR1010 (cuite de préférence)."),
  fRow("CR2010", "Betterave sucrière fraîche", "forage", 20, 0.97, 0.96, 15, 28, 0.32, 6.0, 13.0, 7.0, 0.0, 1.65, 2.60, 55, 5, 2.5, 1.4, 15, "INRA 2018 CR2010 — riche en sucres."),
  fRow("CR3010", "Caroube (farine de gousse)", "byproduct", 85.2, 0.83, 0.78, 30, 55, 0, 10.3, 33.4, 32.5, 1.6, 1.51, 2.41, 50, 13, 5.1, 0.9, 44, "INRA 2018 officiel CP0250 (UFL 0.83, UFV 0.78, PDI 68, PDIA 13, BPR -71)."),
  fRow("CR4010", "Pulpe de pomme déshydratée", "byproduct", 91.0, 0.73, 0.64, 35, 52, 0, 33.7, 60.5, 52.4, 8.5, 1.39, 2.23, 80, 22, 1.0, 1.4, 40, "INRA 2018 officiel CP0110 (UFL 0.73, UFV 0.64, PDI 70, PDIA 22)."),
  fRow("CR5010", "Manioc (amidon 66-70%)", "concentrate", 87.7, 1.07, 1.08, 20, 75, 0, 4.3, 8.9, 6.0, 77.9, 1.83, 2.86, 29, 11, 1.8, 1.1, 56, "INRA 2018 officiel CP0030 (UFL 1.07, UFV 1.08, PDI 67, PDIA 11, Amidon 77.9%)."),
  fRow("CR6010", "Huile de palme / savon Ca (mat. grasse)", "concentrate", 99, 3.10, 3.05, 0, 0, 0, 0, 0, 0, 0, 4.94, 6.90, 0, 0, 0, 0, 260, "INRA 2018 / FEDNA 2019 — limiter lipides totaux < 5–6% MS.", { defaultMaxAsFedKg: 0.4, eePct: 99 }),
  fRow("CR6020", "Huile de soja", "concentrate", 99, 3.15, 3.10, 0, 0, 0, 0, 0, 0, 0, 4.96, 6.95, 0, 0, 0, 0, 280, "INRA 2018 — acides gras insaturés.", { defaultMaxAsFedKg: 0.3, eePct: 99 }),
  fRow("CR6030", "Graine de coton entière", "concentrate", 92.0, 1.10, 1.02, 188, 112, 0, 27.6, 45.6, 35.4, 2.1, 2.07, 3.20, 220, 49, 1.6, 5.8, 95, "INRA 2018 officiel CN0040 (UFL 1.10, UFV 1.02, PDI 95, PDIA 49, EE 18.8%).", { eePct: 18.8 }),
  fRow("CR7010", "Bicarbonate de sodium (NaHCO₃)", "urea_additive", 99.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 140, "INRA 2018 CR7010 / FEDNA 2019 — tampon ruminal (100–200 g/VL/j).", { defaultMaxAsFedKg: 0.25, naG: 271 }),
  fRow("FEDNA_JABON", "Savon calcique d'huile de palme", "concentrate", 99, 2.91, 2.88, 0, 0, 0, 0, 0, 0, 0, 4.44, 6.23, 0, 0, 90, 0, 240, "FEDNA 2019 Jabón palma (EE 84%, Ca 9%, graisse protégée).", { defaultMaxAsFedKg: 0.5, eePct: 84 }),

  // ===== MINÉRAUX (INRA 2018 + FEDNA 2019) =====
  fRow("MN2010", "Phosphate bicalcique (DCP 18%)", "mineral_cmv", 98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 250, 177, 160, "INRA 2018 MN2010 / FEDNA 2019 — biodispo P ~85%.", { defaultMaxAsFedKg: 0.2 }),
  fRow("MN3010", "Phosphate monocalcique (MCP 22%)", "mineral_cmv", 98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 169, 227, 185, "INRA 2018 MN3010 / FEDNA 2019 — biodispo P ~90%.", { defaultMaxAsFedKg: 0.2 }),
  fRow("MN4010", "Chlorure de sodium (Sel NaCl)", "mineral_cmv", 99.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, "INRA 2018 MN4010 / FEDNA 2019 — Na 39.6%, Cl 59.4%.", { defaultMaxAsFedKg: 0.08, naG: 396, clG: 594 }),
  fRow("MN5010", "Oxyde de magnésium (MgO 56%)", "mineral_cmv", 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 57.5, 0, 140, "INRA 2018 MN5010 — prévention hypomagnésémie.", { defaultMaxAsFedKg: 0.08 }),
  fRow("MN8010", "Bicarbonate de potassium (KHCO₃)", "mineral_cmv", 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 260, "INRA 2018 MN8010 — K=39%, correcteur alcalin BACA.", { defaultMaxAsFedKg: 0.2, kG: 390 }),

  // ===== CMV (INRA 2018) =====
  fRow("CM1010", "CMV vaches laitières standard (VL1)", "mineral_cmv", 95, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 150, 80, 190, "INRA 2018 CM1010 — 100–150 g/VL/j.", { defaultMaxAsFedKg: 0.3 }),
  fRow("CM2010", "CMV vaches allaitantes (VA1)", "mineral_cmv", 95, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 180, 90, 175, "INRA 2018 CM2010 — 80–120 g/VA/j.", { defaultMaxAsFedKg: 0.25 }),
  fRow("CM3010", "CMV génisses (GEN1)", "mineral_cmv", 95, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 200, 100, 170, "INRA 2018 CM3010 — 60–100 g/j.", { defaultMaxAsFedKg: 0.2 }),
  fRow("CM4010", "CMV période sèche (tarissement)", "mineral_cmv", 95, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 120, 60, 210, "INRA 2018 CM4010 — ration BACA.", { defaultMaxAsFedKg: 0.25 }),
  fRow("CM5010", "CMV ovins / caprins", "mineral_cmv", 95, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 160, 70, 195, "INRA 2018 CM5010 — 10–20 g/j.", { defaultMaxAsFedKg: 0.05 }),

  // ===== VITAMINES & ADDITIFS (INRA 2018) =====
  fRow("VT1010", "Vitamine A (1M UI/g)", "urea_additive", 98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 800, "INRA 2018 VT1010 — 80–100k UI/VL/j.", { defaultMaxAsFedKg: 0.02 }),
  fRow("VT3010", "Vitamine E (50%)", "urea_additive", 98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1200, "INRA 2018 VT3010 — 500–2000 mg/VL/j.", { defaultMaxAsFedKg: 0.02 }),
  fRow("VT4010", "Niacine (vit. B3 99%)", "urea_additive", 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1500, "INRA 2018 VT4010 — 6–12 g/VL/j (prévention cétose).", { defaultMaxAsFedKg: 0.02 }),
  fRow("VT5010", "Biotine (2%)", "urea_additive", 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1800, "INRA 2018 VT5010 — 20 mg/VL/j (qualité onglons).", { defaultMaxAsFedKg: 0.01 }),
  fRow("AD1010", "Levure vivante (S. cerevisiae)", "urea_additive", 93, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 950, "INRA 2018 AD1010 — stimulant ruminal 5–10 g/j.", { defaultMaxAsFedKg: 0.02 }),
  fRow("AD2010", "Tampon NaHCO₃ 60% + MgO 40%", "urea_additive", 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 180, "INRA 2018 AD2010 — régulation pH rumen 200 g/VL/j.", { defaultMaxAsFedKg: 0.25, naG: 162 }),
  fRow("AD3010", "Méthionine protégée", "urea_additive", 98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2800, "INRA 2018 AD3010 — AADI 10–15 g/VL/j.", { defaultMaxAsFedKg: 0.03 }),
  fRow("AD4010", "Lysine protégée", "urea_additive", 98, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2600, "INRA 2018 AD4010 — AADI 10–20 g/VL/j.", { defaultMaxAsFedKg: 0.03 }),

  // ===== ADDITIFS SARL ADICALES (À vérifier / corriger avec fiches techniques fournisseurs) =====
  fRow(
    "ADIC_MICOTEC", "MICOTEC", "urea_additive", 92.8, 0.02, 0.02, 0, 0, 0, 0, 0, 0, 0,
    0.02, 0.04, 0, 0, 29.7, 0, 0,
    "SARL ADICALES — Additif Composé 1 (Bentonite calcique 56,9%, Sépiolite 15%, Terre de diatomée 15%, Formiate de Ca 6,5%, Propionate de Ca 4,5%, Bêta-glucane 2%, Oxitec 0,1%). Estimé / 1 000 kg — à confirmer.",
    { uel: 0, ueb: 0, uem: 0, naG: 0, kG: 0, clG: 0, sG: 0, defaultMaxAsFedKg: 0.1, verificationStatus: "pending" }
  ),
  fRow(
    "ADIC_RUMITOX", "RUMITOX", "urea_additive", 95.7, 0.22, 0.21, 47, 39, 0, 0.5, 1.5, 0.8, 0,
    0.35, 0.55, 68, 12, 13.2, 2.1, 420,
    "SARL ADICALES — Additif Composé 2 (NaCl 26,5%, Bentonite calcique 22%, Acide malique 15%, Levure 15%, Sépiolite 7%, Terre de diatomée 6%, Propionate Ca 2,55%, Formiate Ca 2,4%, Silice 2%, Bêta-glucane 1,5%, Oxitec 0,05%). BACA estimé +44 mEq/kg MS.",
    { uel: 0, ueb: 0, uem: 0, naG: 104.45, kG: 2.70, clG: 161.01, sG: 0.45, defaultMaxAsFedKg: 0.15, verificationStatus: "pending" }
  ),
  fRow(
    "ADIC_SALMOTEC", "SALMOTEC", "urea_additive", 95.6, 0.08, 0.08, 600, 0, 0, 0, 0, 0, 0,
    0.13, 0.20, 950, 0, 0, 0, 0,
    "SARL ADICALES — Additif Composé 3 (Formiate d'ammonium 59%, Sépiolite 27,4%, Propionate d'ammonium 13,6%). Estimé / 1 000 kg — à confirmer.",
    { uel: 0, ueb: 0, uem: 0, naG: 0, kG: 0, clG: 0, sG: 0, defaultMaxAsFedKg: 0.05, verificationStatus: "pending" }
  ),
  fRow(
    "ADIC_MICAVIAR", "MICAVIAR PLUS", "urea_additive", 94.5, 0.38, 0.36, 175, 0, 0, 0, 0, 0, 0,
    0.60, 0.95, 277, 0, 0, 0, 0,
    "SARL ADICALES — Additif Composé 4 (Bentonite calcique 35,4%, Esters AG mono/tributyrine 21,2%, Formiate NH₄ 17%, Sépiolite 10%, Terre de diatomée 10%, Propionate NH₄ 4,3%, Bêta-glucane 2%, Oxitec 0,1%). Estimé / 1 000 kg — à confirmer.",
    { uel: 0, ueb: 0, uem: 0, naG: 0, kG: 0, clG: 0, sG: 0, defaultMaxAsFedKg: 0.1, verificationStatus: "pending" }
  ),
  fRow(
    "ADIC_CALCITEC", "CALCITEC", "urea_additive", 97.5, 0, 0, 10, 8, 0, 0, 0, 0, 0,
    0, 0, 15, 0, 270.1, 0, 0,
    "SARL ADICALES — CALCITEC (Ca 270,1 g/kg, BACA cible −294 mEq/kg MS). Cl estimé depuis BACA cible — à confirmer selon fiche technique fournisseur (Na/K/Cl/S).",
    { uel: 0, ueb: 0, uem: 0, naG: 0, kG: 0, clG: 10.43, sG: 0, defaultMaxAsFedKg: 0.25, verificationStatus: "pending" }
  ),
  fRow(
    "ADIC_BETEC", "BETEC", "urea_additive", 98.7, 0.03, 0.03, 35, 0, 0, 0, 0, 0, 0,
    0.05, 0.08, 56, 0, 0, 0, 0,
    "SARL ADICALES — BETEC (BACA cible −620 mEq/kg MS). Cl estimé depuis BACA cible — à confirmer selon fiche technique fournisseur (Na/K/Cl/S).",
    { uel: 0, ueb: 0, uem: 0, naG: 0, kG: 0, clG: 21.99, sG: 0, defaultMaxAsFedKg: 0.05, verificationStatus: "pending" }
  ),
];

export const FULL_INGREDIENTS_CATALOG: IngredientItem[] = [
  ...CORE_INGREDIENTS,
  ...EXTENDED_CATALOG,
];
