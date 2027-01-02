import { ConstraintSetting, IngredientItem, NutritionStandard } from "./types";

/**
 * Ordre d'affichage prioritaire imposé en haut de la liste des matières premières
 * (onglet Ration), suivi de tous les autres ingrédients actifs.
 */
export const PRIORITY_INGREDIENT_ORDER: string[] = [
  "ENS_MAIS",       // 1. Ensilage de maïs
  "FH3010",         // 2. Foin de luzerne (bouton floral)
  "PAILLE",         // 3. Paille de blé
  "DZ_FOIN_AVOINE", // 4. Foin d'avoine
  "SON_BLE",        // 5. Son de blé tendre
];

export interface IncorporationBound {
  min: number; // kg bruts / tête / jour
  max: number; // kg bruts / tête / jour
  source?: string;
}

/**
 * Taux d'incorporation min / max (kg bruts / tête / j — réf. vache laitière 600–650 kg)
 * différenciés selon les recommandations scientifiques :
 *  - INRA 2018 (Quae, pp. 163–164, 256) / Arvalis / INRAE
 *  - FEDNA 2019 (Fichas técnicas fundacionfedna.org)
 */
export const STANDARD_INCORPORATION_LIMITS: Record<
  NutritionStandard,
  Record<string, IncorporationBound>
