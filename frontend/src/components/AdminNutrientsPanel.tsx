"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { IngredientCategory, IngredientItem } from "@/lib/types";
import { computeBacaMeq } from "@/lib/inra-local";
import { Locale, TRANSLATIONS, translateCategory, translateIngredientName } from "@/lib/i18n";

function formatBaca(val: number): string {
  return val > 0 ? `+${val}` : String(val);
}

interface ImportPreviewState {
  fileName: string;
  toUpdate: IngredientItem[];
  toCreate: IngredientItem[];
  skipped: number;
}

function parseCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === sep) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseCsvNum(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === null) return fallback;
  const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (!cleaned) return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const VALID_CATEGORIES = new Set<IngredientCategory>([
  "forage",
  "concentrate",
  "byproduct",
  "mineral_cmv",
  "urea_additive",
]);

interface AdminNutrientsPanelProps {
  ingredients: IngredientItem[];
  onUpdateIngredient: (updated: IngredientItem) => void;
  onCreateIngredient?: (created: IngredientItem) => void;
  onDeleteIngredient?: (item: IngredientItem) => void;
  onBulkImportIngredients?: (toUpdate: IngredientItem[], toCreate: IngredientItem[]) => void;
  onVerifyAll: () => void;
  locale?: Locale;
  readOnly?: boolean;
  allowAddCustom?: boolean;
}

type StatusFilter = "all" | "pending" | "verified";
type ViewMode = "all" | "INRA" | "FEDNA";

