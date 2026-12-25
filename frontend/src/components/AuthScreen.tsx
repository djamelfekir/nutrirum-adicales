"use client";

import { useState } from "react";
import { Lock, LogIn, UserPlus } from "lucide-react";
import { loginApi, registerApi } from "@/lib/api-client";

import { LOCALE_META, Locale, TRANSLATIONS } from "@/lib/i18n";

interface AuthScreenProps {
  onAuthenticated: (token: string) => Promise<void>;
  locale?: Locale;
  onChangeLocale?: (l: Locale) => void;
}

export function AuthScreen({ onAuthenticated, locale = "fr", onChangeLocale }: AuthScreenProps) {
  const t = TRANSLATIONS[locale];
  const [mode, setMode] = useState<"login" | "register">("login");
  const [companyName, setCompanyName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const token =
        mode === "login"
          ? await loginApi(email.trim(), password)
          : await registerApi({
              company_name: companyName.trim(),
              full_name: fullName.trim(),
              email: email.trim(),
              password,
            });
      await onAuthenticated(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur d'authentification");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir={LOCALE_META[locale].dir}
      className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-brand-50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        {onChangeLocale && (
          <div className="mb-4 flex justify-end">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
              {(["fr", "ar", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => onChangeLocale(l)}
                  className={`rounded-md px-2 py-0.5 transition ${
                    locale === l ? "bg-brand-700 text-white" : "text-slate-600"
                  }`}
                >
                  {LOCALE_META[l].short}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-col items-center text-center">
          <img
            src="/images/adicales-logo.png"
            alt="Sarl Adicales Algerie"
            className="h-12 w-auto object-contain"
          />
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
            NutriRum <span className="text-brand-700">by ADICALES</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500">{t.appSubtitle}</p>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              mode === "login" ? "bg-white text-brand-800 shadow-sm" : "text-slate-600"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            {t.authLogin}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              mode === "register" ? "bg-white text-brand-800 shadow-sm" : "text-slate-600"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            {t.authRegister}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
          {mode === "register" && (
            <>
              <label className="block font-semibold text-slate-700">
                {t.labelCompany}
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder={t.companyPlaceholder}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-brand-600 focus:outline-none"
                />
              </label>
              <label className="block font-semibold text-slate-700">
                {t.authFullName}
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Karim Benali"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-brand-600 focus:outline-none"
                />
              </label>
            </>
          )}

          <label className="block font-semibold text-slate-700">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.dz"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-brand-600 focus:outline-none"
            />
          </label>

          <label className="block font-semibold text-slate-700">
            {t.authPassword}
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-brand-600 focus:outline-none"
            />
          </label>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-700 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-800 disabled:opacity-60"
          >
            {loading ? "..." : mode === "login" ? t.authSubmitLogin : t.authSubmitRegister}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
          <Lock className="h-3 w-3" />
          <span>Accès sécurisé · Sarl Adicales Algerie · www.adicales.com</span>
        </div>
      </div>
    </div>
  );
}
