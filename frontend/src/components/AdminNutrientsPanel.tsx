"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { IngredientCategory, IngredientItem } from "@/lib/types";
import { computeBacaMeq } from "@/lib/inra-local";
import { Locale, TRANSLATIONS, translateCategory, translateIngredientName } from "@/lib/i18n";

function formatBaca(val: number): string {
  return val > 0 ? `+${val}` : String(val);
}

interface AdminNutrientsPanelProps {
  ingredients: IngredientItem[];
  onUpdateIngredient: (updated: IngredientItem) => void;
  onCreateIngredient?: (created: IngredientItem) => void;
  onDeleteIngredient?: (item: IngredientItem) => void;
  onVerifyAll: () => void;
  locale?: Locale;
  readOnly?: boolean;
}

type StatusFilter = "all" | "pending" | "verified";
type ViewMode = "all" | "INRA" | "FEDNA";

export function AdminNutrientsPanel({
  ingredients,
  onUpdateIngredient,
  onCreateIngredient,
  onDeleteIngredient,
  onVerifyAll,
  locale = "fr",
  readOnly = false,
}: AdminNutrientsPanelProps) {
  const t = TRANSLATIONS[locale];
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [editing, setEditing] = useState<IngredientItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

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

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(ingredients, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nutrirum_adicales_catalog.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveModal = (markVerified: boolean) => {
    if (readOnly || !editing) return;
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
      verificationStatus: markVerified ? "verified" : editing.verificationStatus,
      verifiedAt: markVerified ? new Date().toLocaleDateString("fr-DZ") : editing.verifiedAt,
    };
    if (isCreating && onCreateIngredient) {
      onCreateIngredient(finalItem);
    } else {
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

          {!readOnly && (
            <div className="flex flex-wrap gap-2">
              {onCreateIngredient && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#77bc1f] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#66a319]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter une matière première
                </button>
              )}
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportCsv}
              </button>
              <button
                onClick={exportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportJson}
              </button>
              <button
                onClick={onVerifyAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.verifyAll}
              </button>
            </div>
          )}
        </div>

        {/* Barre de progression de vérification (super admin uniquement) */}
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
                {!readOnly && <th className="px-3 py-2.5 text-right font-bold">Action</th>}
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
                  {!readOnly && (
                    <td className="px-3 py-2 text-right">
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
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de vérification / édition complète (super admin uniquement) */}
      {!readOnly && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {isCreating
                    ? "Nouvelle matière première (globale)"
                    : `Fiche nutritionnelle complète — ${editing.name}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Toutes les valeurs nutritionnelles sont exprimées <strong>par kg de Matière Sèche (MS)</strong>.
                  {isCreating && " Visible par tous les utilisateurs après enregistrement."}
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
                  className="rounded-lg border border-brand-600 px-4 py-2 text-xs font-bold text-brand-800 hover:bg-brand-50"
                >
                  {t.btnSave}
                </button>
                <button
                  onClick={() => handleSaveModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {t.btnSaveVerify}
                </button>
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
