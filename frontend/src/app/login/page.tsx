"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthScreen } from "@/components/AuthScreen";
import { Locale } from "@/lib/i18n";
import { fetchPaymentContextApi } from "@/lib/api-client";

const TOKEN_STORAGE_KEY = "nutrirum_auth_token";
const LOCALE_KEY = "nutrirum_locale";
const LOCALE_MANUAL_KEY = "nutrirum_locale_manual";

export default function LoginPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("fr");

  useEffect(() => {
    let cancelled = false;
    try {
      const isManual = localStorage.getItem(LOCALE_MANUAL_KEY) === "1";
      const savedLocale = localStorage.getItem(LOCALE_KEY);
      if (savedLocale === "fr" || savedLocale === "ar" || savedLocale === "es" || savedLocale === "en") {
        setLocale(savedLocale);
      }
      if (!isManual) {
        fetchPaymentContextApi()
          .then((ctx) => {
            if (cancelled || !ctx.suggested_locale) return;
            if (localStorage.getItem(LOCALE_MANUAL_KEY) === "1") return;
            setLocale(ctx.suggested_locale);
            localStorage.setItem(LOCALE_KEY, ctx.suggested_locale);
          })
          .catch(() => {});
      }
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        router.replace("/ration");
      }
    } catch {
      // ignore
    }
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleChangeLocale = (next: Locale) => {
    setLocale(next);
    try {
      localStorage.setItem(LOCALE_MANUAL_KEY, "1");
      localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleAuthenticated = async (token: string) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    router.replace("/ration");
  };

  return (
    <AuthScreen
      onAuthenticated={handleAuthenticated}
      locale={locale}
      onChangeLocale={handleChangeLocale}
    />
  );
}
