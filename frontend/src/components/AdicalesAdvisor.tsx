"use client";

import { Sparkles } from "lucide-react";
import { Locale } from "@/lib/i18n";
import { AnimalProfile, NutritionalRequirements, RationEvaluation } from "@/lib/types";

interface AdicalesAdvisorProps {
  profile: AnimalProfile;
  requirements: NutritionalRequirements;
  evaluation: RationEvaluation;
  locale?: Locale;
  onApplyCarbCa?: (extraKgAsFed: number) => void;
}

export function AdicalesAdvisor({
  profile,
  requirements,
  evaluation,
  locale = "fr",
  onApplyCarbCa,
}: AdicalesAdvisorProps) {
  const tips: Array<{ id: string; title: string; detail: string; actionKg?: number }> = [];

  const caDeficit = requirements.caNeedG - evaluation.caSupplyG;
  if (caDeficit > 5 || (evaluation.caPRatio !== null && evaluation.caPRatio < requirements.caPMin)) {
    const extraKg = Math.max(0.03, Math.round((Math.max(10, caDeficit) / 376) * 100) / 100);
    tips.push({
      id: "ca",
      title:
        locale === "ar"
          ? "كربونات الكالسيوم Adicales (38% Ca)"
          : locale === "en"
            ? "Adicales Calcium Carbonate (38% Ca)"
            : "Carbonate de Calcium Adicales (38% Ca)",
      detail:
        locale === "ar"
          ? `نقص كالسيوم أو انخفاض نسبة Ca/P. يُنصح بإضافة ~${Math.round(extraKg * 1000)} غ/رأس/يوم.`
          : locale === "en"
            ? `Calcium deficit or low Ca/P ratio. Suggested addition: ~${Math.round(extraKg * 1000)} g/head/day.`
            : `Déficit Ca ou rapport Ca/P bas. Dosage conseillé : +${Math.round(extraKg * 1000)} g/tête/j.`,
      actionKg: extraKg,
    });
  }

  if (evaluation.starchPctDm > requirements.maxStarchPctDm || evaluation.cbPctDm < requirements.minCbPctDm) {
    tips.push({
      id: "buffer",
      title:
        locale === "ar"
          ? "منظم حموضة الكرش (Tampon / Bicarbonate + Ca)"
          : locale === "en"
            ? "Rumen Buffer Solution (Acidosis prevention)"
            : "Tampon ruminal Adicales (prévention acidose)",
      detail:
        locale === "ar"
          ? "خطر حماض مرتفع: يُنصح بإضافة منظم حموضة (100-150 غ/رأس/يوم) مع زيادة الألياف الفعالة."
          : locale === "en"
            ? "High acidosis risk: consider 100–150 g/head/day buffer and increasing effective forage fiber."
            : "Risque d'acidose : envisagez 100 à 150 g/tête/j de tampon ruminal + renfort en fibre efficace.",
    });
  }

  if (profile.lactationStage !== "dry" && evaluation.dcadMeqKgDm < 180) {
    tips.push({
      id: "dcad",
      title:
        locale === "ar"
          ? "تحسين التوازن الإلكترويتي (BACA/DCAD)"
          : locale === "en"
            ? "Boost DCAD / Electrolyte balance"
            : "Renfort BACA / stress thermique (DCAD)",
      detail:
        locale === "ar"
          ? `BACA منخفض (${evaluation.dcadMeqKgDm} mEq/kg). في الصيف يُنصح برفعه فوق +250 للحفاظ على إنتاج الحليب.`
          : locale === "en"
            ? `Low DCAD (${evaluation.dcadMeqKgDm} mEq/kg DM). Target +250 to +350 in heat stress / lactation.`
            : `BACA bas (${evaluation.dcadMeqKgDm} mEq/kg MS). Cible conseillée +250 à +350 en lactation / forte chaleur.`,
    });
  }

  if (tips.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#77bc1f]/40 bg-[#77bc1f]/10 p-3.5 text-xs dark:bg-[#77bc1f]/15">
      <div className="mb-2 flex items-center gap-1.5 font-extrabold text-brand-900 dark:text-[#b4f05c]">
        <Sparkles className="h-4 w-4 text-[#77bc1f]" />
        {locale === "ar"
          ? "توصيات حلول Adicales"
          : locale === "en"
            ? "Adicales Technical Recommendations"
            : "Recommandations produits Adicales"}
      </div>
      <div className="space-y-2">
        {tips.map((tip) => (
          <div
            key={tip.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/85 px-3 py-2 dark:bg-slate-900/80"
          >
            <div>
              <div className="font-bold text-slate-900 dark:text-white">{tip.title}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">{tip.detail}</div>
            </div>
            {tip.actionKg && onApplyCarbCa && (
              <button
                onClick={() => onApplyCarbCa(tip.actionKg!)}
                className="rounded-lg bg-brand-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-brand-800"
              >
                {locale === "ar"
                  ? `+ تطبيق (${Math.round(tip.actionKg * 1000)} غ)`
                  : `+ Appliquer (+${Math.round(tip.actionKg * 1000)} g)`}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
