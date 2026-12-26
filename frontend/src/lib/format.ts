import { Locale } from "./i18n";

export type DisplayCurrency = "DZD" | "EUR" | "USD" | "MAD" | "TND" | "XOF";

export const CURRENCY_OPTIONS: Array<{
  code: DisplayCurrency;
  symbol: string;
  arSymbol: string;
  label: string;
}> = [
  { code: "DZD", symbol: "DA", arSymbol: "دج", label: "DZD — Dinar algérien (DA)" },
  { code: "EUR", symbol: "€", arSymbol: "€", label: "EUR — Euro (€)" },
  { code: "USD", symbol: "$", arSymbol: "$", label: "USD — Dollar US ($)" },
  { code: "MAD", symbol: "DH", arSymbol: "د.م", label: "MAD — Dirham marocain (DH)" },
  { code: "TND", symbol: "DT", arSymbol: "د.ت", label: "TND — Dinar tunisien (DT)" },
  { code: "XOF", symbol: "FCFA", arSymbol: "FCFA", label: "XOF — Franc CFA (FCFA)" },
];

let activeCurrency: DisplayCurrency = "DZD";

export function setDisplayCurrency(code: DisplayCurrency): void {
  activeCurrency = code;
}

export function getDisplayCurrency(): DisplayCurrency {
  return activeCurrency;
}

export function unitDA(locale: Locale = "fr", currency?: DisplayCurrency): string {
  const code = currency ?? activeCurrency;
  const opt = CURRENCY_OPTIONS.find((c) => c.code === code) ?? CURRENCY_OPTIONS[0];
  return locale === "ar" ? opt.arSymbol : opt.symbol;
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
  locale: Locale = "fr",
  currency?: DisplayCurrency
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const code = currency ?? activeCurrency;
  const numLocale = locale === "en" ? "en-GB" : locale === "es" ? "es-ES" : code === "DZD" ? "fr-DZ" : "fr-FR";
  const formatted = new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  const sym = unitDA(locale, code);
  if (code === "USD" && locale === "en") return `$${formatted}`;
  if (code === "EUR" && locale === "en") return `€${formatted}`;
  return `${formatted} ${sym}`;
}

export function formatMoney(
  value: number | null | undefined,
  currency: DisplayCurrency = "DZD",
  decimals = 0,
  locale: Locale = "fr"
): string {
  return formatDA(value, decimals, locale, currency);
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
