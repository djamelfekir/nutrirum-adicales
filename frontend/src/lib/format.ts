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
  const numLocale = locale === "en" ? "en-GB" : "fr-DZ";
  return `${new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)} ${unitDA(locale)}`;
}

export function formatNum(
  value: number | null | undefined,
  decimals = 2,
  locale: Locale = "fr"
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const numLocale = locale === "en" ? "en-GB" : "fr-DZ";
  return new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function asFedToDm(asFedKg: number, dmPct: number): number {
  return asFedKg * (dmPct / 100);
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
