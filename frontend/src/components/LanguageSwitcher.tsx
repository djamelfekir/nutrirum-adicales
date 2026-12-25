"use client";

import { LOCALE_META, Locale } from "@/lib/i18n";

function FlagCircleSvg({ locale }: { locale: Locale }) {
  if (locale === "fr") {
    return (
      <svg viewBox="0 0 30 30" className="h-full w-full" aria-hidden="true">
        <rect x="0" y="0" width="10" height="30" fill="#002395" />
        <rect x="10" y="0" width="10" height="30" fill="#ffffff" />
        <rect x="20" y="0" width="10" height="30" fill="#ed2939" />
      </svg>
    );
  }
  if (locale === "ar") {
    // Algérie
    return (
      <svg viewBox="0 0 30 30" className="h-full w-full" aria-hidden="true">
        <rect x="0" y="0" width="15" height="30" fill="#006233" />
        <rect x="15" y="0" width="15" height="30" fill="#ffffff" />
        <circle cx="15.5" cy="15" r="7" fill="#d21034" />
        <circle cx="17.3" cy="15" r="5.6" fill="#ffffff" />
        <circle cx="18.2" cy="15" r="2.2" fill="#d21034" />
      </svg>
    );
  }
  if (locale === "es") {
    // Espagne
    return (
      <svg viewBox="0 0 30 30" className="h-full w-full" aria-hidden="true">
        <rect x="0" y="0" width="30" height="7.5" fill="#aa151b" />
        <rect x="0" y="7.5" width="30" height="15" fill="#f1bf00" />
        <rect x="0" y="22.5" width="30" height="7.5" fill="#aa151b" />
      </svg>
    );
  }
  // Anglais (Union Jack stylisé)
  return (
    <svg viewBox="0 0 30 30" className="h-full w-full" aria-hidden="true">
      <rect width="30" height="30" fill="#012169" />
      <path d="M0,0 L30,30 M30,0 L0,30" stroke="#ffffff" strokeWidth="5.5" />
      <path d="M0,0 L30,30 M30,0 L0,30" stroke="#c8102e" strokeWidth="2.4" />
      <path d="M15,0 V30 M0,15 H30" stroke="#ffffff" strokeWidth="8" />
      <path d="M15,0 V30 M0,15 H30" stroke="#c8102e" strokeWidth="4.6" />
    </svg>
  );
}

export function LanguageSwitcher({
  locale,
  onChange,
}: {
  locale: Locale;
  onChange: (next: Locale) => void;
}) {
  const order: Locale[] = ["fr", "ar", "es", "en"];
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-800"
      role="group"
      aria-label="Language"
    >
      {order.map((l) => {
        const active = locale === l;
        return (
          <button
            key={l}
            type="button"
            onClick={() => onChange(l)}
            title={LOCALE_META[l].label}
            aria-label={LOCALE_META[l].label}
            aria-pressed={active}
            className={`h-6 w-6 overflow-hidden rounded-full transition-transform ${
              active
                ? "scale-110 ring-2 ring-[#77bc1f] ring-offset-1 dark:ring-offset-slate-800"
                : "opacity-75 hover:scale-105 hover:opacity-100"
            }`}
          >
            <FlagCircleSvg locale={l} />
          </button>
        );
      })}
    </div>
  );
}
