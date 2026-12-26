"use client";

import { useState } from "react";
import { CheckCircle2, KeyRound, Mail, Sparkles, X } from "lucide-react";
import { Locale } from "@/lib/i18n";
import { formatDA } from "@/lib/format";

// Tarifs PRO centralisés (faciles à ajuster à tout moment)
export const PRO_PLANS = [
  { id: "3m", durationDays: 90, priceDzd: 6000 },
  { id: "6m", durationDays: 180, priceDzd: 2500 },
  { id: "12m", durationDays: 365, priceDzd: 5000 },
] as const;

export type ProPlanId = (typeof PRO_PLANS)[number]["id"];

const ACTIVATION_EMAIL = "nutrirum@adicales.com";

const COPY = {
  fr: {
    title: "Activer NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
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
      "Après paiement, scannez votre reçu et envoyez-le à nutrirum@adicales.com en précisant l'email d'inscription de votre compte et la formule choisie pour activation.",
    emailLabel: "Email d'inscription de votre compte",
    sendEmailBtn: "Envoyer le reçu par email",
    submitBtn: "Enregistrer ma demande",
    contact: "Contact :",
  },
  ar: {
    title: "تفعيل NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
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
      "بعد الدفع، قم بمسح إيصال الدفع (سكانر) وإرساله إلى nutrirum@adicales.com مع ذكر البريد الإلكتروني المسجل والباقة المختارة لتفعيل حسابك.",
    emailLabel: "البريد الإلكتروني المسجل في حسابك",
    sendEmailBtn: "إرسال الإيصال عبر البريد",
    submitBtn: "تسجيل طلب التفعيل",
    contact: "للتواصل:",
  },
  es: {
    title: "Activar NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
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
      "Tras el pago, escanee el recibo y envíelo a nutrirum@adicales.com indicando el email de registro de su cuenta y el plan elegido para activarlo.",
    emailLabel: "Email de registro de su cuenta",
    sendEmailBtn: "Enviar recibo por email",
    submitBtn: "Registrar mi solicitud",
    contact: "Contacto:",
  },
  en: {
    title: "Activate NutriRum PRO",
    subtitle: "Sarl Adicales Algerie",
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
      "After payment, scan your receipt and email it to nutrirum@adicales.com along with your account registration email and chosen plan for activation.",
    emailLabel: "Your account registration email",
    sendEmailBtn: "Email payment receipt",
    submitBtn: "Submit activation request",
    contact: "Contact:",
  },
} as const;

interface ActivationModalProps {
  open: boolean;
  locale: Locale;
  email: string;
  onEmailChange: (email: string) => void;
  onClose: () => void;
  onSubmitRequest: (email: string, planLabel: string, isTrial: boolean) => void;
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

  if (!open) return null;

  const c = COPY[locale];
  const currentPlan = PRO_PLANS.find((p) => p.id === selectedPlan) || PRO_PLANS[2];
  const selectedLabel = `${c.planLabels[currentPlan.id]} (${formatDA(currentPlan.priceDzd, 0, locale)})`;

  const receiptMailHref = `mailto:${ACTIVATION_EMAIL}?subject=${encodeURIComponent(
    `Activation NutriRum PRO — ${selectedLabel}`
  )}&body=${encodeURIComponent(
    `Bonjour,\n\nVeuillez trouver en pièce jointe le reçu scanné pour l'activation de mon abonnement NutriRum PRO.\n\nEmail d'inscription : ${email}\nFormule choisie : ${selectedLabel}\n\nMerci.`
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
                    {formatDA(plan.priceDzd, 0, locale)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Avantages inclus */}
        <ul className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-700">
          {c.features.map((f) => (
            <li key={f}>✓ {f}</li>
          ))}
        </ul>

        {/* Email d'inscription + instructions reçu */}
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
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-800"
            >
              <Mail className="h-4 w-4" />
              {c.sendEmailBtn}
            </a>
            <button
              type="submit"
              className="rounded-xl border border-brand-700 py-2.5 text-xs font-bold text-brand-800 hover:bg-brand-50"
            >
              {c.submitBtn}
            </button>
          </div>

          <p className="text-center text-[11px] font-medium text-slate-600">
            {c.contact}{" "}
            <a
              href={`mailto:${ACTIVATION_EMAIL}`}
              className="font-bold text-brand-700 hover:underline"
            >
              {ACTIVATION_EMAIL}
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
