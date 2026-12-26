"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Mail, Sparkles, X } from "lucide-react";
import { Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import {
  PaymentContextResponse,
  PaymentPlanId,
  fetchPaymentContextApi,
} from "@/lib/api-client";

// Tarifs PRO officiels (utilisés en repli si le backend est momentanément inaccessible)
export const PRO_PLANS = [
  { id: "3m", durationDays: 90, priceDzd: 2000, priceEur: 10 },
  { id: "6m", durationDays: 180, priceDzd: 3500, priceEur: 25 },
  { id: "12m", durationDays: 365, priceDzd: 6000, priceEur: 40 },
] as const;

export type ProPlanId = PaymentPlanId;

const ACTIVATION_EMAIL = "nutrirum@adicales.com";

const COPY = {
  fr: {
    title: "Activer NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
    loadingPrices: "Chargement des tarifs...",
    trialBtn: "Demander un essai gratuitement (7 jours)",
    trialHint: "Testez toutes les fonctionnalités PRO pendant 7 jours sans engagement.",
    choosePlan: "Choisissez votre formule d'abonnement PRO :",
    planLabels: { "3m": "3 mois", "6m": "6 mois", "12m": "1 an" },
    features: [
      "15+ matières premières & aliments personnalisés",
      "Normes INRA (France) & FEDNA (Espagne)",
      "Toutes espèces & lots illimités (+ TB/TP/logement)",
      "Accès Admin (vérification complète des nutriments)",
      "Rapport PDF client propre sans filigrane TEST",
    ],
    receiptNote:
      "Effectuez votre versement par CCP ou BaridiMob, puis scannez votre reçu et envoyez-le par email à nutrirum@adicales.com avec l'email d'inscription de votre compte et la formule choisie pour activation.",
    emailLabel: "Email d'inscription de votre compte",
    sendEmailBtn: "Envoyer le reçu CCP / BaridiMob par email",
    submitBtn: "Enregistrer ma demande",
    paypalAccepted: "Paiements acceptés via PayPal",
    paypalContactMsg: "Pour un abonnement, veuillez contacter par email.",
    paypalContactHint:
      "Envoyez-nous l'email d'inscription de votre compte et la formule choisie : nous vous répondrons avec votre lien de paiement PayPal sécurisé.",
    paypalSendBtn: "Envoyer un email pour le lien PayPal",
    contact: "Contact :",
  },
  ar: {
    title: "تفعيل NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
    loadingPrices: "جاري تحميل الأسعار...",
    trialBtn: "طلب فترة تجريبية مجانية (7 أيام)",
    trialHint: "جرّب جميع ميزات PRO لمدة 7 أيام مجاناً بدون أي التزام.",
    choosePlan: "اختر باقة اشتراك PRO المناسبة لك:",
    planLabels: { "3m": "3 أشهر", "6m": "6 أشهر", "12m": "سنة واحدة" },
    features: [
      "+15 مادة أولية وإضافة مواد مخصصة",
      "معايير INRA (فرنسا) و FEDNA (إسبانيا)",
      "جميع الأصناف وحجم قطيع غير محدود",
      "الوصول لصفحة الإدارة ومراجعة العناصر الغذائية",
      "تقرير PDF احترافي بدون علامة مائية TEST",
    ],
    receiptNote:
      "قم بالدفع عبر CCP أو بريدي موب، ثم امسح إيصال الدفع وأرسله عبر البريد الإلكتروني إلى nutrirum@adicales.com مع البريد المسجل في حسابك والباقة المختارة لتفعيل الاشتراك.",
    emailLabel: "البريد الإلكتروني المسجل في حسابك",
    sendEmailBtn: "إرسال إيصال CCP / بريدي موب عبر البريد",
    submitBtn: "تسجيل طلب التفعيل",
    paypalAccepted: "نقبل الدفع عبر PayPal",
    paypalContactMsg: "للاشتراك، يرجى التواصل عبر البريد الإلكتروني.",
    paypalContactHint:
      "أرسل لنا البريد الإلكتروني المسجل في حسابك والباقة المختارة وسنرسل لك رابط الدفع عبر PayPal مباشرة.",
    paypalSendBtn: "إرسال بريد للحصول على رابط PayPal",
    contact: "للتواصل:",
  },
  es: {
    title: "Activar NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
    loadingPrices: "Cargando tarifas...",
    trialBtn: "Solicitar prueba gratuita (7 días)",
    trialHint: "Pruebe todas las funciones PRO durante 7 días sin compromiso.",
    choosePlan: "Elija su plan de suscripción PRO:",
    planLabels: { "3m": "3 meses", "6m": "6 meses", "12m": "1 año" },
    features: [
      "15+ materias primas e ingredientes personalizados",
      "Normas INRA (Francia) y FEDNA (España)",
      "Todas las especies y lotes ilimitados",
      "Acceso Admin (verificación de nutrientes)",
      "Informe PDF profesional sin marca TEST",
    ],
    receiptNote:
      "Realice el ingreso por CCP o BaridiMob, escanee el recibo y envíelo por email a nutrirum@adicales.com indicando el email de registro de su cuenta y el plan elegido para activarlo.",
    emailLabel: "Email de registro de su cuenta",
    sendEmailBtn: "Enviar recibo CCP / BaridiMob por email",
    submitBtn: "Registrar mi solicitud",
    paypalAccepted: "Pagos aceptados a través de PayPal",
    paypalContactMsg: "Para una suscripción, por favor contacte por email.",
    paypalContactHint:
      "Indíquenos el email de registro de su cuenta y el plan elegido: le enviaremos directamente el enlace de pago seguro de PayPal.",
    paypalSendBtn: "Enviar email para enlace PayPal",
    contact: "Contacto:",
  },
  en: {
    title: "Activate NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
    loadingPrices: "Loading plans...",
    trialBtn: "Request a free 7-day trial",
    trialHint: "Try all PRO features for 7 days with no commitment.",
    choosePlan: "Choose your PRO subscription plan:",
    planLabels: { "3m": "3 months", "6m": "6 months", "12m": "1 year" },
    features: [
      "15+ raw materials & custom ingredients",
      "INRA (France) & FEDNA (Spain) standards",
      "All species & unlimited herd sizes",
      "Admin access (full nutrient verification)",
      "Clean client PDF reports without TEST watermark",
    ],
    receiptNote:
      "Complete your transfer via CCP or BaridiMob, then scan and email your receipt to nutrirum@adicales.com along with your account registration email and chosen plan for activation.",
    emailLabel: "Your account registration email",
    sendEmailBtn: "Email CCP / BaridiMob receipt",
    submitBtn: "Submit activation request",
    paypalAccepted: "Payments accepted via PayPal",
    paypalContactMsg: "For a subscription, please contact us by email.",
    paypalContactHint:
      "Send us your account registration email and chosen plan and we will reply directly with your secure PayPal payment link.",
    paypalSendBtn: "Email us for PayPal payment link",
    contact: "Contact:",
  },
} as const;

function PayPalBadges({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-center">
      <div className="text-[11px] font-bold text-slate-700">{label}</div>
      <div className="flex flex-wrap items-center justify-center gap-2.5 select-none">
        {/* Logo PayPal statique (sans redirection) */}
        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
          <svg
            width="76"
            height="20"
            viewBox="0 0 100 26"
            aria-label="PayPal"
            role="img"
          >
            <text
              x="0"
              y="20"
              fontFamily="Arial, Helvetica, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="22"
              fill="#003087"
            >
              Pay
            </text>
            <text
              x="40"
              y="20"
              fontFamily="Arial, Helvetica, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="22"
              fill="#0079C1"
            >
              Pal
            </text>
          </svg>
        </span>

        {/* Badge Visa */}
        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-sm">
          <svg width="38" height="16" viewBox="0 0 48 18" aria-label="Visa" role="img">
            <text
              x="2"
              y="14"
              fontFamily="Arial, Helvetica, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="15"
              fill="#1A1F71"
              letterSpacing="0.5"
            >
              VISA
            </text>
          </svg>
        </span>

        {/* Badge Mastercard */}
        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2 py-1.5 shadow-sm">
          <svg width="30" height="18" viewBox="0 0 36 22" aria-label="Mastercard" role="img">
            <circle cx="13" cy="11" r="9" fill="#EB001B" />
            <circle cx="23" cy="11" r="9" fill="#F79E1B" fillOpacity="0.88" />
          </svg>
        </span>
      </div>
    </div>
  );
}

interface ActivationModalProps {
  open: boolean;
  locale: Locale;
  email: string;
  authToken?: string | null;
  onEmailChange: (email: string) => void;
  onClose: () => void;
  onSubmitRequest: (email: string, planLabel: string, isTrial: boolean) => void;
  onPaymentSuccess?: (provider: "paypal", expiresAt: string | null) => void;
}

export function ActivationModal({
  open,
  locale,
  email,
  onEmailChange,
  onClose,
  onSubmitRequest,
}: ActivationModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<ProPlanId>("12m");
  const [ctx, setCtx] = useState<PaymentContextResponse | null>(null);
  const [ctxLoading, setCtxLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCtxLoading(true);
    fetchPaymentContextApi()
      .then((res) => {
        if (!cancelled) setCtx(res);
      })
      .catch(() => {
        if (!cancelled) setCtx(null);
      })
      .finally(() => {
        if (!cancelled) setCtxLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const c = COPY[locale];
  // Devise STRICTEMENT basée sur l'adresse IP renvoyée par le backend (aucune détection par langue)
  const isAlgeria = ctx?.country_code === "DZ";
  const currency: "DZD" | "EUR" = isAlgeria ? "DZD" : "EUR";

  const getPrice = (id: ProPlanId): number => {
    const serverPlan = ctx?.plans.find((p) => p.id === id);
    if (serverPlan && serverPlan.currency === currency) return serverPlan.price;
    const fallback = PRO_PLANS.find((p) => p.id === id) || PRO_PLANS[2];
    return isAlgeria ? fallback.priceDzd : fallback.priceEur;
  };

  const currentPrice = getPrice(selectedPlan);
  const selectedLabel = `${c.planLabels[selectedPlan]} (${formatMoney(
    currentPrice,
    currency,
    0,
    locale
  )})`;

  const receiptMailHref = `mailto:${ACTIVATION_EMAIL}?subject=${encodeURIComponent(
    `Activation NutriRum PRO — Reçu CCP / BaridiMob — ${selectedLabel}`
  )}&body=${encodeURIComponent(
    `Bonjour,\n\nVeuillez trouver en pièce jointe le reçu de versement CCP ou BaridiMob pour l'activation de mon abonnement NutriRum PRO.\n\nEmail d'inscription : ${email}\nFormule choisie : ${selectedLabel}\n\nMerci.`
  )}`;

  const paypalMailHref = `mailto:${ACTIVATION_EMAIL}?subject=${encodeURIComponent(
    `Abonnement NutriRum PRO — Lien de paiement PayPal — ${selectedLabel}`
  )}&body=${encodeURIComponent(
    `Bonjour,\n\nJe souhaite souscrire à NutriRum PRO via PayPal.\n\nEmail d'inscription : ${email}\nFormule choisie : ${selectedLabel}\n\nMerci de m'envoyer le lien de paiement PayPal.`
  )}`;

  const trialMailHref = `mailto:${ACTIVATION_EMAIL}?subject=${encodeURIComponent(
    `Demande d'essai gratuit 7 jours — NutriRum by ADICALES`
  )}&body=${encodeURIComponent(
    `Bonjour,\n\nJe souhaite activer un essai gratuit de 7 jours sur NutriRum PRO.\n\nEmail d'inscription : ${email}\n\nMerci.`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#77bc1f]/20 text-brand-800">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">{c.title}</h3>
              <p className="text-[11px] text-slate-500">{c.subtitle}</p>
            </div>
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

        {/* Bouton Essai gratuit 7 jours */}
        <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-sky-900">{c.trialHint}</p>
            <a
              href={trialMailHref}
              onClick={() => onSubmitRequest(email, "Essai 7 jours", true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-sky-700 sm:w-auto"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {c.trialBtn}
            </a>
          </div>
        </div>

        {ctxLoading ? (
          <div className="my-8 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            {c.loadingPrices}
          </div>
        ) : (
          <>
            {/* Choix des formules 3 mois / 6 mois / 1 an */}
            <div className="mt-4">
              <div className="mb-2 text-xs font-bold text-slate-800">{c.choosePlan}</div>
              <div className="grid grid-cols-3 gap-2">
                {PRO_PLANS.map((plan) => {
                  const active = selectedPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlan(plan.id)}
                      className={`relative rounded-xl border-2 p-2.5 text-center transition ${
                        active
                          ? "border-brand-700 bg-brand-50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      {active && (
                        <CheckCircle2 className="absolute end-1.5 top-1.5 h-3.5 w-3.5 text-brand-700" />
                      )}
                      <div className="text-[11px] font-bold text-slate-700">
                        {c.planLabels[plan.id]}
                      </div>
                      <div className="mt-1 text-sm font-extrabold tabular-nums text-brand-900 sm:text-base">
                        {formatMoney(getPrice(plan.id), currency, 0, locale)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Avantages inclus */}
            <ul className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-700">
              {c.features.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>

            {isAlgeria ? (
              /* Algérie (IP DZ) : reçu CCP ou BaridiMob par email */
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSubmitRequest(email, selectedLabel, false);
                }}
                className="mt-4 space-y-3"
              >
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-950">
                  {c.receiptNote}
                </div>

                <label className="block text-xs font-semibold text-slate-700">
                  {c.emailLabel}
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => onEmailChange(e.target.value)}
                    placeholder="ex: contact@votre-ferme.dz"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-brand-600 focus:outline-none"
                  />
                </label>

                <div className="grid gap-2 sm:grid-cols-2">
                  <a
                    href={receiptMailHref}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-3 py-2.5 text-center text-xs font-bold text-white shadow-sm hover:bg-brand-800"
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    {c.sendEmailBtn}
                  </a>
                  <button
                    type="submit"
                    className="rounded-xl border border-brand-700 py-2.5 text-xs font-bold text-brand-800 hover:bg-brand-50"
                  >
                    {c.submitBtn}
                  </button>
                </div>
              </form>
            ) : (
              /* Hors Algérie (IP != DZ) : Logo PayPal + Cartes SANS redirection, demande de lien par email */
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSubmitRequest(email, selectedLabel, false);
                }}
                className="mt-4 space-y-3"
              >
                <PayPalBadges label={c.paypalAccepted} />

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-[11px] leading-relaxed text-amber-950">
                  <div className="font-extrabold">{c.paypalContactMsg}</div>
                  <p className="mt-1">{c.paypalContactHint}</p>
                </div>

                <label className="block text-xs font-semibold text-slate-700">
                  {c.emailLabel}
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => onEmailChange(e.target.value)}
                    placeholder="ex: contact@domain.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-brand-600 focus:outline-none"
                  />
                </label>

                <div className="grid gap-2 sm:grid-cols-2">
                  <a
                    href={paypalMailHref}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#003087] px-3 py-2.5 text-center text-xs font-bold text-white shadow-sm hover:bg-[#002366]"
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    {c.paypalSendBtn}
                  </a>
                  <button
                    type="submit"
                    className="rounded-xl border border-brand-700 py-2.5 text-xs font-bold text-brand-800 hover:bg-brand-50"
                  >
                    {c.submitBtn}
                  </button>
                </div>
              </form>
            )}
          </>
        )}

        <p className="mt-4 text-center text-[11px] font-medium text-slate-600">
          {c.contact}{" "}
          <a
            href={`mailto:${ACTIVATION_EMAIL}`}
            className="font-bold text-brand-700 hover:underline"
          >
            {ACTIVATION_EMAIL}
          </a>
        </p>
      </div>
    </div>
  );
}
