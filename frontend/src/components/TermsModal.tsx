"use client";

import { CheckCircle2, FileText, X } from "lucide-react";
import { LOCALE_META, Locale } from "@/lib/i18n";

interface TermsModalProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
  onAccept?: () => void;
}

const TERMS_CONTENT: Record<
  Locale,
  {
    title: string;
    updated: string;
    acceptBtn: string;
    closeBtn: string;
    sections: Array<{ heading: string; body: string }>;
  }
> = {
  fr: {
    title: "Conditions Générales d'Utilisation et de Vente (CGU / CGV)",
    updated: "NutriRum by ADICALES — SARL ADICALES Algérie · Version 1.0 (Décembre 2026)",
    acceptBtn: "J'accepte les conditions",
    closeBtn: "Fermer",
    sections: [
      {
        heading: "1. Objet et accès au service",
        body: "NutriRum by ADICALES est une application SaaS (web et mobile) d'aide au calcul et à l'optimisation de rations pour ruminants (bovins, ovins, caprins), basée sur les référentiels INRA 2018 et FEDNA 2019. L'inscription crée un compte utilisateur personnel (formule Gratuite limitée ou formule PRO sur abonnement).",
      },
      {
        heading: "2. Sauvegarde cloud, confidentialité et support technique",
        body: "En créant un compte, vous acceptez expressément que vos formulations, rations enregistrées, optimisations et profils de lots soient sauvegardés sur les serveurs sécurisés de SARL ADICALES afin d'assurer la synchronisation multi-appareils (PC, smartphone, tablette) ainsi que l'assistance et le support technique de l'équipe ADICALES. Vos données techniques ne sont ni vendues ni cédées à des tiers commerciaux.",
      },
      {
        heading: "3. Achat et tarifs des abonnements PRO",
        body: "Les abonnements PRO sont proposés pour des durées de 3 mois, 6 mois ou 1 an. La devise affichée dépend de la zone géographique détectée (Dinars Algériens DZD en Algérie, Euros EUR hors Algérie). Une période d'essai gratuite de 7 jours peut être accordée sur demande par email.",
      },
      {
        heading: "4. Modalités de paiement et activation",
        body: "En Algérie, le règlement s'effectue par virement bancaire, CCP ou BaridiMob (Edahabia / CIB) après demande des coordonnées par email à nutrirum@adicales.com et envoi du reçu scanné. Hors Algérie, le paiement s'effectue via PayPal à réception du lien de paiement envoyé par email. L'activation est confirmée par email sous 24 à 48 heures ouvrées après vérification du paiement.",
      },
      {
        heading: "5. Renouvellement et politique de remboursement",
        body: "Les abonnements ne font l'objet d'aucun renouvellement ni prélèvement automatique sans accord préalable du client. Un remboursement intégral peut être demandé sous 7 jours calendaires suivant le paiement uniquement en cas d'erreur de facturation ou si le compte PRO n'a pas encore été utilisé. Passé ce délai ou après utilisation active du service, les périodes souscrites ne sont pas remboursables, mais l'accès reste maintenu jusqu'à leur date d'expiration.",
      },
      {
        heading: "6. Limites de responsabilité nutritionnelle",
        body: "NutriRum est un outil d'aide à la décision. Les valeurs nutritives tabulaires (INRA 2018 / FEDNA 2019) sont des références moyennes : la qualité réelle des fourrages et matières premières pouvant varier, des analyses de laboratoire et le conseil d'un nutritionniste ou vétérinaire demeurent recommandés avant toute distribution à grande échelle.",
      },
      {
        heading: "7. Propriété intellectuelle, anti-copie et anti-scraping",
        body: "Le code source, les algorithmes de calcul et d'optimisation, les bases de données nutritionnelles consolidées, les formulations ADICALES, le design et les marques NutriRum / ADICALES sont la propriété exclusive de SARL ADICALES Algérie. Toute copie, clonage, aspiration automatisée (scraping), rétro-ingénierie, extraction massive de données ou partage/revente d'identifiants de compte est strictement interdite et expose son auteur à la suspension immédiate du compte et à des poursuites judiciaires.",
      },
      {
        heading: "8. Assistance technique et contact",
        body: "Pour toute question technique, demande d'essai gratuit, facturation, réclamation ou demande de suppression de compte et de données, contactez notre équipe à : nutrirum@adicales.com — SARL ADICALES Algérie (www.adicales.com).",
      },
    ],
  },
  ar: {
    title: "شروط الاستخدام والبيع العامة (CGU / CGV)",
    updated: "NutriRum by ADICALES — SARL ADICALES Algérie · الإصدار 1.0",
    acceptBtn: "أوافق على الشروط",
    closeBtn: "إغلاق",
    sections: [
      {
        heading: "1. موضوع الخدمة",
        body: "NutriRum by ADICALES هو تطبيق ويب وهاتف ذكي للمساعدة في حساب وتحسين علائق المجترات (أبقار، أغنام، ماعز) وفق مرجعي INRA 2018 و FEDNA 2019.",
      },
      {
        heading: "2. الحفظ السحابي والدعم التقني",
        body: "بإنشاء حساب، فإنك توافق على حفظ الصيغ والعلائق ونتائج التحسين وبيانات القطعان على خوادم SARL ADICALES لضمان المزامنة بين عدة أجهزة وتقديم الدعم التقني من طرف فريق ADICALES. لا يتم بيع بياناتك أو مشاركتها تجارياً مع أي طرف ثالث.",
      },
      {
        heading: "3. الاشتراكات والأسعار",
        body: "تتوفر اشتراكات PRO لمدة 3 أشهر أو 6 أشهر أو سنة كاملة. تُعرض العملة حسب الموقع الجغرافي (دينار جزائري داخل الجزائر، يورو خارجها). يمكن طلب فترة تجريبية مجانية لمدة 7 أيام عبر البريد الإلكتروني.",
      },
      {
        heading: "4. الدفع والتفعيل",
        body: "داخل الجزائر يتم الدفع عبر CCP أو بريدي موب (الذهبية / CIB) أو تحويل بنكي مع إرسال وصل الدفع إلى nutrirum@adicales.com. خارج الجزائر يتم الدفع عبر PayPal من خلال رابط يُرسل بالبريد الإلكتروني. يتم التفعيل خلال 24 إلى 48 ساعة عمل بعد تأكيد الدفع.",
      },
      {
        heading: "5. التجديد والاسترجاع",
        body: "لا يوجد تجديد أو خصم تلقائي دون موافقة العميل. يمكن طلب استرجاع المبلغ خلال 7 أيام فقط في حالة خطأ في الفوترة أو عدم استخدام الحساب المدفوع. بعد ذلك تبقى الخدمة فعّالة حتى نهاية المدة المشترك بها دون استرجاع.",
      },
      {
        heading: "6. المسؤولية التقنية",
        body: "يُعد التطبيق أداة مساعدة على اتخاذ القرار. يُنصح بإجراء تحاليل مخبرية للأعلاف واستشارة مختص تغذية أو طبيب بيطري عند تطبيق العلائق ميدانياً.",
      },
      {
        heading: "7. الملكية الفكرية ومنع النسخ والاستخراج الآلي",
        body: "إن الشيفرة المصدرية وخوارزميات الحساب والتحسين وقواعد البيانات الغذائية وتركيبات ADICALES والتصميم والعلامات التجارية NutriRum / ADICALES هي ملك حصري لشركة SARL ADICALES Algérie. يُمنع منعاً باتاً أي نسخ أو استنساخ أو استخراج آلي للبيانات (scraping) أو هندسة عكسية أو مشاركة بيانات الحساب مع الغير.",
      },
      {
        heading: "8. المساعدة التقنية والتواصل",
        body: "لأي استفسار أو طلب حذف الحساب والبيانات: nutrirum@adicales.com — www.adicales.com.",
      },
    ],
  },
  es: {
    title: "Condiciones Generales de Uso y Venta",
    updated: "NutriRum by ADICALES — SARL ADICALES Algérie · Versión 1.0",
    acceptBtn: "Acepto las condiciones",
    closeBtn: "Cerrar",
    sections: [
      {
        heading: "1. Objeto del servicio",
        body: "NutriRum by ADICALES es una plataforma SaaS (web y móvil) para el cálculo y optimización de raciones para rumiantes basada en INRA 2018 y FEDNA 2019.",
      },
      {
        heading: "2. Copias de seguridad en servidor y soporte técnico",
        body: "Al registrarse, acepta que sus fórmulas, raciones guardadas, optimizaciones y perfiles de lote se almacenen en los servidores de SARL ADICALES para permitir la sincronización entre dispositivos y el soporte técnico del equipo ADICALES. Sus datos no se venden ni ceden a terceros.",
      },
      {
        heading: "3. Compra y tarifas de suscripción PRO",
        body: "Las suscripciones PRO tienen una duración de 3 meses, 6 meses o 1 año. La moneda se determina por geolocalización IP (DZD en Argelia, EUR fuera de Argelia). Puede solicitarse una prueba gratuita de 7 días.",
      },
      {
        heading: "4. Pago y activación",
        body: "En Argelia el pago se realiza por CCP, BaridiMob (Edahabia/CIB) o transferencia enviando el comprobante a nutrirum@adicales.com. Fuera de Argelia el pago se gestiona mediante enlace PayPal enviado por email. Activación en 24–48 horas laborables.",
      },
      {
        heading: "5. Renovación y reembolsos",
        body: "No hay renovaciones automáticas sin consentimiento. El reembolso solo procede en los 7 días posteriores al pago en caso de error de facturación o si el servicio PRO no se ha utilizado. Tras su uso activo, el periodo contratado no es reembolsable.",
      },
      {
        heading: "6. Responsabilidad técnica",
        body: "NutriRum es una herramienta de apoyo a la decisión. Se recomienda contrastar las tablas medias con análisis de laboratorio y asesoramiento nutricional o veterinario.",
      },
      {
        heading: "7. Propiedad intelectual, anti-copia y anti-scraping",
        body: "El código fuente, los algoritmos de cálculo y optimización, las bases de datos nutricionales, las formulaciones de ADICALES y las marcas NutriRum / ADICALES son propiedad exclusiva de SARL ADICALES Algérie. Queda estrictamente prohibida toda copia, clonación, extracción automatizada (scraping), ingeniería inversa o compartición de cuentas.",
      },
      {
        heading: "8. Asistencia técnica y contacto",
        body: "Para soporte, facturación o solicitud de baja y eliminación de datos: nutrirum@adicales.com — www.adicales.com.",
      },
    ],
  },
  en: {
    title: "Terms of Use and Sale",
    updated: "NutriRum by ADICALES — SARL ADICALES Algérie · Version 1.0",
    acceptBtn: "I accept the terms",
    closeBtn: "Close",
    sections: [
      {
        heading: "1. Service scope",
        body: "NutriRum by ADICALES is a web and mobile SaaS application for ruminant ration formulation and optimization based on INRA 2018 and FEDNA 2019 standards.",
      },
      {
        heading: "2. Server backup, sync, and technical support",
        body: "By registering, you agree that your saved formulas, optimizations, and herd profiles are stored on SARL ADICALES servers to enable multi-device synchronization and technical support by the ADICALES team. Your data is never sold to third parties.",
      },
      {
        heading: "3. PRO subscriptions and pricing",
        body: "PRO subscriptions are offered for 3 months, 6 months, or 1 year. Currency is detected by IP address (DZD in Algeria, EUR outside Algeria). A 7-day free trial may be requested by email.",
      },
      {
        heading: "4. Payment and activation",
        body: "In Algeria, payments are made via CCP, BaridiMob (Edahabia/CIB), or bank transfer by emailing the receipt to nutrirum@adicales.com. Outside Algeria, payments are processed via a PayPal payment link sent by email. Activation occurs within 24–48 business hours.",
      },
      {
        heading: "5. Renewal and refund policy",
        body: "Subscriptions do not auto-renew without user agreement. Full refunds may be requested within 7 calendar days of payment only in case of billing error or if the PRO service has not been used. Active used periods are non-refundable.",
      },
      {
        heading: "6. Technical disclaimer",
        body: "NutriRum is a decision-support tool. Lab feed analyses and veterinary/nutritionist supervision are recommended before implementing rations on farm.",
      },
      {
        heading: "7. Intellectual property, anti-copying, and anti-scraping",
        body: "The source code, calculation and optimization algorithms, curated nutritional databases, ADICALES additive formulations, design, and NutriRum / ADICALES trademarks are the exclusive property of SARL ADICALES Algérie. Any copying, cloning, automated scraping, reverse engineering, bulk data extraction, or account credential sharing is strictly prohibited and may result in immediate account suspension and legal action.",
      },
      {
        heading: "8. Support and contact",
        body: "For support, billing, or account/data deletion requests: nutrirum@adicales.com — www.adicales.com.",
      },
    ],
  },
};

export function TermsModal({ open, locale, onClose, onAccept }: TermsModalProps) {
  if (!open) return null;
  const c = TERMS_CONTENT[locale];

  return (
    <div
      dir={LOCALE_META[locale].dir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold sm:text-base">{c.title}</h3>
              <p className="text-[11px] text-slate-500">{c.updated}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={c.closeBtn}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-700">
          {c.sections.map((s) => (
            <section key={s.heading}>
              <h4 className="font-extrabold text-slate-900">{s.heading}</h4>
              <p className="mt-1">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {c.closeBtn}
          </button>
          {onAccept && (
            <button
              type="button"
              onClick={() => {
                onAccept();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-brand-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              {c.acceptBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
