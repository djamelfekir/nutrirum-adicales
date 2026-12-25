"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const TEXTS = {
  fr: {
    installTitle: "Installer NutriRum by ADICALES",
    installSub: "Accès plein écran & hors ligne sur Android.",
    installBtn: "Installer",
    updateTitle: "Nouvelle mise à jour disponible",
    updateSub: "Toutes vos données, rations et réglages seront conservés.",
    updateBtn: "Mettre à jour",
  },
  ar: {
    installTitle: "تثبيت NutriRum by ADICALES",
    installSub: "تشغيل بملء الشاشة وبدون إنترنت على أندرويد.",
    installBtn: "تثبيت",
    updateTitle: "يتوفر تحديث جديد للتطبيق",
    updateSub: "سيتم الاحتفاظ بجميع بياناتك وعلائقك كما هي.",
    updateBtn: "تحديث الآن",
  },
  es: {
    installTitle: "Instalar NutriRum by ADICALES",
    installSub: "Pantalla completa y modo sin conexión en Android.",
    installBtn: "Instalar",
    updateTitle: "Nueva actualización disponible",
    updateSub: "Todos tus datos, raciones y ajustes se conservarán.",
    updateBtn: "Actualizar",
  },
  en: {
    installTitle: "Install NutriRum by ADICALES",
    installSub: "Full screen & offline access on Android.",
    installBtn: "Install",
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

export function SwRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [lang, setLang] = useState<keyof typeof TEXTS>("fr");

  useEffect(() => {
    setLang(getCurrentLang());

    const observer = new MutationObserver(() => setLang(getCurrentLang()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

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
          // Si une nouvelle version attend déjà au lancement
          if (reg.waiting && navigator.serviceWorker.controller) {
            setWaitingWorker(reg.waiting);
          }

          // Détecte une nouvelle version téléchargée en arrière-plan
          reg.addEventListener("updatefound", () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener("statechange", () => {
              if (next.state === "installed" && navigator.serviceWorker.controller) {
                setWaitingWorker(next);
              }
            });
          });

          // Vérifie les mises à jour à chaque retour sur l'application Android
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

  const t = TEXTS[lang];

  // Priorité à la bannière de mise à jour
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

  if (!deferredPrompt || dismissedInstall) return null;

  return (
    <div className="no-print fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-lg md:bottom-4 md:left-auto md:right-4">
      <div className="text-xs">
        <div className="font-semibold">{t.installTitle}</div>
        <div className="text-slate-300">{t.installSub}</div>
      </div>
      <div className="flex items-center gap-1.5">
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
