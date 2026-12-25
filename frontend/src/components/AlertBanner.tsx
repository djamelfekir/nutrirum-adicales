"use client";

import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { AlertItem } from "@/lib/types";
import { Locale, TRANSLATIONS, translateAlertMessage } from "@/lib/i18n";

export function AlertBanner({
  alerts,
  locale = "fr",
}: {
  alerts: AlertItem[];
  locale?: Locale;
}) {
  const t = TRANSLATIONS[locale];
  if (alerts.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>{t.balancedOk}</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {alerts.map((a, idx) => {
        const isCrit = a.level === "critical";
        const isWarn = a.level === "warning";
        return (
          <div
            key={`${a.code}-${idx}`}
            className={`flex items-start gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium ${
              isCrit
                ? "border-red-200 bg-red-50 text-red-800"
                : isWarn
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-sky-200 bg-sky-50 text-sky-800"
            }`}
          >
            {isCrit ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            ) : isWarn ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            )}
            <span>{translateAlertMessage(a.code, a.message, locale)}</span>
          </div>
        );
      })}
    </div>
  );
}