> = {
  INRA: {
    // Fourrages
    ENS_MAIS: { min: 15, max: 32, source: "INRA 2018 — base maïs ensilage (jusqu'à ~11 kg MS)" },
    FE1010: { min: 0, max: 32, source: "INRA 2018 — ensilage maïs laiteux" },
    FE1030: { min: 0, max: 28, source: "INRA 2018 — ensilage maïs riche amidon" },
    FH3010: { min: 0, max: 8, source: "INRA 2018 — foin de luzerne (bouton floral)" },
    FH3020: { min: 0, max: 8, source: "INRA 2018 — foin de luzerne (début floraison)" },
    FOIN_GRAM: { min: 0, max: 8, source: "INRA 2018 — foin de graminées" },
    FOIN_VA: { min: 0, max: 8, source: "INRA 2018 — foin de vesce-avoine" },
    DZ_FOIN_AVOINE: { min: 0, max: 6, source: "INRA / Méditerranée — foin d'avoine" },
    PAILLE: { min: 0, max: 1.2, source: "INRA / Arvalis — max 0,5–1 kg MS chez VL" },
    FP0040: { min: 0, max: 4, source: "INRA 2018 — paille traitée urée/NH3" },
    LUZ_DESH: { min: 0, max: 4, source: "INRA 2018 — luzerne déshydratée" },
    DZ_BERSIM: { min: 0, max: 25, source: "INRA Méditerranée — bersim vert (14% MS)" },
    // Coproduits & fibres digestibles
    SON_BLE: { min: 0, max: 3.0, source: "INRA — max 2,5–3 kg bruts (Ca/P & lest)" },
    DRECHES: { min: 0, max: 4.5, source: "INRA — max 3–4 kg MS (drêches déshydratées)" },
    DZ_DRECHES_HUM: { min: 0, max: 15, source: "INRA — max 15 kg brut/j (drêches humides)" },
    CS0120: { min: 0, max: 5, source: "INRA — pulpe de betterave (3–5 kg MS)" },
    CS0210: { min: 0, max: 5, source: "INRA — pulpe d'agrumes" },
    CR4010: { min: 0, max: 4, source: "INRA — pulpe de pomme" },
    DZ_DATTES: { min: 0, max: 3, source: "INRA Méditerranée — écarts de dattes (sucres)" },
    CR3010: { min: 0, max: 2.5, source: "INRA — farine de caroube (tanins/sucres)" },
    MELASSE: { min: 0, max: 1.5, source: "INRA — max 0,5–1,5 kg (sucres solubles)" },
    // Céréales & concentrés énergétiques
    MAIS_GR: { min: 0, max: 6.5, source: "INRA — amidon lent (max 4–6 kg MS)" },
    ORGE: { min: 0, max: 4.5, source: "INRA — amidon rapide, risque acidose (3–4 kg MS)" },
    BLE: { min: 0, max: 3.5, source: "INRA — amidon très rapide (limité)" },
    AVOINE: { min: 0, max: 4.5, source: "INRA — avoine grain" },
    CR5010: { min: 0, max: 3.0, source: "INRA — manioc (amidon rapide)" },
    // Protéines végétales
    TT_SOJA: { min: 0, max: 4.5, source: "INRA — tourteau soja 48%" },
    CP1010: { min: 0, max: 4.5, source: "INRA — tourteau soja 46%" },
    TT_COLZA: { min: 0, max: 4.0, source: "INRA — max 3–4 kg MS (référence VL)" },
    CP3010: { min: 0, max: 3.0, source: "INRA — tournesol non décortiqué (2–3 kg MS)" },
    CP3020: { min: 0, max: 3.5, source: "INRA — tournesol décortiqué" },
    CP4010: { min: 0, max: 3.0, source: "INRA — tourteau de lin" },
    CP5010: { min: 0, max: 3.0, source: "INRA — pois (2–3 kg MS, amidon rapide)" },
    CP5020: { min: 0, max: 3.0, source: "INRA — féverole (2–3 kg MS)" },
    CP5030: { min: 0, max: 3.0, source: "INRA — lupin blanc" },
    CP6010: { min: 0, max: 2.0, source: "INRA — soja full-fat (lipides)" },
    CP6020: { min: 0, max: 1.5, source: "INRA — graine de colza (lipides)" },
    CR6030: { min: 0, max: 2.5, source: "INRA — graine de coton entière" },
    CP7010: { min: 0, max: 2.5, source: "INRA — tourteau de palmiste" },
    CP7020: { min: 0, max: 2.5, source: "INRA — tourteau de coprah" },
    // Matières grasses
    CR6010: { min: 0, max: 0.4, source: "INRA — lipides totaux < 5–6% MS" },
    CR6020: { min: 0, max: 0.3, source: "INRA — AG insaturés" },
    FEDNA_JABON: { min: 0, max: 0.5, source: "INRA / FEDNA — savon calcique" },
    // Azote non protéique, tampons & minéraux
    UREE_ENC: { min: 0, max: 0.12, source: "INRA — max 80–120 g/VL/j" },
    CARB_CA: { min: 0, max: 0.25, source: "INRA 2018 — CaCO3 correcteur Ca" },
    CR7010: { min: 0, max: 0.25, source: "INRA 2018 p. 256 — 5 à 20 g/kg MS (0–250 g/VL/j)" },
    AD2010: { min: 0, max: 0.25, source: "INRA 2018 — tampon NaHCO3 + MgO" },
    MN4010: { min: 0, max: 0.08, source: "INRA 2018 — sel NaCl" },
    MN2010: { min: 0, max: 0.2, source: "INRA 2018 — DCP 18%" },
    MN3010: { min: 0, max: 0.2, source: "INRA 2018 — MCP 22%" },
    MN5010: { min: 0, max: 0.08, source: "INRA 2018 — MgO 56%" },
    MN8010: { min: 0, max: 0.2, source: "INRA 2018 — KHCO3" },
    CMV_18_6: { min: 0.15, max: 0.3, source: "INRA 2018 — CMV VL" },
    CM1010: { min: 0.15, max: 0.3, source: "INRA 2018 — CMV VL1" },
  },
  FEDNA: {
    // Fourrages
    ENS_MAIS: { min: 12, max: 30, source: "FEDNA — base ensilado maíz" },
    FE1010: { min: 0, max: 30, source: "FEDNA — ensilado maíz lechoso" },
    FE1030: { min: 0, max: 26, source: "FEDNA — ensilado maíz alto almidón" },
    FH3010: { min: 0, max: 7, source: "FEDNA — heno de alfalfa (botón floral)" },
    FH3020: { min: 0, max: 7, source: "FEDNA — heno de alfalfa (inicio floración)" },
    FOIN_GRAM: { min: 0, max: 7, source: "FEDNA — heno de gramíneas" },
    FOIN_VA: { min: 0, max: 7, source: "FEDNA — heno de veza-avena" },
    DZ_FOIN_AVOINE: { min: 0, max: 5, source: "FEDNA — heno de avena" },
    PAILLE: { min: 0, max: 2.0, source: "FEDNA — paja de cereales ~10% MS max en VL" },
    FP0040: { min: 0, max: 3.5, source: "FEDNA — paja tratada" },
    LUZ_DESH: { min: 0, max: 4.5, source: "FEDNA — alfalfa deshidratada" },
    DZ_BERSIM: { min: 0, max: 22, source: "FEDNA — forraje verde leguminosa" },
    // Coproduits & fibres digestibles
    SON_BLE: { min: 0, max: 3.5, source: "FEDNA — salvado de trigo (15–20% pienso, limite P)" },
    DRECHES: { min: 0, max: 4.0, source: "FEDNA — bagazo de cerveza desh." },
    DZ_DRECHES_HUM: { min: 0, max: 14, source: "FEDNA — bagazo fresco (5–15 kg/j)" },
    CS0120: { min: 0, max: 4.5, source: "FEDNA — pulpa de remolacha (~20% MS max)" },
    CS0210: { min: 0, max: 4.5, source: "FEDNA — pulpa de cítricos (~20% MS max)" },
    CR4010: { min: 0, max: 3.5, source: "FEDNA — pulpa de manzana" },
    DZ_DATTES: { min: 0, max: 2.5, source: "FEDNA — azúcares solubles" },
    CR3010: { min: 0, max: 2.0, source: "FEDNA — garrofa (taninos)" },
    MELASSE: { min: 0, max: 1.2, source: "FEDNA — melaza (5–8% pienso max)" },
    // Céréales & concentrés énergétiques
    MAIS_GR: { min: 0, max: 7.5, source: "FEDNA — maíz grano (30–50% concentrado)" },
    ORGE: { min: 0, max: 5.0, source: "FEDNA — cebada (control almidón rápido)" },
    BLE: { min: 0, max: 3.0, source: "FEDNA — trigo (riesgo acidosis)" },
    AVOINE: { min: 0, max: 4.0, source: "FEDNA — avena grano" },
    CR5010: { min: 0, max: 2.5, source: "FEDNA — mandioca" },
    // Protéines végétales
    TT_SOJA: { min: 0, max: 5.0, source: "FEDNA — harina soja 48% (15–30% concentrado)" },
    CP1010: { min: 0, max: 5.0, source: "FEDNA — harina soja 46%" },
    TT_COLZA: { min: 0, max: 3.5, source: "FEDNA — colza (10–25% concentrado)" },
    CP3010: { min: 0, max: 2.5, source: "FEDNA — girasol integral (10–20% concentrado)" },
    CP3020: { min: 0, max: 3.0, source: "FEDNA — girasol descortezado" },
    CP4010: { min: 0, max: 2.5, source: "FEDNA — harina de lino" },
    CP5010: { min: 0, max: 2.5, source: "FEDNA — guisante" },
    CP5020: { min: 0, max: 2.5, source: "FEDNA — habas" },
    CP5030: { min: 0, max: 2.5, source: "FEDNA — altramuz" },
    CP6010: { min: 0, max: 2.0, source: "FEDNA — soja extrusionada" },
    CP6020: { min: 0, max: 1.5, source: "FEDNA — semilla colza" },
    CR6030: { min: 0, max: 2.5, source: "FEDNA — semilla de algodón" },
    CP7010: { min: 0, max: 2.5, source: "FEDNA — palmiste" },
    CP7020: { min: 0, max: 2.0, source: "FEDNA — copra" },
    // Matières grasses
    CR6010: { min: 0, max: 0.4, source: "FEDNA — grasas protegidas" },
    CR6020: { min: 0, max: 0.25, source: "FEDNA — aceite soja" },
    FEDNA_JABON: { min: 0, max: 0.5, source: "FEDNA 2019 — jabón cálcico palma" },
    // Azote non protéique, tampons & minéraux
    UREE_ENC: { min: 0, max: 0.1, source: "FEDNA — urea max ~100 g/VL/j (NNP)" },
    CARB_CA: { min: 0, max: 0.2, source: "FEDNA — carbonato cálcico" },
    CR7010: { min: 0, max: 0.22, source: "FEDNA — bicarbonato sódico (tampon ruminal, 0–220 g/VL/j)" },
    AD2010: { min: 0, max: 0.22, source: "FEDNA — tampón NaHCO3 + MgO" },
    MN4010: { min: 0, max: 0.1, source: "FEDNA — sal NaCl" },
    MN2010: { min: 0, max: 0.2, source: "FEDNA — fosfato bicálcico DCP" },
    MN3010: { min: 0, max: 0.2, source: "FEDNA — fosfato monocálcico MCP" },
    MN5010: { min: 0, max: 0.08, source: "FEDNA — óxido magnesio MgO" },
    MN8010: { min: 0, max: 0.2, source: "FEDNA — bicarbonato potásico KHCO3" },
    CMV_18_6: { min: 0.15, max: 0.3, source: "FEDNA — corrector mineral VL" },
    CM1010: { min: 0.15, max: 0.3, source: "FEDNA — corrector VL1" },
  },
};

