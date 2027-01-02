export type NutritionStandard = "INRA" | "FEDNA";
export type VerificationStatus = "pending" | "verified";
export type AccessTier = "free" | "pro" | "dev";

export interface ClientAccountRecord {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  plan: "free" | "pro" | "enterprise";
  isTrial?: boolean;
  startedAt?: string;
  expiresAt?: string;
  lastLoginAt?: string;
  lastLoginIp?: string;
  lastLatitude?: number;
  lastLongitude?: number;
  totalActiveSeconds?: number;
  loginsLast30d?: number;
  savedRationsCount?: number;
  activationRequested?: boolean;
  createdAt: string;
}
export type Species = "dairy_cattle" | "beef_cattle" | "sheep" | "goat";
export type AnimalCategory =
  | "young_bull"
  | "bull"
  | "steer"
  | "cull_cow"
  | "lamb"
  | "ram"
  | "cull_ewe";
export type YoungBullType =
  | "beef_ref"
  | "beef_limited"
  | "beef_high"
  | "dairy"
  | "dairy_cross";
export type DairyBreed =
  | "custom"
  | "prim_holstein"
  | "montbeliarde"
  | "normande"
  | "fleckvieh"
  | "brune_des_alpes"
  | "jersiaise"
  | "locale_amelioree";
export type LactationStage = "early" | "mid" | "late" | "dry" | "none";
export type ClimateMode = "normal" | "heat_moderate" | "heat_severe";
export type IngredientCategory = "forage" | "concentrate" | "byproduct" | "mineral_cmv" | "urea_additive";
export type ConstraintUnit = "kg_as_fed" | "kg_dm" | "pct_dm";
export type PriceUnit = "kg" | "quintal" | "ton";

export interface AnimalProfile {
  id: string;
  name: string;
  farmName: string;
  species: Species;
  animalCategory?: AnimalCategory;
  youngBullType?: YoungBullType;
  dairyBreed?: DairyBreed;
  bodyConditionScore?: number; // NEC 0–5 (INRA 2018, défaut 2,5)
  headCount: number;
  liveWeightKg: number;
  activityFactor: number;
  parityMultiparous: boolean;
  milkYieldL: number;
  milkPriceDzdL?: number; // Prix de vente du lait (DA/L) pour calcul marge IOFC
  fatGL: number;
  proteinGL: number;
  lactationStage: LactationStage;
  targetAdgG: number;
  climateMode?: ClimateMode;
  useInraInteractions?: boolean;
}

export interface SavedRationSnapshot {
  id: string;
  name: string;
  farmName: string;
  standard: NutritionStandard;
  savedAt: string;
  headCount: number;
  costPerHeadDay: number;
  costPerLiterMilk: number | null;
  iofcPerHeadDay: number | null;
  totalDmKg: number;
  totalAsFedKg: number;
  quantities: Record<string, number>;
  mode?: "manual" | "optimize";
  profile?: AnimalProfile;
  syncedToServer?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  locationAt?: string | null;
}

export interface NutritionalRequirements {
  standard: NutritionStandard;
  energyUnit: "UFL" | "UFV" | "ENl (Mcal)" | "EM (Mcal)";
  energyNeed: number;
  proteinPrimaryLabel: "PDIN" | "PB";
  proteinPrimaryNeedG: number;
  proteinSecondaryLabel: "PDIE" | "PDIA";
  proteinSecondaryNeedG: number;
  caNeedG: number;
  pNeedG: number;
  intakeUnit: "UEL" | "UEB" | "UEM" | "kg MS";
  maxIntake: number;
  minForagePctDm: number;
  minCbPctDm: number;
  minNdfPctDm: number;
  minAdfPctDm: number;
  maxStarchPctDm: number;
  maxPdiGapGPerUf: number;
  caPMin: number;
  caPMax: number;
  maxEePctDm?: number;
  minForageNdfPctDm?: number;
  bcsEnergyDelta?: number;
  climateIntakeFactor?: number;
  climateMaintFactor?: number;
}

export interface IngredientItem {
  id: string;
  code: string;
  name: string;
  category: IngredientCategory;
  isGlobal: boolean;
  dmPct: number;
  // INRA (France) — par kg MS
  ufl: number;
  ufv: number;
  pdinG: number;
  pdieG: number;
  uel: number;
  ueb: number;
  uem: number;
  crudeFiberPct: number;
  ndfPct: number; // FND en FEDNA
  adfPct: number; // FAD en FEDNA
  starchPct: number; // Almidón en FEDNA
  // FEDNA (Espagne) — par kg MS (valeurs indicatives à valider par l'admin)
  fednaEnlMcal: number;
  fednaEmMcal: number;
  fednaPbG: number;   // Proteína Bruta (g/kg MS)
  fednaPdiaG: number; // Protéine non dégradable / by-pass (g/kg MS)
  // Minéraux (communs, g/kg MS)
  caG: number;
  pG: number;
  // Optionnels : Matière grasse, Sucres, Électrolytes BACA/DCAD, BPR INRA 2018 & AADI (% PDIE)
  eePct?: number;
  sugarsPct?: number;
  naG?: number;
  kG?: number;
  clG?: number;
  sG?: number;
  bprG?: number;
  lysDiPctPdie?: number;
  metDiPctPdie?: number;
  // Prix marché DZD / kg brut
  priceDzdKg: number;
  defaultMaxAsFedKg?: number;
  // Contrôle admin avant publication
  verificationStatus: VerificationStatus;
  verifiedAt?: string;
  sourceNote?: string;
  adminEdited?: boolean;
  isTenantCustom?: boolean;
}

export interface ConstraintSetting {
  enabled: boolean;
  minValue: string;
  maxValue: string;
  unit: ConstraintUnit;
}

export interface AlertItem {
  level: "info" | "warning" | "critical";
  code: string;
  message: string;
}

export interface RationLineResult {
  code: string;
  name: string;
  qtyAsFedKg: number;
  qtyDmKg: number;
  pctDm: number;
  costPerHeadDay: number;
  batchAsFedKg: number;
}

export interface RationEvaluation {
  standard: NutritionStandard;
  lines: RationLineResult[];
  totalAsFedKg: number;
  totalDmKg: number;
  energySupply: number;
  proteinPrimarySupplyG: number;
  proteinSecondarySupplyG: number;
  intakeEffective: number;
  foragePctDm: number;
  cbPctDm: number;
  ndfPctDm: number;
  adfPctDm: number;
  starchPctDm: number;
  caSupplyG: number;
  pSupplyG: number;
  caPRatio: number | null;
  pdiGapGPerUf: number | null;
  // Avancés : Électrolytes BACA/DCAD, EE, Sucres & Économie IOFC
  eePctDm: number;
  sugarsPctDm: number;
  dcadMeqKgDm: number;
  forageNdfPctDm?: number;
  bprGPerKgDm?: number;
  deltaDmoTotalPct?: number;
  energyRawSupply?: number;
  lysDiPctPdie?: number;
  metDiPctPdie?: number;
  lysDiSupplyG?: number;
  metDiSupplyG?: number;
  solverMethod?: string;
  solverDiagnostic?: string;
  milkRevenueHeadDay: number | null;
  iofcPerHeadDay: number | null;
  iofcPerBatchMonth: number | null;
  coveragePct: Record<string, number>;
  costPerHeadDay: number;
  costPerBatchDay: number;
  costPerLiterMilk: number | null;
  alerts: AlertItem[];
}
