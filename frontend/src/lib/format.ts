import { Locale } from "./i18n";

export function unitDA(locale: Locale = "fr"): string {
  return locale === "ar" ? "دج" : "DA";
}

export function unitKg(locale: Locale = "fr"): string {
  return locale === "ar" ? "كغ" : "kg";
}

export function unitL(locale: Locale = "fr"): string {
  return locale === "ar" ? "لتر" : "L";
}

export function unitDay(locale: Locale = "fr"): string {
  return locale === "ar" ? "يوم" : locale === "en" ? "d" : "j";
}

export function formatDA(
  value: number | null | undefined,
  decimals = 2,
  locale: Locale = "fr"
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const numLocale = locale === "en" ? "en-GB" : locale === "es" ? "es-ES" : "fr-DZ";
  return `${new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)} ${unitDA(locale)}`;
}

export function formatMoney(
  value: number | null | undefined,
  currency: "DZD" | "EUR" = "DZD",
  decimals = 0,
  locale: Locale = "fr"
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (currency === "DZD") return formatDA(value, decimals, locale);
  const numLocale = locale === "en" ? "en-GB" : locale === "es" ? "es-ES" : "fr-FR";
  const formatted = new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  return locale === "en" ? `€${formatted}` : `${formatted} €`;
}

export function formatNum(
  value: number | null | undefined,
  decimals = 2,
  locale: Locale = "fr"
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const numLocale = locale === "en" ? "en-GB" : locale === "es" ? "es-ES" : "fr-DZ";
  return new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function asFedToDm(asFedKg: number, dmPct: number): number {
  return asFedKg * (dmPct / 100);
}

export function formatDuration(seconds: number | null | undefined, locale: Locale = "fr"): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (locale === "ar") {
    if (h > 0) return `${h} س ${m} د`;
    return `${m} د`;
  }
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m} min`;
}

export function categoryLabel(cat: string): string {
  switch (cat) {
    case "forage":
      return "Fourrage";
    case "concentrate":
      return "Concentré";
    case "byproduct":
      return "Coproduit";
    case "mineral_cmv":
      return "Minéral / CMV";
    case "urea_additive":
      return "Additif / Urée";
    default:
      return cat;
  }
}
