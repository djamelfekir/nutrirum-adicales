"use client";

import { MessageCircle, Printer } from "lucide-react";
import { formatDA, formatNum, getDisplayCurrency, unitDA, unitKg, unitL } from "@/lib/format";
import { computeBacaMeq, evaluateBacaCoverage, getBacaNorm } from "@/lib/inra-local";
import { AnimalProfile, IngredientItem, NutritionalRequirements, RationEvaluation } from "@/lib/types";
import { AlertBanner } from "./AlertBanner";
import { LOCALE_META, Locale, TRANSLATIONS, translateIngredientName } from "@/lib/i18n";

interface RationReportViewProps {
  profile: AnimalProfile;
  requirements: NutritionalRequirements;
  evaluation: RationEvaluation;
  ingredients?: IngredientItem[];
  companyName: string;
  rationName: string;
  isFreeTrial?: boolean;
  onRequestUpgrade?: () => void;
  locale?: Locale;
  generatedByEmail?: string;
}

export function RationReportView({
  profile,
  requirements,
  evaluation,
  ingredients = [],
  companyName,
  rationName,
  isFreeTrial = false,
  onRequestUpgrade,
  locale = "fr",
  generatedByEmail,
}: RationReportViewProps) {
  const t = TRANSLATIONS[locale];
  const dateLocale =
    locale === "ar" ? "ar-DZ" : locale === "es" ? "es-ES" : locale === "en" ? "en-GB" : "fr-DZ";
  const today = new Date().toLocaleDateString(dateLocale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const buildWhatsAppUrl = () => {
    const linesText = evaluation.lines
      .map(
        (l) =>
          `• ${translateIngredientName(l.code, l.name, locale)} : ${formatNum(l.qtyAsFedKg, 2, locale)} ${unitKg(locale)} (${formatNum(l.batchAsFedKg, 1, locale)} ${unitKg(locale)} ${t.kpiBatch})`
      )
      .join("\n");
    const msg =
      `NutriRum by ADICALES (${requirements.standard})\n` +
      `${rationName} — ${profile.farmName || "—"} (${profile.headCount} ${t.heads})\n` +
      `${today}\n\n` +
      `${t.reportComposition}:\n${linesText}\n\n` +
      `${t.reportTotal}: ${formatNum(evaluation.totalAsFedKg, 2, locale)} ${unitKg(locale)} (${formatNum(evaluation.totalDmKg, 2, locale)} ${t.colDmKg})\n` +
      `${t.kpiCostHead}: ${formatDA(evaluation.costPerHeadDay, 2, locale)}\n` +
      (evaluation.costPerLiterMilk !== null
        ? `${t.reportCostLiter}: ${formatNum(evaluation.costPerLiterMilk, 2, locale)} ${unitDA(locale)}/${unitL(locale)}\n`
        : "") +
      (evaluation.iofcPerHeadDay !== null
        ? `IOFC: ${formatDA(evaluation.iofcPerHeadDay, 2, locale)} / ${t.heads}\n`
        : "") +
      (isFreeTrial ? `\n[TEST / FREE VERSION]` : `\nwww.adicales.com`);
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const ingByCode = new Map(ingredients.map((i) => [i.code, i]));
  let totalUfl = 0;
  let totalUfv = 0;
  let totalEnl = 0;
  let totalEm = 0;
  for (const line of evaluation.lines) {
    const ing = ingByCode.get(line.code);
    if (!ing) continue;
    totalUfl += line.qtyDmKg * ing.ufl;
    totalUfv += line.qtyDmKg * ing.ufv;
    totalEnl += line.qtyDmKg * ing.fednaEnlMcal;
    totalEm += line.qtyDmKg * ing.fednaEmMcal;
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {t.reportReadyTitle}
            {isFreeTrial && (
              <span className="ms-2 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200">
                {t.watermarkBadge}
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500">
            {isFreeTrial ? t.reportFreeNote : t.reportProNote}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isFreeTrial && onRequestUpgrade && (
            <button
              onClick={onRequestUpgrade}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              {t.removeWatermark}
            </button>
          )}
          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-800"
          >
            <Printer className="h-4 w-4" />
            {t.exportPdfBtn}
          </button>
        </div>
      </div>

      {/* Feuille A4 */}
      <article
        dir={LOCALE_META[locale].dir}
        className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 print:max-w-none print:border-0 print:p-0 print:shadow-none"
      >
        {isFreeTrial && (
          <div
            aria-hidden="true"
            className="pdf-watermark pointer-events-none absolute inset-0 z-20 grid grid-cols-2 grid-rows-4 place-items-center overflow-hidden select-none print:fixed"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <span
                key={idx}
                className="-rotate-[32deg] text-4xl font-black tracking-[0.22em] text-red-600/20 sm:text-5xl"
              >
                TEST
              </span>
            ))}
          </div>
        )}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#77bc1f] pb-4">
          <div className="space-y-1.5">
            <img
              src="/images/adicales-logo.png"
              alt="Sarl Adicales Algerie"
              className="h-10 w-auto object-contain"
            />
            <div className="text-sm font-extrabold tracking-tight text-slate-900">
              NutriRum <span className="text-brand-700">by ADICALES</span>
            </div>
            <div className="text-[11px] text-slate-500">
              {companyName ? `${companyName} — ` : ""}{t.reportSubtitle} <strong>{requirements.standard}</strong> ({t.reportAsFedNote})
            </div>
          </div>
          <div className="text-end text-xs text-slate-600">
            <div className="font-bold text-slate-900">{rationName}</div>
            <div>{t.reportFarm} : {profile.farmName || "—"}</div>
            <div>
              {t.reportLot} : {profile.name} ({profile.headCount} {t.heads})
            </div>
            <div>{t.reportDate} : {today}</div>
          </div>
        </header>

        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
              {t.kpiCostHead}
            </div>
            <div className="mt-1 text-lg font-extrabold text-emerald-900 tabular-nums">
              {formatDA(evaluation.costPerHeadDay, 2, locale)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {t.kpiBatch} ({profile.headCount})
            </div>
            <div className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
              {formatDA(evaluation.costPerBatchDay, 0, locale)}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
              {t.reportCostLiter}
            </div>
            <div className="mt-1 text-lg font-extrabold text-emerald-900 tabular-nums">
              {evaluation.costPerLiterMilk !== null
                ? `${formatNum(evaluation.costPerLiterMilk, 2, locale)} ${unitDA(locale)}/${unitL(locale)}`
                : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {t.reportDistHead}
            </div>
            <div className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
              {formatNum(evaluation.totalAsFedKg, 2, locale)} {unitKg(locale)}
            </div>
            <div className="text-[11px] text-slate-500">{formatNum(evaluation.totalDmKg, 2, locale)} {t.colDmKg}</div>
          </div>
        </section>

        <section className="mt-6">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-800">
            {t.reportComposition}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[11px] print:text-[9px]">
              <thead>
                <tr className="bg-brand-700 text-white">
                  <th className="rounded-ss-lg px-2 py-2 text-start">{t.colIngredient}</th>
                  <th className="px-1.5 py-2 text-end">{t.colAsFed}</th>
                  <th className="px-1.5 py-2 text-end">{t.colDmKg}</th>
                  <th className="px-1.5 py-2 text-end">{t.colDmPct}</th>
                  <th className="px-1.5 py-2 text-end">{t.reportTotalLot} ({profile.headCount})</th>
                  <th className="px-1.5 py-2 text-end">{t.colCostDay}</th>
                  {requirements.standard === "INRA" ? (
                    <>
                      <th className="px-1.5 py-2 text-end">UFL</th>
                      <th className="px-1.5 py-2 text-end">UFV</th>
                      <th className="px-1.5 py-2 text-end">PDIN</th>
                      <th className="px-1.5 py-2 text-end">PDIE</th>
                      <th className="px-1.5 py-2 text-end">CB %</th>
                      <th className="px-1.5 py-2 text-end">NDF</th>
                      <th className="px-1.5 py-2 text-end">ADF</th>
                      <th className="px-1.5 py-2 text-end">Amid.%</th>
                      <th className="px-1.5 py-2 text-end">Ca g</th>
                      <th className="px-1.5 py-2 text-end">P g</th>
                      <th className="rounded-se-lg px-1.5 py-2 text-end">BACA</th>
                    </>
                  ) : (
                    <>
                      <th className="px-1.5 py-2 text-end">ENl</th>
                      <th className="px-1.5 py-2 text-end">EM</th>
                      <th className="px-1.5 py-2 text-end">PB</th>
                      <th className="px-1.5 py-2 text-end">PDIA</th>
                      <th className="px-1.5 py-2 text-end">NDF</th>
                      <th className="px-1.5 py-2 text-end">ADF</th>
                      <th className="px-1.5 py-2 text-end">Amid.%</th>
                      <th className="px-1.5 py-2 text-end">Ca g</th>
                      <th className="px-1.5 py-2 text-end">P g</th>
                      <th className="rounded-se-lg px-1.5 py-2 text-end">BACA</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {evaluation.lines.map((line) => {
                  const ing = ingByCode.get(line.code);
                  const baca = ing ? computeBacaMeq(ing) : null;
                  return (
                    <tr key={line.code} className="border-b border-slate-200">
                      <td className="px-2 py-1.5 font-medium text-slate-800">
                        {translateIngredientName(line.code, line.name, locale)}
                      </td>
                      <td className="px-1.5 py-1.5 text-end font-bold tabular-nums text-slate-900">
                        {formatNum(line.qtyAsFedKg)}
                      </td>
                      <td className="px-1.5 py-1.5 text-end tabular-nums text-slate-600">
                        {formatNum(line.qtyDmKg)}
                      </td>
                      <td className="px-1.5 py-1.5 text-end tabular-nums text-slate-600">
                        {formatNum(line.pctDm, 1)}%
                      </td>
                      <td className="px-1.5 py-1.5 text-end font-semibold tabular-nums text-slate-800">
                        {formatNum(line.batchAsFedKg, 1, locale)} {unitKg(locale)}
                      </td>
                      <td className="px-1.5 py-1.5 text-end tabular-nums text-slate-700">
                        {formatDA(line.costPerHeadDay, 2, locale)}
                      </td>
                      {requirements.standard === "INRA" ? (
                        <>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.ufl.toFixed(2) : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.ufv.toFixed(2) : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.pdinG : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.pdieG : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? `${ing.crudeFiberPct}%` : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.ndfPct : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.adfPct : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? `${ing.starchPct}%` : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.caG : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.pG : "—"}</td>
                          <td
                            className={`px-1.5 py-1.5 text-end font-bold tabular-nums ${
                              baca !== null && baca > 0
                                ? "text-emerald-700"
                                : baca !== null && baca < 0
                                  ? "text-rose-700"
                                  : "text-slate-500"
                            }`}
                          >
                            {baca === null ? "—" : baca > 0 ? `+${baca}` : baca}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.fednaEnlMcal.toFixed(2) : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.fednaEmMcal.toFixed(2) : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.fednaPbG : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.fednaPdiaG : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.ndfPct : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.adfPct : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? `${ing.starchPct}%` : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.caG : "—"}</td>
                          <td className="px-1.5 py-1.5 text-end tabular-nums">{ing ? ing.pG : "—"}</td>
                          <td
                            className={`px-1.5 py-1.5 text-end font-bold tabular-nums ${
                              baca !== null && baca > 0
                                ? "text-emerald-700"
                                : baca !== null && baca < 0
                                  ? "text-rose-700"
                                  : "text-slate-500"
                            }`}
                          >
                            {baca === null ? "—" : baca > 0 ? `+${baca}` : baca}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-brand-700 bg-brand-50 font-bold">
                  <td className="px-2 py-2">{t.reportTotal}</td>
                  <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.totalAsFedKg, 2, locale)} {unitKg(locale)}</td>
                  <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.totalDmKg, 2, locale)} {unitKg(locale)}</td>
                  <td className="px-1.5 py-2 text-end tabular-nums">100,0%</td>
                  <td className="px-1.5 py-2 text-end tabular-nums">
                    {formatNum(evaluation.totalAsFedKg * profile.headCount, 1, locale)} {unitKg(locale)}
                  </td>
                  <td className="px-1.5 py-2 text-end tabular-nums">{formatDA(evaluation.costPerHeadDay, 2, locale)}</td>
                  {requirements.standard === "INRA" ? (
                    <>
                      <td className="px-1.5 py-2 text-end tabular-nums">{totalUfl.toFixed(2)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{totalUfv.toFixed(2)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.proteinPrimarySupplyG, 0, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.proteinSecondarySupplyG, 0, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.cbPctDm, 1, locale)}%</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.ndfPctDm, 1, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.adfPctDm, 1, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.starchPctDm, 1, locale)}%</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.caSupplyG, 1, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.pSupplyG, 1, locale)}</td>
                      <td
                        className={`px-1.5 py-2 text-end font-extrabold tabular-nums ${
                          evaluation.dcadMeqKgDm > 0
                            ? "text-emerald-700"
                            : evaluation.dcadMeqKgDm < 0
                              ? "text-rose-700"
                              : "text-slate-600"
                        }`}
                      >
                        {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-1.5 py-2 text-end tabular-nums">{totalEnl.toFixed(2)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{totalEm.toFixed(2)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.proteinPrimarySupplyG, 0, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.proteinSecondarySupplyG, 0, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.ndfPctDm, 1, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.adfPctDm, 1, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.starchPctDm, 1, locale)}%</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.caSupplyG, 1, locale)}</td>
                      <td className="px-1.5 py-2 text-end tabular-nums">{formatNum(evaluation.pSupplyG, 1, locale)}</td>
                      <td
                        className={`px-1.5 py-2 text-end font-extrabold tabular-nums ${
                          evaluation.dcadMeqKgDm > 0
                            ? "text-emerald-700"
                            : evaluation.dcadMeqKgDm < 0
                              ? "text-rose-700"
                              : "text-slate-600"
                        }`}
                      >
                        {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
                      </td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3.5 text-xs">
            <h4 className="mb-2 font-bold uppercase tracking-wide text-brand-800">
              {t.coverageTitle} ({requirements.standard})
            </h4>
            <div className="grid grid-cols-2 gap-y-1.5 tabular-nums">
              <span>{requirements.energyUnit} : {evaluation.energySupply} / {requirements.energyNeed}</span>
              <span className="text-end font-bold">{evaluation.coveragePct[requirements.energyUnit]}%</span>
              <span>{requirements.proteinPrimaryLabel} : {evaluation.proteinPrimarySupplyG} / {requirements.proteinPrimaryNeedG} g</span>
              <span className="text-end font-bold">{evaluation.coveragePct[requirements.proteinPrimaryLabel]}%</span>
              <span>{requirements.proteinSecondaryLabel} : {evaluation.proteinSecondarySupplyG} / {requirements.proteinSecondaryNeedG} g</span>
              <span className="text-end font-bold">{evaluation.coveragePct[requirements.proteinSecondaryLabel]}%</span>
              <span>Ca : {evaluation.caSupplyG} / {requirements.caNeedG} g</span>
              <span className="text-end font-bold">{evaluation.coveragePct.Ca}%</span>
              <span>P : {evaluation.pSupplyG} / {requirements.pNeedG} g</span>
              <span className="text-end font-bold">{evaluation.coveragePct.P}%</span>
              <span>{t.intakeCap} ({requirements.intakeUnit}) : {evaluation.intakeEffective} / {requirements.maxIntake}</span>
              <span className="text-end font-bold">{evaluation.coveragePct[requirements.intakeUnit]}%</span>
              {(() => {
                const bacaNorm = getBacaNorm(profile);
                const bacaEval = evaluateBacaCoverage(evaluation.dcadMeqKgDm, bacaNorm);
                const fmtS = (v: number) => (v > 0 ? `+${v}` : String(v));
                return (
                  <>
                    <span>BACA (mEq/kg MS) : {fmtS(evaluation.dcadMeqKgDm)} / {fmtS(bacaNorm.target)}</span>
                    <span className="text-end font-bold">{bacaEval.pct}%</span>
                  </>
                );
              })()}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 text-xs">
            <h4 className="mb-2 font-bold uppercase tracking-wide text-brand-800">
              {t.reportRuminal}
            </h4>
            <div className="grid grid-cols-2 gap-y-1.5 tabular-nums">
              <span>{t.kpiForages}</span>
              <span className="text-end font-semibold">{evaluation.foragePctDm}% MS</span>
              <span>{requirements.standard === "FEDNA" ? "NDF (min " + requirements.minNdfPctDm + "%)" : "CB (min " + requirements.minCbPctDm + "%)"}</span>
              <span className="text-end font-semibold">
                {requirements.standard === "FEDNA" ? evaluation.ndfPctDm : evaluation.cbPctDm}% MS
              </span>
              <span>{requirements.standard === "FEDNA" ? "ADF (min " + requirements.minAdfPctDm + "%)" : "NDF (min " + requirements.minNdfPctDm + "%)"}</span>
              <span className="text-end font-semibold">
                {requirements.standard === "FEDNA" ? evaluation.adfPctDm : evaluation.ndfPctDm}% MS
              </span>
              <span>{requirements.standard === "FEDNA" ? "Almidón" : "Amidon"} (max {requirements.maxStarchPctDm}%)</span>
              <span className="text-end font-semibold">{evaluation.starchPctDm}% MS</span>
              <span>NDF fourrager (min {requirements.minForageNdfPctDm ?? 19}%)</span>
              <span className="text-end font-semibold">{evaluation.forageNdfPctDm ?? "—"}% MS</span>
              <span>MG / Lipides EE (max {requirements.maxEePctDm ?? 5.5}%)</span>
              <span className="text-end font-semibold">{evaluation.eePctDm}% MS</span>
              {requirements.standard === "INRA" && (
                <>
                  <span>BPR / ΔdMO INRA 2018</span>
                  <span className="text-end font-semibold">
                    {(evaluation.bprGPerKgDm ?? 0) > 0 ? `+${evaluation.bprGPerKgDm}` : evaluation.bprGPerKgDm ?? 0} g/kg MS (Δ {evaluation.deltaDmoTotalPct ?? 0}%)
                  </span>
                </>
              )}
              {profile.species === "dairy_cattle" && (evaluation.lysDiPctPdie ?? 0) > 0 && (
                <>
                  <span>LysDI / MetDI (% PDIE)</span>
                  <span className="text-end font-semibold">{evaluation.lysDiPctPdie}% / {evaluation.metDiPctPdie}%</span>
                </>
              )}
              <span>Ca / P</span>
              <span className="text-end font-semibold">{evaluation.caPRatio ?? "—"}</span>
              <span>{t.reportActiveStd}</span>
              <span className="text-end font-semibold">{requirements.standard}</span>
            </div>
          </div>
        </section>

        <section className="mt-5">
          <AlertBanner alerts={evaluation.alerts} locale={locale} />
        </section>

        <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-500">
          <span>
            © NutriRum by ADICALES — Sarl Adicales Algerie · www.adicales.com ({t.reportCurrencyNote.replace(/DZD/g, getDisplayCurrency()).replace(/دج/g, unitDA(locale))})
            {generatedByEmail ? ` · Émis pour : ${generatedByEmail}` : ""}
          </span>
          <span>{requirements.standard} — {t.reportHumidityNote}</span>
        </footer>
      </article>
    </div>
  );
}
