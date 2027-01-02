"use client";

import { useMemo, useState } from "react";
import { Check, Search, Star, X } from "lucide-react";
import { IngredientCategory, IngredientItem, NutritionStandard } from "@/lib/types";
import { Locale } from "@/lib/i18n";
import { formatDA } from "@/lib/format";
import { computeBacaMeq } from "@/lib/inra-local";

const CAT_LABELS: Record<Locale, Record<"all" | IngredientCategory, string>> = {
  fr: {
    all: "Tous",
    forage: "Fourrages",
    concentrate: "Concentrés",
    byproduct: "Coproduits",
    mineral_cmv: "Minéraux / CMV",
    urea_additive: "Additifs / Vit.",
  },
  ar: {
    all: "الكل",
    forage: "أعلاف خشنة",
    concentrate: "مركزات",
    byproduct: "منتجات ثانوية",
    mineral_cmv: "معادن / CMV",
    urea_additive: "إضافات / فيتامينات",
  },
  es: {
    all: "Todos",
    forage: "Forrajes",
    concentrate: "Concentrados",
    byproduct: "Subproductos",
    mineral_cmv: "Minerales / CMV",
    urea_additive: "Aditivos / Vit.",
  },
  en: {
    all: "All",
    forage: "Forages",
    concentrate: "Concentrates",
    byproduct: "Byproducts",
    mineral_cmv: "Minerals / CMV",
    urea_additive: "Additives / Vit.",
  },
};

const COPY = {
  fr: {
    title: "Choisir les matières premières (Ration)",
    subtitle: "Sélectionnez uniquement les aliments à afficher dans l'onglet Ration.",
    search: "Rechercher un aliment (nom ou code INRA/FEDNA)...",
    selectedCount: "affichés dans Ration",
    saveDefault: "Définir comme ma liste par défaut",
    savedDefaultToast: "Liste enregistrée par défaut",
    done: "Terminer",
    none: "Aucun aliment trouvé.",
  },
  ar: {
    title: "اختيار المواد الأولية للعليقة",
    subtitle: "اختر فقط المواد التي تريد عرضها في تبويب العليقة.",
    search: "ابحث عن مادة أولية (الاسم أو الرمز)...",
    selectedCount: "معروضة في العليقة",
    saveDefault: "تعيين كقائمتي الافتراضية",
    savedDefaultToast: "تم حفظ القائمة الافتراضية",
    done: "تم",
    none: "لا توجد مواد مطابقة.",
  },
  es: {
    title: "Seleccionar materias primas (Ración)",
    subtitle: "Elija únicamente los ingredientes que desea ver en la pestaña Ración.",
    search: "Buscar alimento (nombre o código INRA/FEDNA)...",
    selectedCount: "mostrados en Ración",
    saveDefault: "Guardar como mi lista por defecto",
    savedDefaultToast: "Lista guardada por defecto",
    done: "Listo",
    none: "No se encontraron ingredientes.",
  },
  en: {
    title: "Select raw materials (Ration)",
    subtitle: "Choose only the ingredients you want visible in the Ration tab.",
    search: "Search ingredient (name or INRA/FEDNA code)...",
    selectedCount: "visible in Ration",
    saveDefault: "Set as my default list",
    savedDefaultToast: "Default list saved",
    done: "Done",
    none: "No ingredients found.",
  },
} as const;

interface IngredientPickerModalProps {
  open: boolean;
  locale: Locale;
  standard: NutritionStandard;
  ingredients: IngredientItem[];
  visibleCodes: string[];
  onToggleCode: (code: string) => void;
  onSaveAsDefault: (codes: string[]) => void;
  onClose: () => void;
}

export function IngredientPickerModal({
  open,
  locale,
  standard,
  ingredients,
  visibleCodes,
  onToggleCode,
  onSaveAsDefault,
  onClose,
}: IngredientPickerModalProps) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<"all" | IngredientCategory>("all");
  const [justSaved, setJustSaved] = useState(false);

  const visibleSet = useMemo(() => new Set(visibleCodes), [visibleCodes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((ing) => {
      if (cat !== "all" && ing.category !== cat) return false;
      if (
        q &&
        !ing.name.toLowerCase().includes(q) &&
        !ing.code.toLowerCase().includes(q) &&
        !(ing.sourceNote || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [ingredients, cat, search]);

  if (!open) return null;

  const c = COPY[locale];
  const labels = CAT_LABELS[locale];
  const cats: Array<"all" | IngredientCategory> = [
    "all",
    "forage",
    "concentrate",
    "byproduct",
    "mineral_cmv",
    "urea_additive",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">{c.title}</h3>
            <p className="text-xs text-slate-500">
              {c.subtitle}{" "}
              <strong className="text-brand-700">
                {visibleCodes.length} / {ingredients.length} {c.selectedCount}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Categories */}
        <div className="space-y-2.5 border-b border-slate-100 bg-slate-50 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={c.search}
              className="w-full rounded-xl border border-slate-300 bg-white py-2 ps-9 pe-3 text-xs focus:border-brand-600 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {cats.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setCat(k)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  cat === k
                    ? "bg-brand-700 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {labels[k]}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">{c.none}</p>
          ) : (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {filtered.map((ing) => {
                const checked = visibleSet.has(ing.code);
                return (
                  <button
                    key={ing.code}
                    type="button"
                    onClick={() => onToggleCode(ing.code)}
                    className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-start transition ${
                      checked
                        ? "border-brand-600 bg-brand-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? "border-brand-700 bg-brand-700 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-900">
                          {ing.name}
                        </span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                          {formatDA(ing.priceDzdKg, 0, locale)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-2 text-[10px] tabular-nums text-slate-500">
                        <span>{ing.code}</span>
                        <span>MS {ing.dmPct}%</span>
                        {standard === "INRA" ? (
                          <span>
                            UFL {ing.ufl.toFixed(2)} · PDIN {ing.pdinG} · PDIE {ing.pdieG}
                          </span>
                        ) : (
                          <span>
                            ENl {ing.fednaEnlMcal.toFixed(2)} · PB {ing.fednaPbG}
                          </span>
                        )}
                        {(() => {
                          const baca = computeBacaMeq(ing);
                          return (
                            <span className={baca > 0 ? "font-semibold text-emerald-700" : baca < 0 ? "font-semibold text-rose-700" : ""}>
                              BACA {baca > 0 ? `+${baca}` : baca}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onSaveAsDefault(visibleCodes);
              setJustSaved(true);
              window.setTimeout(() => setJustSaved(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            <Star className="h-3.5 w-3.5" />
            {justSaved ? c.savedDefaultToast : c.saveDefault}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-brand-800"
          >
            {c.done}
          </button>
        </div>
      </div>
    </div>
  );
}
