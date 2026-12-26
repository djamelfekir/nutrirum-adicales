"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthScreen } from "@/components/AuthScreen";
import { Locale } from "@/lib/i18n";

const TOKEN_STORAGE_KEY = "nutrirum_auth_token";
const LOCALE_KEY = "nutrirum_locale";

export default function LoginPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("fr");

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem(LOCALE_KEY);
      if (savedLocale === "fr" || savedLocale === "ar" || savedLocale === "es" || savedLocale === "en") {
        setLocale(savedLocale);
      }
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        router.replace("/ration");
      }
    } catch {
      // ignore
    }
  }, [router]);

  const handleChangeLocale = (next: Locale) => {
    setLocale(next);
    try {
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