export function getIncorporationBound(
  standard: NutritionStandard,
  ing: Pick<IngredientItem, "code" | "defaultMaxAsFedKg">
): IncorporationBound | null {
  const table = STANDARD_INCORPORATION_LIMITS[standard];
  if (table[ing.code]) return table[ing.code];
  if (ing.defaultMaxAsFedKg && ing.defaultMaxAsFedKg > 0) {
    return { min: 0, max: ing.defaultMaxAsFedKg };
  }
  return null;
}

export function buildConstraintsForStandard(
  standard: NutritionStandard,
  ingredients: IngredientItem[],
  prevConstraints?: Record<string, ConstraintSetting>
): Record<string, ConstraintSetting> {
  const next: Record<string, ConstraintSetting> = {};
  for (const ing of ingredients) {
    const bound = getIncorporationBound(standard, ing);
    const prevEnabled = prevConstraints?.[ing.code]?.enabled ?? true;
    if (bound) {
      next[ing.code] = {
        enabled: prevEnabled,
        minValue: bound.min > 0 ? String(bound.min) : "0",
        maxValue: String(bound.max),
        unit: "kg_as_fed",
      };
    } else if (prevConstraints?.[ing.code]) {
      next[ing.code] = { ...prevConstraints[ing.code], enabled: prevEnabled };
    }
  }
  return next;
}

export function sortByPriorityIngredients(items: IngredientItem[]): IngredientItem[] {
  const rankMap = new Map(PRIORITY_INGREDIENT_ORDER.map((code, idx) => [code, idx]));
  return [...items].sort((a, b) => {
    const ra = rankMap.has(a.code) ? (rankMap.get(a.code) as number) : PRIORITY_INGREDIENT_ORDER.length;
    const rb = rankMap.has(b.code) ? (rankMap.get(b.code) as number) : PRIORITY_INGREDIENT_ORDER.length;
    return ra - rb;
  });
}
