"use client";

import { useEffect, useState } from "react";
import { Download, PlusSquare, RefreshCw, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const IOS_DISMISS_KEY = "nutrirum_ios_install_dismissed_at";
const IOS_DISMISS_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const TEXTS = {
  fr: {
    installTitle: "Installer NutriRum by ADICALES",
    installSub: "Accès plein écran & hors ligne sur Android.",
    installBtn: "Installer",
    iosBannerTitle: "Installer sur votre iPhone",
    iosBannerSub: "Ajoutez l'icône sur l'écran d'accueil pour un accès direct.",
    iosBannerBtn: "Installer",
    iosModalTitle: "Installer NutriRum sur iPhone",
    iosModalSub:
      "L'icône apparaîtra sur votre écran d'accueil et s'ouvrira comme une vraie application plein écran :",
    iosStep1: "Ouvrez ce site dans Safari et touchez l'icône Partager.",
    iosStep2: "Choisissez « Sur l'écran d'accueil ».",
    iosStep3: "Touchez « Ajouter » — l'icône NutriRum est prête !",
    iosClose: "Compris",
    updateTitle: "Nouvelle mise à jour disponible",
    updateSub: "Toutes vos données, rations et réglages seront conservés.",
    updateBtn: "Mettre à jour",
  },
  ar: {
    installTitle: "تثبيت NutriRum by ADICALES",
    installSub: "تشغيل بملء الشاشة وبدون إنترنت على أندرويد.",
    installBtn: "تثبيت",
    iosBannerTitle: "تثبيت التطبيق على آيفون",
    iosBannerSub: "أضف الأيقونة إلى الشاشة الرئيسية للدخول المباشر.",
    iosBannerBtn: "تثبيت",
    iosModalTitle: "تثبيت NutriRum على iPhone",
    iosModalSub: "ستظهر الأيقونة على الشاشة الرئيسية ويفتح التطبيق بملء الشاشة:",
    iosStep1: "افتح الموقع في متصفح Safari واضغط على زر المشاركة.",
    iosStep2: "اختر « إضافة إلى الشاشة الرئيسية ».",
    iosStep3: "اضغط على « إضافة » — ستجد أيقونة NutriRum مباشرة!",
    iosClose: "فهمت",
    updateTitle: "يتوفر تحديث جديد للتطبيق",
    updateSub: "سيتم الاحتفاظ بجميع بياناتك وعلائقك كما هي.",
    updateBtn: "تحديث الآن",
  },
  es: {
    installTitle: "Instalar NutriRum by ADICALES",
    installSub: "Pantalla completa y modo sin conexión en Android.",
    installBtn: "Instalar",
    iosBannerTitle: "Instalar en tu iPhone",
    iosBannerSub: "Añade el icono a la pantalla de inicio para acceso directo.",
    iosBannerBtn: "Instalar",
    iosModalTitle: "Instalar NutriRum en iPhone",
    iosModalSub: "El icono aparecerá en tu pantalla de inicio en modo pantalla completa:",
    iosStep1: "Abre este sitio en Safari y pulsa el botón Compartir.",
    iosStep2: "Selecciona « Añadir a pantalla de inicio ».",
    iosStep3: "Pulsa « Añadir » — ¡el icono de NutriRum estará listo!",
    iosClose: "Entendido",
    updateTitle: "Nueva actualización disponible",
    updateSub: "Todos tus datos, raciones y ajustes se conservarán.",
    updateBtn: "Actualizar",
  },
  en: {
    installTitle: "Install NutriRum by ADICALES",
    installSub: "Full screen & offline access on Android.",
    installBtn: "Install",
    iosBannerTitle: "Install on your iPhone",
    iosBannerSub: "Add the icon to your home screen for instant access.",
    iosBannerBtn: "Install",
    iosModalTitle: "Install NutriRum on iPhone",
    iosModalSub: "The icon will appear on your home screen and open full screen:",
    iosStep1: "Open this site in Safari and tap the Share button.",
    iosStep2: "Scroll and tap « Add to Home Screen ».",
    iosStep3: "Tap « Add » — the NutriRum icon is ready!",
    iosClose: "Got it",
    updateTitle: "New update available",
    updateSub: "All your data, rations, and settings will be preserved.",
    updateBtn: "Update now",
  },
};

function getCurrentLang(): keyof typeof TEXTS {
  if (typeof document === "undefined") return "fr";
  const l = document.documentElement.lang;
  if (l === "ar" || l === "es" || l === "en") return l;
  return "fr";
}

function detectIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIosDevice = /iphone|ipad|ipod/i.test(ua);
  const isIpadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isIosDevice || isIpadOs;
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true
  );
}

