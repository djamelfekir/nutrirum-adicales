"use client";

import { useMemo, useState } from "react";
import {
  BookmarkPlus,
  Droplets,
  History,
  Package,
  RotateCcw,
  Trash2,
  Truck,
} from "lucide-react";
import { formatDA, formatNum, unitDA, unitKg } from "@/lib/format";
import { Locale, translateIngredientName } from "@/lib/i18n";
import {
  AnimalProfile,
  IngredientItem,
  RationEvaluation,
  SavedRationSnapshot,
} from "@/lib/types";

interface FieldToolsPanelProps {
  profile: AnimalProfile;
  ingredients: IngredientItem[];
  quantities: Record<string, number>;
  evaluation: RationEvaluation;
  history: SavedRationSnapshot[];
  locale: Locale;
  onApplyMoistureFix: (code: string, newAsFedKg: number, newDmPct: number) => void;
  onSaveToHistory: (name: string) => void;
  onLoadFromHistory: (snap: SavedRationSnapshot) => void;
  onDeleteHistory: (id: string) => void;
}

export function FieldToolsPanel({
  profile,
  ingredients,
  quantities,
  evaluation,
  history,
  locale,
  onApplyMoistureFix,
  onSaveToHistory,
  onLoadFromHistory,
  onDeleteHistory,
}: FieldToolsPanelProps) {
  // 1. Plan de commande (30 / 60 / 90 j)
  const [supplyDays, setSupplyDays] = useState<30 | 60 | 90>(30);

  // 2. Mélangeuse TMR
  const [cowsPerBatch, setCowsPerBatch] = useState<number>(Math.min(20, Math.max(1, profile.headCount)));
  const [batchesPerDay, setBatchesPerDay] = useState<number>(1);

  // 3. Correcteur d'humidité ensilage / fourrage humide
  const wetForages = useMemo(
    () => ingredients.filter((i) => i.category === "forage" && i.dmPct < 60),
    [ingredients]
  );
  const [selectedWetCode, setSelectedWetCode] = useState<string>(wetForages[0]?.code || "ENS_MAIS");
  const selectedWet = ingredients.find((i) => i.code === selectedWetCode) || wetForages[0];
  const [measuredDmPct, setMeasuredDmPct] = useState<number>(selectedWet ? Math.max(15, selectedWet.dmPct - 4) : 29);

  // 4. Historique
  const [snapName, setSnapName] = useState("");

  // Ordre TMR recommandé : 1. Fourrages secs/paille, 2. Concentrés/Coproduits/Minéraux, 3. Ensilages humides
  const tmrOrder = useMemo(() => {
    const stepRank = (code: string): number => {
      const ing = ingredients.find((i) => i.code === code);
      if (!ing) return 2;
      if (ing.category === "forage" && ing.dmPct >= 60) return 1;
      if (ing.category === "forage" && ing.dmPct < 60) return 3;
      return 2;
    };
    const items = evaluation.lines
      .map((l) => ({
        ...l,
        rank: stepRank(l.code),
        loadKg: l.qtyAsFedKg * cowsPerBatch,
      }))
      .sort((a, b) => a.rank - b.rank || b.loadKg - a.loadKg);

    let cumulative = 0;
    return items.map((item) => {
      cumulative += item.loadKg;
      return { ...item, cumulativeKg: cumulative };
    });
  }, [evaluation.lines, ingredients, cowsPerBatch]);

  const currentWetQty = selectedWet ? quantities[selectedWet.code] ?? 0 : 0;
  const currentWetDmKg = selectedWet ? currentWetQty * (selectedWet.dmPct / 100) : 0;
  const correctedAsFedKg =
    selectedWet && measuredDmPct > 5 ? currentWetDmKg / (measuredDmPct / 100) : currentWetQty;

  const isAr = locale === "ar";
  const isEn = locale === "en";

  return (
    <div className="space-y-6">
      {/* 1. Plan de commande / Stocks */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isAr
                  ? "خطة التموين والمخزون للقطيع"
                  : isEn
                    ? "Herd Supply & Purchasing Plan"
                    : "Plan de commande & Stocks du lot"}
              </h2>
              <p className="text-xs text-slate-500">
                {profile.headCount} {isAr ? "رأس" : isEn ? "heads" : "têtes"} · {supplyDays}{" "}
                {isAr ? "يوماً" : isEn ? "days" : "jours"}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold dark:bg-slate-800">
            {([30, 60, 90] as const).map((d) => (
              <button
                key={d}
                onClick={() => setSupplyDays(d)}
                className={`rounded-lg px-3 py-1 transition ${
                  supplyDays === d
                    ? "bg-white text-brand-800 shadow-sm dark:bg-slate-950 dark:text-[#9ee146]"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                {d} {isAr ? "يوم" : isEn ? "d" : "j"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-3 py-2 text-start">{isAr ? "المادة الأولية" : isEn ? "Ingredient" : "Ingrédient"}</th>
                <th className="px-2 py-2 text-end">{isAr ? "الكمية (كغ)" : isEn ? "Total (kg)" : "Total (kg)"}</th>
                <th className="px-2 py-2 text-end">{isAr ? "قنطار (q)" : "Quintaux (q)"}</th>
                <th className="px-2 py-2 text-end">{isAr ? "طن (t)" : "Tonnes (t)"}</th>
                <th className="px-3 py-2 text-end">{isAr ? "الميزانية" : isEn ? "Budget" : "Budget"} ({unitDA(locale)})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
              {evaluation.lines.map((l) => {
                const totalKg = l.batchAsFedKg * supplyDays;
                const budget = l.costPerHeadDay * profile.headCount * supplyDays;
                return (
                  <tr key={l.code}>
                    <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">
                      {translateIngredientName(l.code, l.name, locale)}
                    </td>
                    <td className="px-2 py-2 text-end">{formatNum(totalKg, 0, locale)} {unitKg(locale)}</td>
                    <td className="px-2 py-2 text-end font-semibold text-slate-700 dark:text-slate-200">
                      {formatNum(totalKg / 100, 1, locale)}
                    </td>
                    <td className="px-2 py-2 text-end font-bold text-brand-800 dark:text-[#9ee146]">
                      {formatNum(totalKg / 1000, 2, locale)} t
                    </td>
                    <td className="px-3 py-2 text-end font-bold">{formatDA(budget, 0, locale)}</td>
                  </tr>
                );
              })}
              <tr className="border-t-2 border-brand-700 bg-brand-50 font-extrabold dark:bg-brand-900/30">
                <td className="px-3 py-2">{isAr ? "المجموع" : "TOTAL"}</td>
                <td className="px-2 py-2 text-end">
                  {formatNum(evaluation.totalAsFedKg * profile.headCount * supplyDays, 0, locale)} {unitKg(locale)}
                </td>
                <td className="px-2 py-2 text-end">
                  {formatNum((evaluation.totalAsFedKg * profile.headCount * supplyDays) / 100, 1, locale)}
                </td>
                <td className="px-2 py-2 text-end">
                  {formatNum((evaluation.totalAsFedKg * profile.headCount * supplyDays) / 1000, 2, locale)} t
                </td>
                <td className="px-3 py-2 text-end">
                  {formatDA(evaluation.costPerBatchDay * supplyDays, 0, locale)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 2. Mélangeuse TMR */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isAr ? "ترتيب التحميل في الخلاطة (TMR)" : isEn ? "TMR Mixer Loading Order" : "Mélangeuse (TMR) — Ordre de chargement"}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr ? "أوزان تراكمية لميزان الخلاطة" : isEn ? "Cumulative scale weights per mix" : "Poids cumulés pour la pesée de la mélangeuse"}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? "عدد الأبقار / خلطة" : isEn ? "Cows / batch" : "Têtes / tournée"}
              <input
                type="number" min={1} value={cowsPerBatch}
                onChange={(e) => setCowsPerBatch(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              {isAr ? "عدد الخلطات / يوم" : isEn ? "Batches / day" : "Tournées / jour"}
              <input
                type="number" min={1} value={batchesPerDay}
                onChange={(e) => setBatchesPerDay(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 tabular-nums dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-2 py-1.5 text-center">#</th>
                  <th className="px-2 py-1.5 text-start">{isAr ? "المادة" : "Ingrédient"}</th>
                  <th className="px-2 py-1.5 text-end">{isAr ? "للخلطة" : "Chargement"}</th>
                  <th className="px-2 py-1.5 text-end">{isAr ? "تراكمي" : "Cumulé"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                {tmrOrder.map((row, idx) => (
                  <tr key={row.code}>
                    <td className="px-2 py-1.5 text-center">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-800">
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {translateIngredientName(row.code, row.name, locale)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {row.rank === 1
                          ? isAr ? "أعلاف جافة أولاً" : isEn ? "Dry forage first" : "Fourrage sec (1er)"
                          : row.rank === 3
                            ? isAr ? "سيلاج رطب أخيراً" : isEn ? "Wet silage last" : "Ensilage humide (fin)"
                            : isAr ? "مركزات / معادن" : isEn ? "Concentrates / premix" : "Concentrés / CMV"}
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-end font-bold">
                      {formatNum(row.loadKg / batchesPerDay, 1, locale)} {unitKg(locale)}
                    </td>
                    <td className="px-2 py-1.5 text-end font-extrabold text-brand-700 dark:text-[#9ee146]">
                      {formatNum(row.cumulativeKg / batchesPerDay, 1, locale)} {unitKg(locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Correcteur d'humidité d'ensilage */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isAr ? "مصحح رطوبة السيلاج" : isEn ? "Silage Moisture Corrector" : "Correcteur d'humidité d'ensilage"}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr
                  ? "اضبط الوزن الخام عند تغير نسبة المادة الجافة بعد المطر"
                  : isEn
                    ? "Keep dry matter intake constant when silo DM% changes"
                    : "Garde le même apport en kg MS si l'humidité du silo change"}
              </p>
            </div>
          </div>

          {selectedWet && (
            <div className="mt-4 space-y-3 text-xs">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? "اختر العلف الرطب" : isEn ? "Select wet forage" : "Fourrage humide"}
                <select
                  value={selectedWetCode}
                  onChange={(e) => {
                    const c = e.target.value;
                    setSelectedWetCode(c);
                    const found = ingredients.find((i) => i.code === c);
                    if (found) setMeasuredDmPct(Math.max(15, found.dmPct - 4));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-800"
                >
                  {wetForages.map((f) => (
                    <option key={f.code} value={f.code}>
                      {translateIngredientName(f.code, f.name, locale)} ({f.dmPct}% MS)
                    </option>
                  ))}
                </select>
              </label>

              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? "نسبة المادة الجافة المقاسة حالياً (%)" : isEn ? "Measured real DM (%)" : "Nouveau % MS mesuré à la ferme"}
                <input
                  type="number" min={10} max={80} step="0.5"
                  value={measuredDmPct}
                  onChange={(e) => setMeasuredDmPct(Math.min(80, Math.max(10, Number(e.target.value))))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-bold tabular-nums dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-sky-50 p-3 dark:bg-sky-950/40">
                <div>
                  <div className="text-[10px] font-semibold uppercase text-sky-700 dark:text-sky-300">
                    {isAr ? "الحالي" : isEn ? "Current" : "Actuel"} ({selectedWet.dmPct}%)
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold tabular-nums">
                    {formatNum(currentWetQty, 2, locale)} {unitKg(locale)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {formatNum(currentWetDmKg, 2, locale)} {unitKg(locale)} MS
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase text-brand-700 dark:text-[#9ee146]">
                    {isAr ? "الجديد الموصى به" : isEn ? "Recommended" : "Corrigé"} ({measuredDmPct}%)
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-brand-800 tabular-nums dark:text-[#9ee146]">
                    {formatNum(correctedAsFedKg, 2, locale)} {unitKg(locale)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {correctedAsFedKg >= currentWetQty ? "+" : ""}
                    {formatNum(correctedAsFedKg - currentWetQty, 2, locale)} {unitKg(locale)} / {isAr ? "رأس" : "tête"}
                  </div>
                </div>
              </div>

              <button
                onClick={() =>
                  onApplyMoistureFix(
                    selectedWet.code,
                    Math.round(correctedAsFedKg * 100) / 100,
                    measuredDmPct
                  )
                }
                disabled={currentWetQty <= 0}
                className="w-full rounded-xl bg-sky-700 py-2.5 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50"
              >
                {isAr
                  ? "تطبيق التصحيح على العليقة"
                  : isEn
                    ? "Apply moisture fix to ration"
                    : "Appliquer cette correction à la ration"}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* 4. Historique & Duplication des rations */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isAr ? "سجل العلائق المحفوظة" : isEn ? "Saved Ration History" : "Historique des rations & duplication"}
              </h2>
              <p className="text-xs text-slate-500">
                {history.length} {isAr ? "عليقة محفوظة" : isEn ? "saved rations" : "ration(s) archivée(s)"}
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveToHistory(snapName.trim() || `${profile.farmName || "Lot"} — ${new Date().toLocaleDateString("fr-DZ")}`);
              setSnapName("");
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              placeholder={isAr ? "اسم العليقة..." : isEn ? "Ration label..." : "Nom de sauvegarde..."}
              value={snapName}
              onChange={(e) => setSnapName(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {isAr ? "حفظ العليقة الحالية" : isEn ? "Save current" : "Sauvegarder"}
            </button>
          </form>
        </div>

        {history.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2 text-start">{isAr ? "الاسم" : "Nom"}</th>
                  <th className="px-2 py-2 text-center">{isAr ? "المعيار" : "Norme"}</th>
                  <th className="px-2 py-2 text-end">{isAr ? "التكلفة/رأس" : "Coût/tête"}</th>
                  <th className="px-2 py-2 text-end">IOFC</th>
                  <th className="px-2 py-2 text-center">{isAr ? "التاريخ" : "Date"}</th>
                  <th className="px-3 py-2 text-end">{isAr ? "إجراء" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                {history.map((snap) => (
                  <tr key={snap.id}>
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-900 dark:text-white">{snap.name}</div>
                      <div className="text-[10px] text-slate-500">{snap.farmName}</div>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-800">
                        {snap.standard}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-end font-semibold">{formatDA(snap.costPerHeadDay, 2, locale)}</td>
                    <td className="px-2 py-2 text-end font-semibold text-emerald-700">
                      {snap.iofcPerHeadDay !== null ? formatDA(snap.iofcPerHeadDay, 2, locale) : "—"}
                    </td>
                    <td className="px-2 py-2 text-center text-slate-500">{snap.savedAt}</td>
                    <td className="px-3 py-2 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onLoadFromHistory(snap)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          {isAr ? "تحميل" : isEn ? "Load" : "Charger"}
                        </button>
                        <button
                          onClick={() => onDeleteHistory(snap.id)}
                          className="rounded-md border border-slate-200 p-1 text-slate-400 hover:border-red-300 hover:text-red-600"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