export function AdminNutrientsPanel({
  ingredients,
  onUpdateIngredient,
  onCreateIngredient,
  onDeleteIngredient,
  onBulkImportIngredients,
  onVerifyAll,
  locale = "fr",
  readOnly = false,
  allowAddCustom = false,
}: AdminNutrientsPanelProps) {
  const t = TRANSLATIONS[locale];
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [editing, setEditing] = useState<IngredientItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreviewState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openCreateModal = () => {
    const suffix = Date.now().toString().slice(-4);
    setModalError(null);
    setIsCreating(true);
    setEditing({
      id: `admin-custom-${Date.now()}`,
      code: `MP_${suffix}`,
      name: "",
      category: "concentrate",
      isGlobal: false,
      dmPct: 88,
      ufl: 0.9,
      ufv: 0.85,
      pdinG: 100,
      pdieG: 95,
      uel: 0,
      ueb: 0,
      uem: 0,
      crudeFiberPct: 8,
      ndfPct: 22,
      adfPct: 10,
      starchPct: 15,
      fednaEnlMcal: 1.5,
      fednaEmMcal: 2.5,
      fednaPbG: 150,
      fednaPdiaG: 45,
      caG: 2.0,
      pG: 3.0,
      eePct: 3.0,
      sugarsPct: 3.0,
      naG: 0.5,
      kG: 6.0,
      clG: 1.0,
      sG: 1.5,
      priceDzdKg: 50,
      verificationStatus: "pending",
      sourceNote: "",
    });
  };

  const verifiedCount = useMemo(
    () => ingredients.filter((i) => i.verificationStatus === "verified").length,
    [ingredients]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (!readOnly && statusFilter !== "all" && i.verificationStatus !== statusFilter) return false;
      if (q && !i.name.toLowerCase().includes(q) && !i.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ingredients, search, statusFilter, readOnly]);

  const exportCsv = () => {
    const headers = [
      "code", "name", "category", "dm_pct",
      "inra_ufl", "inra_ufv", "inra_pdin_g", "inra_pdie_g", "inra_uel", "inra_ueb", "inra_uem",
      "cb_pct", "ndf_fnd_pct", "adf_fad_pct", "starch_pct",
      "fedna_enl_mcal", "fedna_em_mcal", "fedna_pb_g", "fedna_pdia_g",
      "ca_g", "p_g", "na_g", "k_g", "cl_g", "s_g", "baca_meq_kg_dm",
      "price_dzd_kg", "verification_status", "source_note",
    ];
    const rows = ingredients.map((i) => [
      i.code, `"${i.name.replace(/"/g, '""')}"`, i.category, i.dmPct,
      i.ufl, i.ufv, i.pdinG, i.pdieG, i.uel, i.ueb, i.uem,
      i.crudeFiberPct, i.ndfPct, i.adfPct, i.starchPct,
      i.fednaEnlMcal, i.fednaEmMcal, i.fednaPbG, i.fednaPdiaG,
      i.caG, i.pG, i.naG ?? 0, i.kG ?? 0, i.clG ?? 0, i.sG ?? 0, computeBacaMeq(i),
      i.priceDzdKg, i.verificationStatus,
      `"${(i.sourceNote || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nutrirum_adicales_nutriments_inra_fedna.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileSelected = async (file: File) => {
    setImportError(null);
    try {
      const rawText = (await file.text()).replace(/^\uFEFF/, "");
      const lines = rawText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (lines.length < 2) {
        setImportError("Le fichier CSV est vide ou ne contient pas de lignes de données.");
        return;
      }
      const headerLine = lines[0];
      const semiCount = (headerLine.match(/;/g) || []).length;
      const commaCount = (headerLine.match(/,/g) || []).length;
      const tabCount = (headerLine.match(/\t/g) || []).length;
      const sep = tabCount > semiCount && tabCount > commaCount ? "\t" : semiCount >= commaCount ? ";" : ",";

      const headers = parseCsvLine(headerLine, sep).map((h) => h.toLowerCase().trim());
      const colIdx = (...aliases: string[]): number =>
        headers.findIndex((h) => aliases.includes(h));

      const iCode = colIdx("code");
      const iName = colIdx("name", "nom");
      if (iCode < 0 || iName < 0) {
        setImportError(
          "Colonnes obligatoires introuvables : « code » et « name » (exportez d'abord le modèle via Export CSV (Excel))."
        );
        return;
      }

      const iCat = colIdx("category", "categorie", "catégorie");
      const iDm = colIdx("dm_pct", "ms_pct", "ms%", "ms");
      const iUfl = colIdx("inra_ufl", "ufl");
      const iUfv = colIdx("inra_ufv", "ufv");
      const iPdin = colIdx("inra_pdin_g", "pdin_g", "pdin");
      const iPdie = colIdx("inra_pdie_g", "pdie_g", "pdie");
      const iUel = colIdx("inra_uel", "uel");
      const iUeb = colIdx("inra_ueb", "ueb");
      const iUem = colIdx("inra_uem", "uem");
      const iCb = colIdx("cb_pct", "crude_fiber_pct", "cb%", "cb");
      const iNdf = colIdx("ndf_fnd_pct", "ndf_pct", "ndf");
      const iAdf = colIdx("adf_fad_pct", "adf_pct", "adf");
      const iStarch = colIdx("starch_pct", "amidon_pct", "amidon");
      const iEnl = colIdx("fedna_enl_mcal", "enl_mcal", "enl");
      const iEm = colIdx("fedna_em_mcal", "em_mcal", "em");
      const iPb = colIdx("fedna_pb_g", "pb_g", "pb");
      const iPdia = colIdx("fedna_pdia_g", "pdia_g", "pdia");
      const iCa = colIdx("ca_g", "ca");
      const iP = colIdx("p_g", "p");
      const iNa = colIdx("na_g", "na");
      const iK = colIdx("k_g", "k");
      const iCl = colIdx("cl_g", "cl");
      const iS = colIdx("s_g", "s");
      const iPrice = colIdx("price_dzd_kg", "price", "prix");
      const iStatus = colIdx("verification_status", "statut");
      const iNote = colIdx("source_note", "source", "note");

      const existingByCode = new Map(ingredients.map((ing) => [ing.code.toUpperCase(), ing]));
      const toUpdate: IngredientItem[] = [];
      const toCreate: IngredientItem[] = [];
      const seenInFile = new Set<string>();
      let skipped = 0;

      for (let r = 1; r < lines.length; r++) {
        const cols = parseCsvLine(lines[r], sep);
        const code = (cols[iCode] || "").trim().toUpperCase().replace(/\s+/g, "_");
        const name = (cols[iName] || "").trim();
        if (!code || !name || seenInFile.has(code)) {
          skipped++;
          continue;
        }
        seenInFile.add(code);

        const existing = existingByCode.get(code);
        const rawCat = iCat >= 0 ? (cols[iCat] || "").trim().toLowerCase() : "";
        const category: IngredientCategory = VALID_CATEGORIES.has(rawCat as IngredientCategory)
          ? (rawCat as IngredientCategory)
          : existing?.category ?? "concentrate";

        const rawStatus = iStatus >= 0 ? (cols[iStatus] || "").trim().toLowerCase() : "";
        const verificationStatus: IngredientItem["verificationStatus"] =
          rawStatus === "verified" || rawStatus === "vérifié" || rawStatus === "verifie"
            ? "verified"
            : rawStatus === "pending" || rawStatus === "à vérifier"
              ? "pending"
              : existing?.verificationStatus ?? "pending";

        const dmVal = iDm >= 0 ? parseCsvNum(cols[iDm], existing?.dmPct ?? 88) : existing?.dmPct ?? 88;
        if (dmVal <= 0 || dmVal > 100) {
          skipped++;
          continue;
        }

        const item: IngredientItem = {
          ...(existing ?? {
            id: `admin-csv-${Date.now()}-${r}`,
            isGlobal: false,
          }),
          code,
          name,
          category,
          dmPct: dmVal,
          ufl: iUfl >= 0 ? parseCsvNum(cols[iUfl], existing?.ufl ?? 0) : existing?.ufl ?? 0,
          ufv: iUfv >= 0 ? parseCsvNum(cols[iUfv], existing?.ufv ?? 0) : existing?.ufv ?? 0,
          pdinG: iPdin >= 0 ? parseCsvNum(cols[iPdin], existing?.pdinG ?? 0) : existing?.pdinG ?? 0,
          pdieG: iPdie >= 0 ? parseCsvNum(cols[iPdie], existing?.pdieG ?? 0) : existing?.pdieG ?? 0,
          uel: iUel >= 0 ? parseCsvNum(cols[iUel], existing?.uel ?? 0) : existing?.uel ?? 0,
          ueb: iUeb >= 0 ? parseCsvNum(cols[iUeb], existing?.ueb ?? 0) : existing?.ueb ?? 0,
          uem: iUem >= 0 ? parseCsvNum(cols[iUem], existing?.uem ?? 0) : existing?.uem ?? 0,
          crudeFiberPct: iCb >= 0 ? parseCsvNum(cols[iCb], existing?.crudeFiberPct ?? 0) : existing?.crudeFiberPct ?? 0,
          ndfPct: iNdf >= 0 ? parseCsvNum(cols[iNdf], existing?.ndfPct ?? 0) : existing?.ndfPct ?? 0,
          adfPct: iAdf >= 0 ? parseCsvNum(cols[iAdf], existing?.adfPct ?? 0) : existing?.adfPct ?? 0,
          starchPct: iStarch >= 0 ? parseCsvNum(cols[iStarch], existing?.starchPct ?? 0) : existing?.starchPct ?? 0,
          fednaEnlMcal: iEnl >= 0 ? parseCsvNum(cols[iEnl], existing?.fednaEnlMcal ?? 0) : existing?.fednaEnlMcal ?? 0,
          fednaEmMcal: iEm >= 0 ? parseCsvNum(cols[iEm], existing?.fednaEmMcal ?? 0) : existing?.fednaEmMcal ?? 0,
          fednaPbG: iPb >= 0 ? parseCsvNum(cols[iPb], existing?.fednaPbG ?? 0) : existing?.fednaPbG ?? 0,
          fednaPdiaG: iPdia >= 0 ? parseCsvNum(cols[iPdia], existing?.fednaPdiaG ?? 0) : existing?.fednaPdiaG ?? 0,
          caG: iCa >= 0 ? parseCsvNum(cols[iCa], existing?.caG ?? 0) : existing?.caG ?? 0,
          pG: iP >= 0 ? parseCsvNum(cols[iP], existing?.pG ?? 0) : existing?.pG ?? 0,
          naG: iNa >= 0 ? parseCsvNum(cols[iNa], existing?.naG ?? 0) : existing?.naG ?? 0,
          kG: iK >= 0 ? parseCsvNum(cols[iK], existing?.kG ?? 0) : existing?.kG ?? 0,
          clG: iCl >= 0 ? parseCsvNum(cols[iCl], existing?.clG ?? 0) : existing?.clG ?? 0,
          sG: iS >= 0 ? parseCsvNum(cols[iS], existing?.sG ?? 0) : existing?.sG ?? 0,
          priceDzdKg: iPrice >= 0 ? parseCsvNum(cols[iPrice], existing?.priceDzdKg ?? 0) : existing?.priceDzdKg ?? 0,
          verificationStatus,
          verifiedAt:
            verificationStatus === "verified"
              ? existing?.verifiedAt ?? new Date().toLocaleDateString("fr-DZ")
              : existing?.verifiedAt,
          sourceNote: iNote >= 0 ? (cols[iNote] || existing?.sourceNote || "") : existing?.sourceNote,
          adminEdited: true,
        };

        if (existing) {
          toUpdate.push(item);
        } else {
          toCreate.push(item);
        }
      }

      if (toUpdate.length === 0 && toCreate.length === 0) {
        setImportError("Aucune ligne valide trouvée dans ce fichier CSV.");
        return;
      }

      setImportPreview({ fileName: file.name, toUpdate, toCreate, skipped });
    } catch {
      setImportError("Impossible de lire le fichier CSV. Vérifiez son format (UTF-8).");
    }
  };

  const confirmCsvImport = () => {
    if (!importPreview) return;
    if (onBulkImportIngredients) {
      onBulkImportIngredients(importPreview.toUpdate, importPreview.toCreate);
    } else {
      for (const upd of importPreview.toUpdate) onUpdateIngredient(upd);
      if (onCreateIngredient) {
        for (const crt of importPreview.toCreate) onCreateIngredient(crt);
      }
    }
    setImportPreview(null);
  };

  const canCreate = (!readOnly || allowAddCustom) && Boolean(onCreateIngredient);
  const canShowActionCol = !readOnly || (allowAddCustom && Boolean(onDeleteIngredient));

  const handleSaveModal = (markVerified: boolean) => {
    if (!editing) return;
    if (readOnly && !(isCreating && allowAddCustom)) return;
    const cleanName = editing.name.trim();
    const cleanCode = editing.code.trim().toUpperCase().replace(/\s+/g, "_");
    if (!cleanName) {
      setModalError("Veuillez saisir le nom de la matière première.");
      return;
    }
    if (!cleanCode) {
      setModalError("Veuillez saisir un code unique (ex: SON_AVOINE).");
      return;
    }
    if (editing.dmPct <= 0 || editing.dmPct > 100) {
      setModalError("Le taux de Matière Sèche (% MS) doit être compris entre 1 et 100.");
      return;
    }
    if (isCreating && ingredients.some((i) => i.code.toUpperCase() === cleanCode)) {
      setModalError(`Le code « ${cleanCode} » existe déjà. Choisissez un autre code.`);
      return;
    }
    const finalItem: IngredientItem = {
      ...editing,
      code: cleanCode,
      name: cleanName,
      isTenantCustom: readOnly ? true : editing.isTenantCustom,
      verificationStatus: !readOnly && markVerified ? "verified" : editing.verificationStatus,
      verifiedAt: !readOnly && markVerified ? new Date().toLocaleDateString("fr-DZ") : editing.verifiedAt,
    };
    if (isCreating && onCreateIngredient) {
      onCreateIngredient(finalItem);
    } else if (!readOnly) {
      onUpdateIngredient(finalItem);
    }
    setModalError(null);
    setIsCreating(false);
    setEditing(null);
  };

  const updateNum = (field: keyof IngredientItem, raw: string) => {
    if (!editing) return;
    const val = parseFloat(raw);
    setEditing({ ...editing, [field]: Number.isFinite(val) && val >= 0 ? val : 0 });
  };

  const pct = ingredients.length > 0 ? Math.round((verifiedCount / ingredients.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Bannière */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#77bc1f]/15 text-brand-800">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {readOnly
                  ? locale === "ar"
                    ? "قائمة المواد الأولية"
                    : locale === "es"
                      ? "Lista de materias primas"
                      : locale === "en"
                        ? "Raw materials list"
                        : "Liste des matières premières"
                  : t.adminTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {readOnly
                  ? locale === "ar"
                    ? "القيم الغذائية المرجعية (INRA 2018 و FEDNA 2019) لكل كغ مادة جافة — للعرض فقط."
                    : locale === "es"
                      ? "Valores nutricionales de referencia (INRA 2018 y FEDNA 2019) por kg MS — solo lectura."
                      : locale === "en"
                        ? "Reference nutritional values (INRA 2018 & FEDNA 2019) per kg DM — read-only."
                        : "Valeurs nutritionnelles de référence (INRA 2018 & FEDNA 2019) par kg de MS — consultation uniquement."
                  : t.adminSub}
              </p>
            </div>
          </div>

          {(canCreate || !readOnly) && (
            <div className="flex flex-wrap gap-2">
              {canCreate && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#77bc1f] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#66a319]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter une matière première
                </button>
              )}
              {!readOnly && (
                <>
                  <button
                    onClick={exportCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.exportCsv}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Importer CSV (Excel)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) handleCsvFileSelected(f);
                    }}
                  />
                  <button
                    onClick={onVerifyAll}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.verifyAll}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Barre de progression de vérification (super admin uniquement) */}
        {!readOnly && importError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}
        {!readOnly && (
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-slate-700">
                {t.progressLabel} : {verifiedCount} / {ingredients.length} {t.verifiedWord}
              </span>
              <span className="text-brand-800">{pct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#77bc1f] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 py-1.5 ps-9 pe-3 text-xs focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              {(["all", "pending", "verified"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    statusFilter === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
                  }`}
                >
                  {s === "all" ? t.statusAll : s === "pending" ? t.statusPending : t.statusVerified}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {(["all", "INRA", "FEDNA"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setViewMode(v)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === v ? "bg-white text-brand-800 shadow-sm" : "text-slate-600"
                }`}
              >
                {v === "all" ? t.viewCompare : v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tableau complet des nutriments */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5 text-left font-bold">Matière première</th>
                {!readOnly && <th className="px-2 py-2.5 text-center font-bold">Statut</th>}
                <th className="px-2 py-2.5 text-right font-bold">MS%</th>
                {(viewMode === "all" || viewMode === "INRA") && (
                  <>
                    <th className="bg-emerald-50 px-2 py-2.5 text-right font-bold text-emerald-900">UFL</th>
                    <th className="bg-emerald-50 px-2 py-2.5 text-right font-bold text-emerald-900">UFV</th>
                    <th className="bg-emerald-50 px-2 py-2.5 text-right font-bold text-emerald-900">PDIN</th>
                    <th className="bg-emerald-50 px-2 py-2.5 text-right font-bold text-emerald-900">PDIE</th>
                    <th className="bg-emerald-50 px-2 py-2.5 text-right font-bold text-emerald-900">UEL</th>
                    <th className="bg-emerald-50 px-2 py-2.5 text-right font-bold text-emerald-900">CB%</th>
                  </>
                )}
                {(viewMode === "all" || viewMode === "FEDNA") && (
                  <>
                    <th className="bg-amber-50 px-2 py-2.5 text-right font-bold text-amber-900">ENl</th>
                    <th className="bg-amber-50 px-2 py-2.5 text-right font-bold text-amber-900">EM</th>
                    <th className="bg-amber-50 px-2 py-2.5 text-right font-bold text-amber-900">PB g</th>
                    <th className="bg-amber-50 px-2 py-2.5 text-right font-bold text-amber-900">PDIA g</th>
                  </>
                )}
                <th className="px-2 py-2.5 text-right font-bold">NDF</th>
                <th className="px-2 py-2.5 text-right font-bold">ADF</th>
                <th className="px-2 py-2.5 text-right font-bold">Amid.%</th>
                <th className="px-2 py-2.5 text-right font-bold">Ca g</th>
                <th className="px-2 py-2.5 text-right font-bold">P g</th>
                <th className="bg-sky-50 px-2 py-2.5 text-right font-bold text-sky-900">BACA</th>
                {canShowActionCol && <th className="px-3 py-2.5 text-right font-bold">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((ing) => (
                <tr key={ing.id} className="hover:bg-slate-50">
                  <td className="sticky start-0 z-10 bg-white px-3 py-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <span>{translateIngredientName(ing.code, ing.name, locale)}</span>
                      {ing.code.startsWith("ADIC_") && (
                        <span className="rounded bg-[#77bc1f]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-brand-800">
                          ADICALES
                        </span>
                      )}
                      {ing.isTenantCustom && (
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-800">
                          Perso
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {ing.code} · {translateCategory(ing.category, locale)}
                    </div>
                  </td>
                  {!readOnly && (
                    <td className="px-2 py-2 text-center">
                      {ing.verificationStatus === "verified" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          {t.statusVerified}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">
                          <Clock className="h-3 w-3" />
                          {t.statusPending}
                        </span>
                      )}
                    </td>
                  )}
                  <td className="px-2 py-2 text-right font-semibold">{ing.dmPct}</td>
                  {(viewMode === "all" || viewMode === "INRA") && (
                    <>
                      <td className="bg-emerald-50/40 px-2 py-2 text-right">{ing.ufl.toFixed(2)}</td>
                      <td className="bg-emerald-50/40 px-2 py-2 text-right">{ing.ufv.toFixed(2)}</td>
                      <td className="bg-emerald-50/40 px-2 py-2 text-right">{ing.pdinG}</td>
                      <td className="bg-emerald-50/40 px-2 py-2 text-right">{ing.pdieG}</td>
                      <td className="bg-emerald-50/40 px-2 py-2 text-right">{ing.uel.toFixed(2)}</td>
                      <td className="bg-emerald-50/40 px-2 py-2 text-right">{ing.crudeFiberPct}</td>
                    </>
                  )}
                  {(viewMode === "all" || viewMode === "FEDNA") && (
                    <>
                      <td className="bg-amber-50/40 px-2 py-2 text-right">{ing.fednaEnlMcal.toFixed(2)}</td>
                      <td className="bg-amber-50/40 px-2 py-2 text-right">{ing.fednaEmMcal.toFixed(2)}</td>
                      <td className="bg-amber-50/40 px-2 py-2 text-right">{ing.fednaPbG}</td>
                      <td className="bg-amber-50/40 px-2 py-2 text-right">{ing.fednaPdiaG}</td>
                    </>
                  )}
                  <td className="px-2 py-2 text-right">{ing.ndfPct}</td>
                  <td className="px-2 py-2 text-right">{ing.adfPct}</td>
                  <td className="px-2 py-2 text-right">{ing.starchPct}</td>
                  <td className="px-2 py-2 text-right">{ing.caG}</td>
                  <td className="px-2 py-2 text-right">{ing.pG}</td>
                  {(() => {
                    const baca = computeBacaMeq(ing);
                    return (
                      <td
                        className={`bg-sky-50/40 px-2 py-2 text-right font-bold ${
                          baca > 0 ? "text-emerald-700" : baca < 0 ? "text-rose-700" : "text-slate-500"
                        }`}
                        title="BACA (mEq/kg MS) = 43,5×Na + 25,6×K − 28,2×Cl − 62,4×S"
                      >
                        {formatBaca(baca)}
                      </td>
                    );
                  })()}
                  {canShowActionCol && (
                    <td className="px-3 py-2 text-right">
                      {!readOnly ? (
                        <button
                          onClick={() => {
                            setModalError(null);
                            setIsCreating(false);
                            setEditing({ ...ing });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:border-brand-600 hover:text-brand-800"
                        >
                          <Edit3 className="h-3 w-3" />
                          {t.btnEdit}
                        </button>
                      ) : ing.isTenantCustom && onDeleteIngredient ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Supprimer votre matière première « ${ing.name} » ?`)) {
                              onDeleteIngredient(ing);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700 hover:bg-red-100"
                        >
                          <Trash2 className="h-3 w-3" />
                          Suppr.
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-300">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modale d'alerte & confirmation avant Import CSV (Excel) */}
      {!readOnly && importPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-start gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Confirmation d&apos;import CSV (Excel)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Fichier : <strong>{importPreview.fileName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="text-xs font-extrabold text-amber-900">
                  {importPreview.toUpdate.length} matière(s) existante(s) à mettre à jour
                </div>
                {importPreview.toUpdate.length > 0 ? (
                  <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[11px] text-amber-950">
                    {importPreview.toUpdate.map((item) => (
                      <li key={item.code} className="truncate">
                        <span className="font-mono font-bold">{item.code}</span> — {item.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[11px] text-amber-700">Aucune matière existante concernée.</p>
                )}
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-xs font-extrabold text-emerald-900">
                  {importPreview.toCreate.length} nouvelle(s) matière(s) à ajouter
                </div>
                {importPreview.toCreate.length > 0 ? (
                  <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[11px] text-emerald-950">
                    {importPreview.toCreate.map((item) => (
                      <li key={item.code} className="truncate">
                        <span className="font-mono font-bold">{item.code}</span> — {item.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[11px] text-emerald-700">Aucune nouvelle matière à créer.</p>
                )}
              </div>
            </div>

            {importPreview.skipped > 0 && (
              <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
                <strong>{importPreview.skipped}</strong> ligne(s) invalide(s) ou en doublon seront ignorée(s).
              </p>
            )}

            <p className="mt-3 text-xs text-slate-600">
              Attention : les valeurs nutritionnelles des matières premières existantes listées ci-dessus seront remplacées par celles du fichier CSV (et synchronisées sur le serveur pour tous les utilisateurs).
            </p>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t.btnCancel}
              </button>
              <button
                type="button"
                onClick={confirmCsvImport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
              >
                <Upload className="h-4 w-4" />
                Confirmer l&apos;importation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de vérification / édition (super admin) ou création perso (utilisateur PRO) */}
      {editing && (!readOnly || (isCreating && allowAddCustom)) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {isCreating
                    ? readOnly
                      ? "Ajouter une matière première personnelle"
                      : "Nouvelle matière première (globale)"
                    : `Fiche nutritionnelle complète — ${editing.name}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Toutes les valeurs nutritionnelles sont exprimées <strong>par kg de Matière Sèche (MS)</strong>.
                  {isCreating &&
                    (readOnly
                      ? " Ajoutée à votre compte uniquement — la base globale n'est pas modifiée."
                      : " Visible par tous les utilisateurs après enregistrement.")}
                </p>
              </div>
              <button
                onClick={() => {
                  setEditing(null);
                  setIsCreating(false);
                  setModalError(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {modalError}
              </div>
            )}

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="font-semibold text-slate-700">
                  Code unique
                  <input
                    value={editing.code}
                    disabled={!isCreating}
                    onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                    placeholder="Ex: TOURT_TOURN"
                    className={`mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs ${
                      !isCreating ? "bg-slate-100 text-slate-500" : ""
                    }`}
                  />
                </label>
                <label className="font-semibold text-slate-700">
                  Catégorie
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as IngredientCategory })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-normal"
                  >
                    <option value="forage">Fourrage</option>
                    <option value="concentrate">Concentré</option>
                    <option value="byproduct">Sous-produit</option>
                    <option value="mineral_cmv">Minéral / CMV</option>
                    <option value="urea_additive">Urée / Additif</option>
                  </select>
                </label>
                <label className="font-semibold text-slate-700">
                  % MS
                  <input
                    type="number" step="0.1" value={editing.dmPct}
                    onChange={(e) => updateNum("dmPct", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums"
                  />
                </label>
                <label className="font-semibold text-slate-700">
                  Prix réf. (/kg brut)
                  <input
                    type="number" step="0.5" value={editing.priceDzdKg}
                    onChange={(e) => updateNum("priceDzdKg", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums"
                  />
                </label>
                <label className="col-span-2 sm:col-span-4 font-semibold text-slate-700">
                  Nom de la matière première
                  <input
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="Ex: Tourteau de tournesol décortiqué"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-normal"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <div className="mb-2 text-[11px] font-bold uppercase text-emerald-900">
                  Référentiel INRA (France) — par kg MS
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <NumField label="UFL" step="0.01" value={editing.ufl} onChange={(v) => updateNum("ufl", v)} />
                  <NumField label="UFV" step="0.01" value={editing.ufv} onChange={(v) => updateNum("ufv", v)} />
                  <NumField label="PDIN (g)" step="1" value={editing.pdinG} onChange={(v) => updateNum("pdinG", v)} />
                  <NumField label="PDIE (g)" step="1" value={editing.pdieG} onChange={(v) => updateNum("pdieG", v)} />
                  <NumField label="UEL" step="0.01" value={editing.uel} onChange={(v) => updateNum("uel", v)} />
                  <NumField label="UEB" step="0.01" value={editing.ueb} onChange={(v) => updateNum("ueb", v)} />
                  <NumField label="UEM" step="0.01" value={editing.uem} onChange={(v) => updateNum("uem", v)} />
                  <NumField label="Cellulose brute (%)" step="0.1" value={editing.crudeFiberPct} onChange={(v) => updateNum("crudeFiberPct", v)} />
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                <div className="mb-2 text-[11px] font-bold uppercase text-amber-900">
                  Référentiel FEDNA (Espagne) — par kg MS
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <NumField label="ENl (Mcal/kg)" step="0.01" value={editing.fednaEnlMcal} onChange={(v) => updateNum("fednaEnlMcal", v)} />
                  <NumField label="EM (Mcal/kg)" step="0.01" value={editing.fednaEmMcal} onChange={(v) => updateNum("fednaEmMcal", v)} />
                  <NumField label="PB (g/kg MS)" step="1" value={editing.fednaPbG} onChange={(v) => updateNum("fednaPbG", v)} />
                  <NumField label="PDIA (g/kg MS)" step="1" value={editing.fednaPdiaG} onChange={(v) => updateNum("fednaPdiaG", v)} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 text-[11px] font-bold uppercase text-slate-700">
                  Fibres, Amidon & Minéraux (communs INRA / FEDNA)
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <NumField label="NDF (%)" step="0.1" value={editing.ndfPct} onChange={(v) => updateNum("ndfPct", v)} />
                  <NumField label="ADF (%)" step="0.1" value={editing.adfPct} onChange={(v) => updateNum("adfPct", v)} />
                  <NumField label="Amidon (%)" step="0.1" value={editing.starchPct} onChange={(v) => updateNum("starchPct", v)} />
                  <NumField label="Ca (g/kg MS)" step="0.1" value={editing.caG} onChange={(v) => updateNum("caG", v)} />
                  <NumField label="P (g/kg MS)" step="0.1" value={editing.pG} onChange={(v) => updateNum("pG", v)} />
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase text-sky-900">
                    Électrolytes &amp; BACA (mEq/kg MS)
                  </span>
                  {(() => {
                    const liveBaca = computeBacaMeq(editing);
                    return (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                          liveBaca > 0
                            ? "bg-emerald-100 text-emerald-800"
                            : liveBaca < 0
                              ? "bg-rose-100 text-rose-800"
                              : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        BACA : {formatBaca(liveBaca)} mEq/kg MS
                      </span>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <NumField label="Na (g/kg MS)" step="0.01" value={editing.naG ?? 0} onChange={(v) => updateNum("naG", v)} />
                  <NumField label="K (g/kg MS)" step="0.01" value={editing.kG ?? 0} onChange={(v) => updateNum("kG", v)} />
                  <NumField label="Cl (g/kg MS)" step="0.01" value={editing.clG ?? 0} onChange={(v) => updateNum("clG", v)} />
                  <NumField label="S (g/kg MS)" step="0.01" value={editing.sG ?? 0} onChange={(v) => updateNum("sG", v)} />
                </div>
              </div>

              <label className="block font-semibold text-slate-700">
                Source / Note d&apos;audit (laboratoire, bulletin analyse, édition table FEDNA/INRA)
                <input
                  value={editing.sourceNote || ""}
                  onChange={(e) => setEditing({ ...editing, sourceNote: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                  placeholder="Ex: Vérifié sur table FEDNA 2019 + analyse labo 2026"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
              <div>
                {!isCreating && !editing.isGlobal && onDeleteIngredient && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Supprimer définitivement « ${editing.name} » ?`)) {
                        onDeleteIngredient(editing);
                        setEditing(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer
                  </button>
                )}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  onClick={() => {
                    setEditing(null);
                    setIsCreating(false);
                    setModalError(null);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t.btnCancel}
                </button>
                <button
                  onClick={() => handleSaveModal(false)}
                  className={`rounded-lg px-4 py-2 text-xs font-bold ${
                    readOnly
                      ? "bg-brand-700 text-white hover:bg-brand-800"
                      : "border border-brand-600 text-brand-800 hover:bg-brand-50"
                  }`}
                >
                  {t.btnSave}
                </button>
                {!readOnly && (
                  <button
                    onClick={() => handleSaveModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t.btnSaveVerify}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NumField({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="font-semibold text-slate-700">
      {label}
      <input
        type="number"
        step={step}
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 tabular-nums font-normal"
      />
    </label>
  );
}