export function SwRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);
  const [showIosBanner, setShowIosBanner] = useState(false);
  const [showIosModal, setShowIosModal] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [lang, setLang] = useState<keyof typeof TEXTS>("fr");

  useEffect(() => {
    setLang(getCurrentLang());

    const observer = new MutationObserver(() => setLang(getCurrentLang()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    // Détection automatique iPhone / iPad (non installé en standalone)
    if (detectIos() && !isStandaloneMode()) {
      try {
        const dismissedAt = Number(localStorage.getItem(IOS_DISMISS_KEY) || "0");
        if (!dismissedAt || Date.now() - dismissedAt > IOS_DISMISS_DAYS_MS) {
          setShowIosBanner(true);
        }
      } catch {
        setShowIosBanner(true);
      }
    }

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          if (reg.waiting && navigator.serviceWorker.controller) {
            setWaitingWorker(reg.waiting);
          }

          reg.addEventListener("updatefound", () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener("statechange", () => {
              if (next.state === "installed" && navigator.serviceWorker.controller) {
                setWaitingWorker(next);
              }
            });
          });

          const checkUpdate = () => {
            if (document.visibilityState === "visible") {
              reg.update().catch(() => {});
            }
          };
          document.addEventListener("visibilitychange", checkUpdate);
          const interval = window.setInterval(checkUpdate, 30 * 60 * 1000);

          return () => {
            document.removeEventListener("visibilitychange", checkUpdate);
            window.clearInterval(interval);
          };
        })
        .catch(() => {});
    }

    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);

    return () => {
      observer.disconnect();
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      }
    };
  }, []);

  const dismissIos = () => {
    setShowIosBanner(false);
    setShowIosModal(false);
    try {
      localStorage.setItem(IOS_DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  const t = TEXTS[lang];

  // Priorité 1 : bannière de mise à jour
  if (waitingWorker) {
    return (
      <div className="no-print fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-[#77bc1f] bg-slate-900 px-4 py-3 text-white shadow-2xl md:bottom-4 md:left-auto md:right-4">
        <div className="text-xs">
          <div className="font-extrabold text-[#9ee146]">{t.updateTitle}</div>
          <div className="text-slate-300">{t.updateSub}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={() => waitingWorker.postMessage({ type: "SKIP_WAITING" })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#77bc1f] px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.updateBtn}
          </button>
          <button
            onClick={() => setWaitingWorker(null)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // Priorité 2 : installation Android (native 1 clic)
  if (deferredPrompt && !dismissedInstall) {
    return (
      <div className="no-print fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-lg md:bottom-4 md:left-auto md:right-4">
        <div className="flex items-center gap-2.5 text-xs">
          <img
            src="/icons/icon-192.png"
            alt="NutriRum"
            className="h-9 w-9 shrink-0 rounded-lg border border-slate-700 object-cover"
          />
          <div>
            <div className="font-semibold">{t.installTitle}</div>
            <div className="text-slate-300">{t.installSub}</div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={async () => {
              await deferredPrompt.prompt();
              await deferredPrompt.userChoice;
              setDeferredPrompt(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#77bc1f] px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            {t.installBtn}
          </button>
          <button
            onClick={() => setDismissedInstall(true)}
            className="rounded-lg p-1 text-slate-300 hover:bg-slate-800"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // Priorité 3 : détection automatique iPhone / iPad (PWA sur l'écran d'accueil)
  if (!showIosBanner) return null;

  return (
    <>
      <div className="no-print fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#77bc1f]/60 bg-slate-900 px-3.5 py-3 text-white shadow-2xl md:bottom-4 md:left-auto md:right-4">
        <div className="flex items-center gap-2.5 text-xs">
          <img
            src="/icons/icon-192.png"
            alt="NutriRum"
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-700 object-cover shadow"
          />
          <div>
            <div className="flex items-center gap-1 font-extrabold text-white">
              <Smartphone className="h-3.5 w-3.5 text-[#9ee146]" />
              {t.iosBannerTitle}
            </div>
            <div className="text-[11px] leading-snug text-slate-300">{t.iosBannerSub}</div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowIosModal(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#77bc1f] px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            {t.iosBannerBtn}
          </button>
          <button
            type="button"
            onClick={dismissIos}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showIosModal && (
        <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/icon-192.png"
                  alt="NutriRum by ADICALES"
                  className="h-12 w-12 rounded-xl border border-slate-200 shadow-sm"
                />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">{t.iosModalTitle}</h3>
                  <p className="text-[11px] text-slate-500">NutriRum by ADICALES</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600">{t.iosModalSub}</p>

            <ol className="mt-4 space-y-2.5 text-xs text-slate-800">
              <li className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                  <Share className="h-4 w-4" />
                </span>
                <span>
                  <strong>1.</strong> {t.iosStep1}
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <PlusSquare className="h-4 w-4" />
                </span>
                <span>
                  <strong>2.</strong> {t.iosStep2}
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#77bc1f]/25 text-brand-800">
                  <Download className="h-4 w-4" />
                </span>
                <span>
                  <strong>3.</strong> {t.iosStep3}
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosModal(false)}
              className="mt-4 w-full rounded-xl bg-brand-700 py-2.5 text-xs font-extrabold text-white hover:bg-brand-800"
            >
              {t.iosClose}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
