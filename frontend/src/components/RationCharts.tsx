"use client";

import { formatDA, formatNum, unitDA } from "@/lib/format";
import { Locale, translateIngredientName } from "@/lib/i18n";
import { RationEvaluation } from "@/lib/types";

const COLORS = [
  "#15803d", "#77bc1f", "#0284c7", "#d97706", "#7c3aed", "#dc2626", "#64748b",
];

export function RationCharts({
  evaluation,
  locale = "fr",
}: {
  evaluation: RationEvaluation;
  locale?: Locale;
}) {
  const sorted = [...evaluation.lines]
    .filter((l) => l.costPerHeadDay > 0)
    .sort((a, b) => b.costPerHeadDay - a.costPerHeadDay);

  const top = sorted.slice(0, 5);
  const restCost = sorted.slice(5).reduce((s, l) => s + l.costPerHeadDay, 0);
  const segments = [
    ...top.map((l, i) => ({
      label: translateIngredientName(l.code, l.name, locale),
      cost: l.costPerHeadDay,
      color: COLORS[i % COLORS.length],
    })),
    ...(restCost > 0
      ? [
          {
            label: locale === "ar" ? "مواد أخرى" : locale === "en" ? "Others" : "Autres",
            cost: restCost,
            color: "#94a3b8",
          },
        ]
      : []),
  ];

  const totalCost = Math.max(0.01, evaluation.costPerHeadDay);
  const r = 42;
  const circ = 2 * Math.PI * r;
  let cumulative = 0;

  const foragePct = Math.min(100, Math.max(0, evaluation.foragePctDm));
  const concPct = Math.max(0, 100 - foragePct);

  const costTitle =
    locale === "ar"
      ? `توزيع التكلفة اليومية (${unitDA(locale)})`
      : locale === "en"
        ? `Daily cost breakdown (${unitDA(locale)})`
        : `Répartition du coût (${unitDA(locale)})`;
  const ratioTitle =
    locale === "ar"
      ? "نسبة الأعلاف الخشنة / المركزة (% مادة جافة)"
      : locale === "en"
        ? "Forage / Concentrate ratio (% DM)"
        : "Ratio Fourrages / Concentrés (% MS)";

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Donut répartition des coûts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-3 text-xs font-bold text-slate-900 dark:text-white">{costTitle}</h3>
        <div className="flex flex-wrap items-center gap-4">
          <svg viewBox="0 0 110 110" className="h-28 w-28 shrink-0 -rotate-90">
            <circle cx="55" cy="55" r={r} fill="none" stroke="#e2e8f0" strokeWidth="16" />
            {segments.map((seg) => {
              const frac = seg.cost / totalCost;
              const dash = frac * circ;
              const offset = -cumulative * circ;
              cumulative += frac;
              return (
                <circle
                  key={seg.label}
                  cx="55"
                  cy="55"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={offset}
                />
              );
            })}
          </svg>
          <ul className="min-w-[140px] flex-1 space-y-1.5 text-[11px]">
            {segments.map((seg) => (
              <li key={seg.label} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate">{seg.label}</span>
                </span>
                <span className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-white">
                  {Math.round((seg.cost / totalCost) * 100)}% · {formatDA(seg.cost, 0, locale)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Ratio Fourrages / Concentrés + BACA / EE / Sucres */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="mb-3 text-xs font-bold text-slate-900 dark:text-white">{ratioTitle}</h3>
          <div className="flex h-6 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="flex items-center justify-center bg-brand-700 text-[10px] font-bold text-white transition-all"
              style={{ width: `${foragePct}%` }}
            >
              {foragePct >= 18 ? `${formatNum(foragePct, 0, locale)}%` : ""}
            </div>
            <div
              className="flex items-center justify-center bg-amber-500 text-[10px] font-bold text-slate-950 transition-all"
              style={{ width: `${concPct}%` }}
            >
              {concPct >= 18 ? `${formatNum(concPct, 0, locale)}%` : ""}
            </div>
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
            <span>
              ● {locale === "ar" ? "خشنة" : locale === "en" ? "Forages" : "Fourrages"} :{" "}
              <strong>{formatNum(foragePct, 1, locale)}%</strong>
            </span>
            <span>
              ● {locale === "ar" ? "مركزة/معادن" : locale === "en" ? "Conc./Min." : "Conc./Min."} :{" "}
              <strong>{formatNum(concPct, 1, locale)}%</strong>
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-[11px] dark:border-slate-800">
          <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
            <div className="text-slate-500 dark:text-slate-400">
              {locale === "ar" ? "الدهون EE" : "EE (MG)"}
            </div>
            <div className="font-extrabold tabular-nums text-slate-900 dark:text-white">
              {formatNum(evaluation.eePctDm, 1, locale)}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
            <div className="text-slate-500 dark:text-slate-400">
              {locale === "ar" ? "السكريات" : locale === "en" ? "Sugars" : "Sucres"}
            </div>
            <div className="font-extrabold tabular-nums text-slate-900 dark:text-white">
              {formatNum(evaluation.sugarsPctDm, 1, locale)}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
            <div className="text-slate-500 dark:text-slate-400">BACA/DCAD</div>
            <div
              className={`font-extrabold tabular-nums ${
                evaluation.dcadMeqKgDm >= 200
                  ? "text-emerald-700"
                  : evaluation.dcadMeqKgDm < 0
                    ? "text-sky-700"
                    : "text-amber-700"
              }`}
            >
              {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
