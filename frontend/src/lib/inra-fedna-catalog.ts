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
  "ENS_MAIS",
  "FOIN_GRAM",
  "PAILLE",
  "MAIS_GR",
  "SON_BLE",
  "TT_COLZA",
  "TT_SOJA",
  "CMV_18_6",
  "CARB_CA",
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
    priceDzdKg,
    verificationStatus: "pending",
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
    "ENS_MAIS", "Ensilage de maïs (standard)", "forage", 32, 0.93, 0.92, 48, 68, 0.98,
    19.0, 41.0, 23.0, 31.0, 1.56, 2.55, 85, 13, 2.2, 2.0, 18,
    "INRA 2018 FE1020 (MS 32%, UFL 0.93, UFV 0.92, PDIN 48, PDIE 68, PDIA 13) + fibres/Ca-P totaux réf. INRA.",
    { uel: 0.96, ueb: 0.98, uem: 1.05, eePct: 3.1, sugarsPct: 1.5, naG: 0.2, kG: 11.5, clG: 2.5, sG: 1.3 }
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
    "LUZ_DESH", "Luzerne déshydratée 17.5%", "forage", 90.5, 0.76, 0.69, 120, 85, 0.95,
    26.9, 41.9, 31.8, 0.0, 1.35, 2.19, 193, 38, 18.2, 2.4, 72,
    "FEDNA 2019 Alfalfa 17.5% (conv. MS 90.5%) + INRA 2018 (FH3010 indicatif).",
    { uel: 0.90, ueb: 0.95, uem: 0.95, eePct: 1.9, sugarsPct: 11.9, naG: 0.9, kG: 19.3, clG: 0.3, sG: 2.7 }
  ),
  fRow(
    "PAILLE", "Paille de blé / céréales", "forage", 88, 0.41, 0.33, 22, 35, 1.60,
    38.3, 77.8, 50.0, 1.7, 0.83, 1.38, 45, 5, 3.0, 0.9, 22,
    "INRA 2018 FH7010 (UFL 0.41, PDIN 22, PDIE 35) + FEDNA 2019 Paja de cereales (conv. MS).",
    { uel: 1.55, ueb: 1.60, uem: 1.85, eePct: 1.0, sugarsPct: 0.0, naG: 0.7, kG: 10.9, clG: 4.4, sG: 1.5 }
  ),
  fRow(
    "MAIS_GR", "Maïs grain", "concentrate", 86.4, 1.18, 1.17, 58, 90, 0,
    2.4, 10.4, 3.2, 73.8, 2.14, 3.29, 85, 46, 0.3, 2.9, 58,
    "INRA 2018 CC1010 (UFL 1.18, UFV 1.17, PDIN 58, PDIE 90, PDIA 30) + FEDNA 2019 Maíz nacional (conv. MS).",
    { eePct: 3.8, sugarsPct: 2.0, naG: 0.1, kG: 3.4, clG: 0.6, sG: 1.5 }
  ),
  fRow(
    "ORGE", "Orge grain", "concentrate", 89.9, 1.17, 1.14, 80, 85, 0,
    5.2, 20.1, 6.1, 57.7, 1.94, 3.01, 126, 31, 0.7, 3.6, 52,
    "INRA 2018 CC3010 (UFL 1.17, PDIN 80, PDIE 85) + FEDNA 2019 Cebada 2C 11.3 PB (conv. MS).",
    { eePct: 1.9, sugarsPct: 1.8, naG: 0.2, kG: 4.4, clG: 1.3, sG: 1.7 }
  ),
  fRow(
    "SON_BLE", "Son de blé", "byproduct", 87.4, 0.88, 0.84, 115, 88, 0,
    12.7, 46.1, 15.3, 17.2, 1.73, 2.72, 176, 40, 1.6, 11.4, 38,
    "INRA 2018 CC8010 (UFL 0.88, PDIN 115, PDIE 88) + FEDNA 2019 Salvado trigo 15% alm. (conv. MS).",
    { eePct: 3.8, sugarsPct: 6.6, naG: 0.3, kG: 13.5, clG: 0.9, sG: 2.3 }
  ),
  fRow(
    "DRECHES", "Drêches de brasserie déshydratées", "byproduct", 91.5, 0.90, 0.84, 200, 145, 0,
    15.3, 53.4, 22.4, 5.5, 1.89, 2.95, 266, 139, 3.3, 4.8, 62,
    "INRA 2018 CC0120 (UFL 0.90, PDIN 200, PDIE 145) + FEDNA 2019 Bagazo cerveza (conv. MS).",
    { eePct: 7.9, sugarsPct: 0.9, naG: 0.5, kG: 4.2, clG: 1.1, sG: 2.8 }
  ),
  fRow(
    "TT_SOJA", "Tourteau de soja 48%", "concentrate", 88.2, 1.27, 1.22, 340, 255, 0,
    4.4, 9.3, 5.1, 0.6, 2.06, 3.19, 550, 203, 3.7, 7.7, 115,
    "INRA 2018 CP1020 (UFL 1.27, PDIN 340, PDIE 255) + FEDNA 2019 Soja 48.5 (conv. MS).",
    { eePct: 1.9, sugarsPct: 7.6, naG: 0.3, kG: 23.2, clG: 0.6, sG: 4.8 }
  ),
  fRow(
    "TT_COLZA", "Tourteau de colza 00 (36%)", "concentrate", 88.5, 1.11, 1.05, 270, 205, 0,
    13.3, 28.4, 21.5, 0.0, 1.63, 2.59, 407, 102, 7.9, 12.4, 88,
    "INRA 2018 CP2010 (UFL 1.11, PDIN 270, PDIE 205) + FEDNA 2019 Colza 00 36% (conv. MS).",
    { eePct: 2.5, sugarsPct: 9.0, naG: 0.6, kG: 14.4, clG: 0.9, sG: 6.8 }
  ),
  fRow(
    "UREE_ENC", "Urée alimentaire / encapsulée (46% N)", "urea_additive", 99, 0, 0, 1460, 0, 0,
    0, 0, 0, 0, 0, 0, 2875, 0, 0, 0, 220,
    "INRA 2018 CR7020 / FEDNA 2019 Urea (PB 2875, PDIN ~1460 g/kg MS). Max 50–100 g/j.",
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
  fRow("FH7020", "Paille d'orge", "forage", 88, 0.43, 0.35, 25, 38, 1.55, 39.0, 76.0, 47.0, 1.5, 0.78, 1.45, 50, 6, 3.3, 0.9, 24, "INRA 2018 FH7020."),
  fRow("FH7030", "Paille de triticale", "forage", 88, 0.42, 0.34, 24, 36, 1.58, 40.0, 77.0, 48.0, 1.0, 0.76, 1.42, 48, 5, 3.1, 0.9, 23, "INRA 2018 FH7030."),
  fRow("PAJA_SOSA", "Paille traitée à la soude", "forage", 91.8, 0.63, 0.57, 25, 58, 1.35, 40.4, 76.5, 48.4, 0.8, 1.16, 1.90, 39, 19, 3.1, 1.0, 38, "FEDNA 2019 Paja tratada con sosa (conv. MS 91.8%).", { naG: 19.2, kG: 18.5, clG: 4.2, sG: 1.4 }),
  fRow("PAJA_LENT", "Paille de lentille", "forage", 90.0, 0.50, 0.40, 41, 61, 1.45, 47.8, 66.7, 50.0, 0.0, 0.89, 1.49, 67, 27, 30.0, 0.8, 30, "FEDNA 2019 Paja de lenteja (conv. MS 90%)."),

  // ===== ENRUBANNAGES (INRA 2018) =====
  fRow("FW1010", "Enrubannage d'herbe (feuillu)", "forage", 45, 0.90, 0.84, 100, 80, 1.02, 24.0, 48.0, 27.0, 0, 1.51, 2.48, 140, 22, 5.2, 3.0, 32, "INRA 2018 FW1010."),
  fRow("FW1020", "Enrubannage d'herbe (épiaison)", "forage", 45, 0.84, 0.77, 88, 73, 1.08, 27.0, 54.0, 30.0, 0, 1.41, 2.32, 120, 20, 4.8, 2.7, 30, "INRA 2018 FW1020."),
  fRow("FW2010", "Enrubannage de luzerne (bouton)", "forage", 45, 0.80, 0.72, 140, 82, 1.12, 25.0, 41.0, 30.0, 1.0, 1.35, 2.22, 210, 55, 16.5, 2.5, 40, "INRA 2018 FW2010."),
  fRow("FW2020", "Enrubannage de trèfle violet", "forage", 45, 0.84, 0.77, 122, 80, 1.08, 23.0, 42.0, 28.0, 1.5, 1.41, 2.32, 185, 42, 14.0, 2.4, 38, "INRA 2018 FW2020."),
  fRow("FW3010", "Enrubannage ray-grass hybride", "forage", 45, 0.88, 0.82, 95, 77, 1.04, 25.0, 50.0, 28.0, 0, 1.48, 2.42, 132, 20, 5.0, 2.9, 32, "INRA 2018 FW3010."),

  // ===== CÉRÉALES & SOUS-PRODUITS (INRA 2018 + FEDNA 2019) =====
  fRow("CC2010", "Blé grain tendre", "concentrate", 89.1, 1.24, 1.23, 110, 99, 0, 2.7, 11.9, 3.5, 67.8, 2.03, 3.14, 126, 28, 0.6, 3.3, 60, "INRA 2018 CC2010 + FEDNA 2019 Trigo blando 11.2 (conv. MS)."),
  fRow("CC4010", "Avoine grain", "concentrate", 90.5, 1.03, 0.99, 70, 80, 0, 14.1, 34.1, 15.7, 39.9, 1.75, 2.75, 109, 20, 0.9, 3.6, 50, "INRA 2018 CC4010 + FEDNA 2019 Avena (conv. MS)."),
  fRow("CC5010", "Triticale grain", "concentrate", 89.5, 1.19, 1.18, 72, 96, 0, 2.6, 13.9, 3.7, 64.5, 2.02, 3.12, 120, 23, 0.6, 3.8, 56, "INRA 2018 CC5010 + FEDNA 2019 Triticale (conv. MS)."),
  fRow("CC6010", "Sorgho grain", "concentrate", 87.0, 1.16, 1.15, 65, 88, 0, 2.6, 10.1, 5.2, 73.8, 2.07, 3.18, 102, 52, 0.3, 3.2, 55, "INRA 2018 CC6010 + FEDNA 2019 Sorgo blanco (conv. MS)."),
  fRow("CC7010", "Seigle grain", "concentrate", 89.4, 1.17, 1.16, 72, 90, 0, 2.6, 15.2, 3.8, 61.9, 2.02, 3.13, 105, 20, 0.4, 3.4, 54, "INRA 2018 CC7010 + FEDNA 2019 Centeno (conv. MS)."),
  fRow("CC9010", "Pulpe de betterave déshydratée (PBS)", "byproduct", 89.3, 1.00, 0.92, 42, 68, 0, 21.5, 45.7, 26.3, 0.0, 1.89, 2.95, 96, 35, 9.4, 0.9, 48, "INRA 2018 CC9010 + FEDNA 2019 Pulpa remolacha 4% (conv. MS)."),
  fRow("CC9020", "Pulpe de betterave surpressée", "byproduct", 22.0, 0.99, 0.91, 40, 65, 0, 21.5, 46.0, 26.0, 0.0, 1.82, 2.85, 90, 11, 9.0, 0.9, 14, "INRA 2018 CC9020 (humide — conservation silo)."),
  fRow("CC0100", "Mélasse de betterave", "byproduct", 71.8, 0.77, 0.72, 35, 48, 0, 0.0, 0.0, 0.0, 0.0, 1.66, 2.62, 127, 0, 2.8, 0.4, 42, "INRA 2018 CC0100 + FEDNA 2019 Melaza remolacha (sucres 64% MS)."),
  fRow("CC0110", "Mélasse de canne", "byproduct", 72.6, 0.78, 0.74, 30, 43, 0, 0.0, 0.0, 0.0, 0.0, 1.74, 2.73, 59, 0, 10.6, 1.0, 40, "INRA 2018 CC0110 + FEDNA 2019 Melaza caña (sucres 65% MS)."),
  fRow("CC0130", "Drêches de maïs (DDGS)", "byproduct", 88.5, 1.07, 1.04, 200, 160, 0, 8.8, 37.5, 10.7, 7.7, 2.06, 3.19, 311, 124, 0.5, 9.5, 72, "INRA 2018 CC0130 + FEDNA 2019 DDGS maíz 7.5% EE (conv. MS)."),
  fRow("CC0140", "Corn gluten feed (CGF 20%)", "byproduct", 88.5, 0.96, 0.92, 185, 145, 0, 8.5, 35.7, 9.4, 16.9, 1.97, 3.06, 232, 56, 0.7, 11.0, 58, "INRA 2018 CC0140 + FEDNA 2019 Gluten feed 20.5% (conv. MS)."),
  fRow("CC0150", "Corn gluten meal (CGM 60%)", "concentrate", 89.6, 1.40, 1.38, 560, 420, 0, 1.9, 6.8, 2.7, 19.0, 2.24, 3.43, 670, 469, 0.3, 4.9, 185, "INRA 2018 CC0150 + FEDNA 2019 Gluten meal 60% (conv. MS)."),
  fRow("CC0160", "Betterave fourragère", "forage", 16.0, 0.99, 0.98, 18, 32, 0.35, 6.0, 14.0, 7.0, 0.0, 1.75, 2.75, 70, 6, 3.0, 1.8, 12, "INRA 2018 CC0160 — riche en sucres."),
  fRow("FEDNA_CITR", "Pulpe d'agrumes déshydratée", "byproduct", 87.7, 1.13, 1.13, 48, 95, 0, 13.0, 23.5, 21.1, 0.0, 1.90, 2.96, 70, 24, 20.5, 1.4, 46, "FEDNA 2019 Pulpa cítricos (conv. MS 87.7%, sucres 31% MS)."),
  fRow("FEDNA_SOJH", "Coques de soja (Cascarilla 12%)", "byproduct", 88.8, 1.00, 0.97, 84, 107, 0, 38.6, 64.3, 46.4, 0.0, 1.77, 2.78, 135, 43, 5.6, 1.7, 45, "FEDNA 2019 Cascarilla soja 12% PB (conv. MS 88.8%)."),
  fRow("FEDNA_ORUJ", "Grignon d'olive épuisé", "byproduct", 89.7, 0.27, 0.17, 54, 40, 0, 36.9, 66.2, 46.2, 0.0, 0.51, 0.88, 122, 30, 11.1, 2.2, 16, "FEDNA 2019 Orujo aceituna extractado (conv. MS 89.7%)."),
  fRow("FEDNA_OLIV", "Feuilles d'olivier sèches", "forage", 91.3, 0.35, 0.26, 42, 45, 1.30, 21.1, 47.1, 33.7, 0.0, 0.65, 1.10, 92, 26, 12.0, 1.0, 18, "FEDNA 2019 Hoja de olivo (conv. MS 91.3%)."),

  // ===== PROTÉINES VÉGÉTALES (INRA 2018 + FEDNA 2019) =====
  fRow("CP1010", "Tourteau de soja 44%", "concentrate", 87.9, 1.23, 1.18, 310, 240, 0, 6.7, 14.6, 8.2, 0.1, 2.04, 3.15, 501, 184, 3.3, 6.9, 105, "INRA 2018 CP1010 + FEDNA 2019 Soja 44 (conv. MS)."),
  fRow("CP3010", "Tourteau de tournesol 28%", "concentrate", 89.4, 0.80, 0.74, 195, 145, 0, 29.1, 43.6, 30.8, 2.0, 1.36, 2.20, 313, 72, 4.5, 10.1, 68, "INRA 2018 CP3010 + FEDNA 2019 Girasol 28 (conv. MS)."),
  fRow("CP3020", "Tourteau de tournesol décortiqué 36%", "concentrate", 90.4, 0.95, 0.88, 255, 185, 0, 20.1, 34.7, 25.3, 2.0, 1.50, 2.39, 398, 88, 4.4, 12.7, 78, "INRA 2018 CP3020 + FEDNA 2019 Girasol 36 (conv. MS)."),
  fRow("CP4010", "Tourteau de lin", "concentrate", 89.5, 1.06, 1.01, 250, 185, 0, 10.8, 25.3, 16.1, 0.0, 1.69, 2.67, 380, 143, 4.2, 9.1, 110, "INRA 2018 CP4010 + FEDNA 2019 Lino solvente (conv. MS)."),
  fRow("CP5010", "Pois protéagineux", "concentrate", 89.3, 1.20, 1.17, 162, 160, 0, 6.7, 13.5, 8.3, 47.6, 2.04, 3.15, 241, 24, 0.9, 4.5, 76, "INRA 2018 CP5010 + FEDNA 2019 Guisantes (conv. MS)."),
  fRow("CP5020", "Féverole grain", "concentrate", 88.3, 1.16, 1.13, 185, 165, 0, 9.3, 15.1, 11.1, 41.8, 2.03, 3.15, 300, 52, 1.6, 5.7, 72, "INRA 2018 CP5020 + FEDNA 2019 Haba caballar (conv. MS)."),
  fRow("CP5030", "Lupin blanc doux", "concentrate", 90.7, 1.27, 1.24, 255, 185, 0, 15.2, 27.7, 19.8, 1.4, 2.12, 3.26, 350, 54, 3.2, 3.9, 86, "INRA 2018 CP5030 + FEDNA 2019 Altramuz dulce (conv. MS)."),
  fRow("CP6010", "Graine de soja toastée (full-fat)", "concentrate", 90.8, 1.45, 1.43, 260, 230, 0, 5.5, 12.4, 7.5, 0.0, 2.68, 3.99, 407, 161, 3.1, 6.3, 135, "INRA 2018 CP6010 + FEDNA 2019 Haba soja tostada (ee 22% MS)."),
  fRow("CP6020", "Graine de colza", "concentrate", 91.2, 1.37, 1.35, 145, 130, 0, 10.2, 18.6, 13.9, 0.0, 3.26, 4.73, 208, 23, 4.4, 6.6, 110, "INRA 2018 CP6020 + FEDNA 2019 Semilla colza 00 (ee 44% MS)."),
  fRow("CP7010", "Tourteau de palmiste", "byproduct", 91.6, 0.84, 0.78, 135, 110, 0, 18.9, 64.2, 38.2, 0.0, 1.69, 2.67, 170, 93, 2.9, 5.9, 48, "INRA 2018 CP7010 + FEDNA 2019 Palmiste presión (conv. MS)."),
  fRow("CP7020", "Tourteau de coprah", "byproduct", 90.9, 1.00, 0.94, 160, 130, 0, 13.9, 51.3, 27.5, 1.0, 1.88, 2.94, 229, 125, 1.7, 5.9, 55, "INRA 2018 CP7020 + FEDNA 2019 Copra presión (conv. MS)."),
  fRow("CP8010", "Levure de bière déshydratée", "concentrate", 91.8, 1.07, 1.03, 285, 220, 0, 2.6, 7.1, 3.8, 5.4, 1.90, 2.95, 501, 95, 2.4, 14.3, 195, "INRA 2018 CP8010 + FEDNA 2019 Levadura cerveza (vit. B)."),

  // ===== CONCENTRÉS, RACINES & TAMPONS (INRA 2018) =====
  fRow("CR1010", "Pomme de terre fraîche", "concentrate", 22, 1.12, 1.10, 65, 72, 0, 2.7, 7.9, 3.3, 68.5, 1.81, 2.83, 100, 28, 0.7, 2.2, 20, "INRA 2018 CR1010 (cuite de préférence)."),
  fRow("CR2010", "Betterave sucrière fraîche", "forage", 20, 0.97, 0.96, 15, 28, 0.32, 6.0, 13.0, 7.0, 0.0, 1.65, 2.60, 55, 5, 2.5, 1.4, 15, "INRA 2018 CR2010 — riche en sucres."),
  fRow("CR3010", "Caroube (gousse)", "byproduct", 85.0, 0.90, 0.84, 30, 55, 0, 8.8, 41.2, 37.1, 1.2, 1.51, 2.41, 53, 14, 5.3, 1.3, 44, "INRA 2018 CR3010 + FEDNA 2019 Garrofa (sucres 41% MS)."),
  fRow("CR4010", "Pulpe de pomme déshydratée", "byproduct", 89.2, 0.87, 0.82, 35, 52, 0, 23.7, 52.5, 37.0, 0.0, 1.39, 2.23, 62, 20, 2.0, 1.3, 40, "INRA 2018 CR4010 + FEDNA 2019 Pulpa manzana."),
  fRow("CR5010", "Manioc (farine)", "concentrate", 88.2, 1.02, 1.01, 15, 30, 0, 5.4, 9.6, 7.0, 73.7, 1.83, 2.86, 27, 10, 2.8, 1.1, 56, "INRA 2018 CR5010 + FEDNA 2019 Mandioca 65."),
  fRow("CR6010", "Huile de palme / savon Ca (mat. grasse)", "concentrate", 99, 3.10, 3.05, 0, 0, 0, 0, 0, 0, 0, 4.94, 6.90, 0, 0, 0, 0, 260, "INRA 2018 CR6010 / FEDNA 2019 — limiter lipides totaux < 5–6% MS.", { defaultMaxAsFedKg: 0.4, eePct: 99 }),
  fRow("CR6020", "Huile de soja", "concentrate", 99, 3.15, 3.10, 0, 0, 0, 0, 0, 0, 0, 4.96, 6.95, 0, 0, 0, 0, 280, "INRA 2018 CR6020 — acides gras insaturés.", { defaultMaxAsFedKg: 0.3, eePct: 99 }),
  fRow("CR6030", "Graine de coton entière", "concentrate", 90.9, 1.30, 1.27, 165, 140, 0, 28.2, 43.8, 36.3, 0.0, 2.07, 3.20, 229, 51, 1.5, 6.4, 95, "INRA 2018 CR6030 + FEDNA 2019 Semilla algodón.", { eePct: 19.6 }),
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
];

export const FULL_INGREDIENTS_CATALOG: IngredientItem[] = [
  ...CORE_INGREDIENTS,
  ...EXTENDED_CATALOG,
];
