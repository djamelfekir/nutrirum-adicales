"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  PaymentPlanId,
  capturePayPalOrderApi,
  createPayPalOrderApi,
} from "@/lib/api-client";

declare global {
  interface Window {
    paypal?: {
      Buttons: (config: {
        style?: Record<string, string | number | boolean>;
        createOrder: () => Promise<string>;
        onApprove: (data: { orderID: string }) => Promise<void>;
        onError?: (err: unknown) => void;
        onCancel?: () => void;
      }) => {
        render: (el: HTMLElement) => Promise<void>;
        close?: () => Promise<void>;
      };
    };
  }
}

interface PayPalCheckoutButtonProps {
  clientId: string;
  authToken: string;
  planId: PaymentPlanId;
  onSuccess: (expiresAt: string | null) => void;
  onError: (message: string) => void;
  loadingLabel: string;
}

const SCRIPT_ID = "nutrirum-paypal-sdk";

function loadPayPalSdk(clientId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.paypal) {
        resolve();
        return;
      }
      if (existing.dataset.clientId !== clientId) {
        existing.remove();
      } else {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error("PayPal SDK load error")), {
          once: true,
        });
        return;
      }
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=EUR&intent=capture&enable-funding=card`;
    script.async = true;
    script.dataset.clientId = clientId;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Impossible de charger le SDK PayPal."));
    document.head.appendChild(script);
  });
}

function extractPayPalErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  try {
    const text = JSON.stringify(err);
    if (text && text !== "{}") return text.slice(0, 200);
  } catch {
    // ignore
  }
  return "Erreur lors du paiement PayPal. Veuillez réessayer.";
}

export function PayPalCheckoutButton({
  clientId,
  authToken,
  planId,
  onSuccess,
  onError,
  loadingLabel,
}: PayPalCheckoutButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastErrorRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let instance: { close?: () => Promise<void> } | null = null;

    lastErrorRef.current = null;
    setLoading(true);
    loadPayPalSdk(clientId)
      .then(async () => {
        if (cancelled || !containerRef.current || !window.paypal) return;
        containerRef.current.innerHTML = "";
        const buttons = window.paypal.Buttons({
          style: {
            layout: "vertical",
            shape: "rect",
            color: "gold",
            label: "paypal",
          },
          createOrder: async () => {
            lastErrorRef.current = null;
            try {
              const res = await createPayPalOrderApi(authToken, planId);
              if (!res.order_id) {
                throw new Error("ID de commande PayPal manquant.");
              }
              return res.order_id;
            } catch (err) {
              const msg = extractPayPalErrorMessage(err);
              lastErrorRef.current = msg;
              onError(msg);
              throw err;
            }
          },
          onApprove: async (data) => {
            lastErrorRef.current = null;
            try {
              const captured = await capturePayPalOrderApi(authToken, data.orderID);
              onSuccess(captured.expires_at);
            } catch (err) {
              const msg = extractPayPalErrorMessage(err);
              lastErrorRef.current = msg;
              onError(msg);
            }
          },
          onError: (err) => {
            const msg = lastErrorRef.current || extractPayPalErrorMessage(err);
            onError(msg);
          },
        });
        instance = buttons;
        await buttons.render(containerRef.current);
      })
      .catch((err) => {
        if (!cancelled) {
          onError(extractPayPalErrorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (instance?.close) {
        instance.close().catch(() => {});
      }
    };
  }, [clientId, authToken, planId, onSuccess, onError]);

  return (
    <div className="min-h-[48px] w-full overflow-visible">
      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-3 text-xs font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          {loadingLabel}
        </div>
      )}
      <div ref={containerRef} className="w-full" />
    </div>
  );
}
