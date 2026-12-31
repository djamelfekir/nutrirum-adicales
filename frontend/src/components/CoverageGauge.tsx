"use client";

interface CoverageGaugeProps {
  label: string;
  pct: number;
  detail?: string;
  isLimit?: boolean; // true pour UE / Capacité d'Ingestion (doit rester <= 100%)
  overrideStatus?: "ok" | "warning" | "critical";
}

export function CoverageGauge({
  label,
  pct,
  detail,
  isLimit = false,
  overrideStatus,
}: CoverageGaugeProps) {
  let color = "bg-emerald-600";
  let textColor = "text-emerald-700";

  if (overrideStatus === "critical") {
    color = "bg-red-600";
    textColor = "text-red-700";
  } else if (overrideStatus === "warning") {
    color = "bg-amber-500";
    textColor = "text-amber-700";
  } else if (overrideStatus === "ok") {
    color = "bg-emerald-600";
    textColor = "text-emerald-700";
  } else if (isLimit) {
    if (pct > 100.1) {
      color = "bg-red-600";
      textColor = "text-red-700";
    } else if (pct > 92) {
      color = "bg-amber-500";
      textColor = "text-amber-700";
    }
  } else {
    if (pct < 95) {
      color = "bg-red-500";
      textColor = "text-red-700";
    } else if (pct > 125) {
      color = "bg-amber-500";
      textColor = "text-amber-700";
    }
  }

  const width = Math.min(100, Math.max(0, pct));

  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="flex items-center gap-1.5">
          {detail && <span className="text-[11px] text-slate-400">{detail}</span>}
          <span className={`font-bold tabular-nums ${textColor}`}>{pct.toFixed(1)}%</span>
        </span>
      </div>
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${width}%` }}
        />
        <div
          className="absolute bottom-0 top-0 w-px bg-slate-500/60"
          style={{ left: "100%" }}
          title="100% des besoins"
        />
      </div>
    </div>
  );
}
