"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function SwRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  return (
    <div className="no-print fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-lg md:bottom-4 md:left-auto md:right-4">
      <div className="text-xs">
        <div className="font-semibold">Installer NutriRum by ADICALES</div>
        <div className="text-slate-300">Accès plein écran & hors ligne sur Android.</div>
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
          Installer
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1 text-slate-300 hover:bg-slate-800"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
