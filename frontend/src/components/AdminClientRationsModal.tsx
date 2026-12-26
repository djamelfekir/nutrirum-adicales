"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { ApiRationSnapshot } from "@/lib/api-client";
import { IngredientItem } from "@/lib/types";
import { Locale } from "@/lib/i18n";
import { formatDA, formatNum } from "@/lib/format";

interface AdminClientRationsModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  loading: boolean;
  error?: string | null;
  snapshots: ApiRationSnapshot[];
  ingredients: IngredientItem[];
  locale: Locale;
  onClose: () => void;
  onLoadIntoWorkspace: (snap: ApiRationSnapshot) => void;
}

export function AdminClientRationsModal({
  open,
  title,
  subtitle,
  loading,
  error,
  snapshots,
  ingredients,
  locale,
  onClose,
  onLoadIntoWorkspace,
}: AdminClientRationsModalProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ingMap = useMemo(
    () => new Map(ingredients.map((i) => [i.code, i])),
    [ingredients]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return snapshots;
    return snapshots.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.farm_name || "").toLowerCase().includes(q) ||
        (s.company_name || "").toLowerCase().includes(q) ||
        (s.user_email || "").toLowerCase().includes(q)
    );
  }, [snapshots, search]);

  useEffect(() => {
    if (!open) {
      setSearch("");
      setSelectedId(null);
      return;
    }
    if (filtered.length > 0 && (!selectedId || !filtered.some((s) => s.id === selectedId))) {
      setSelectedId(filtered[0].id);
    }
  }, [open, filtered, selectedId]);

  if (!open) return null;

  const selected = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const profile = (selected?.profile_json || {}) as Record<string, unknown>;
  const evalObj = (selected?.evaluation_json || {}) as {
    coveragePct?: Record<string, number>;
    alerts?: Array<{ level?: string; message?: string }>;
    lines?: Array<{
      code: string;
      name?: string;
      qtyAsFedKg: number;
      qtyDmKg: number;
      pctDm: number;
      costPerHeadDay: number;
    }>;
  };
  const coverage = evalObj.coveragePct || {};
  const alerts = evalObj.alerts || [];

  const detailLines = selected
    ? evalObj.lines && evalObj.lines.length > 0
      ? evalObj.lines
      : Object.entries(selected.quantities_json || {})
          .filter(([, q]) => Number(q) > 0)
          .map(([code, q]) => {
            const ing = ingMap.get(code);
            const qty = Number(q);
            const dm = ing ? (qty * ing.dmPct) / 100 : qty;
            const price = selected.prices_json?.[code] ?? ing?.priceDzdKg ?? 0;
            return {
              code,
              name: ing?.name || code,
              qtyAsFedKg: qty,
              qtyDmKg: dm,
              pctDm: selected.total_dm_kg > 0 ? (dm / selected.total_dm_kg) * 100 : 0,
              costPerHeadDay: qty * price,
            };
          })
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#77bc1f]/15 text-brand-800">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold sm:text-base">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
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

        {/* Body */}
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-20 text-xs text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-brand-700" />
            Chargement de l&apos;historique des formules...
          </div>
        ) : error ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-xs text-red-700">
            <AlertTriangle className="h-6 w-6" />
            {error}
          </div>
        ) : snapshots.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center text-xs text-slate-500">
            <ClipboardList className="h-8 w-8 text-slate-300" />
            <p className="font-semibold text-slate-700">Aucune formule sauvegardée pour l&apos;instant.</p>
            <p>Dès que cet abonné enregistre ou optimise une ration, elle apparaîtra ici.</p>
          </div>
        ) : (
          <div className="grid flex-1 overflow-hidden md:grid-cols-[320px_1fr]">
            {/* Colonne gauche : liste */}
            <div className="flex flex-col overflow-hidden border-b border-slate-200 bg-slate-50 md:border-b-0 md:border-r">
              <div className="border-b border-slate-200 p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher une formule, ferme, email..."
                    className="w-full rounded-lg border border-slate-300 bg-white py-1.5 ps-8 pe-2.5 text-xs focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-[10px] font-semibold text-slate-500">
                  {filtered.length} formule{filtered.length > 1 ? "s" : ""}
                </p>
              </div>
              <div className="max-h-56 overflow-y-auto p-2 md:max-h-none md:flex-1">
                {filtered.map((s) => {
                  const active = selected?.id === s.id;
                  const dateLabel = s.created_at
                    ? new Date(s.created_at).toLocaleString("fr-DZ", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—";
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedId(s.id)}
                      className={`mb-1.5 w-full rounded-xl border p-2.5 text-start transition ${
                        active
                          ? "border-brand-600 bg-white shadow-sm ring-1 ring-brand-200"
                          : "border-slate-200 bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="truncate text-xs font-extrabold text-slate-900">{s.name}</span>
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {s.standard}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold ${
                            s.mode === "optimize"
                              ? "bg-violet-50 text-violet-700 ring-1 ring-violet-200"
                              : "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                          }`}
                        >
                          {s.mode === "optimize" && <Sparkles className="h-2.5 w-2.5" />}
                          {s.mode === "optimize" ? "Optimisation" : "Simulation"}
                        </span>
                        <span className="font-semibold text-brand-800">
                          {formatDA(s.cost_per_head_day, 1, locale)}/j
                        </span>
                      </div>
                      {(s.company_name || s.farm_name) && (
                        <div className="mt-1 truncate text-[10px] text-slate-500">
                          {[s.company_name, s.farm_name].filter(Boolean).join(" · ")}
                        </div>
                      )}
                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] tabular-nums text-slate-400">
                        <span>{dateLabel}</span>
                        {s.latitude != null && s.longitude != null && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-semibold text-emerald-700">
                            <MapPin className="h-2.5 w-2.5" />
                            {s.latitude.toFixed(3)}, {s.longitude.toFixed(3)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colonne droite : détail complet */}
            {selected && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-extrabold text-slate-900">{selected.name}</h4>
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800 ring-1 ring-brand-200">
                        {selected.standard}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          selected.mode === "optimize"
                            ? "bg-violet-50 text-violet-700 ring-1 ring-violet-200"
                            : "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                        }`}
                      >
                        {selected.mode === "optimize" ? "Optimisation moindre coût" : "Simulation manuelle"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {selected.company_name ? `${selected.company_name} · ` : ""}
                      {selected.user_name ? `${selected.user_name} ` : ""}
                      {selected.user_email ? `(${selected.user_email})` : ""}
                      {selected.farm_name ? ` — Ferme : ${selected.farm_name}` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                      {selected.latitude != null && selected.longitude != null ? (
                        <a
                          href={`https://www.google.com/maps?q=${selected.latitude},${selected.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-mono font-bold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
                          title="Ouvrir la position exacte dans Google Maps"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                          <span className="font-sans text-[10px] font-semibold text-emerald-700 underline ms-1">
                            Google Maps
                          </span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0" />
                          Position GPS non disponible pour cette formule
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadIntoWorkspace(selected)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-800"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Charger dans le calculateur
                  </button>
                </div>

                {/* KPIs */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <KpiBox label="Coût / tête / jour" value={formatDA(selected.cost_per_head_day, 2, locale)} />
                  <KpiBox
                    label="Coût / L lait"
                    value={
                      selected.cost_per_liter_milk !== null
                        ? `${formatDA(selected.cost_per_liter_milk, 2, locale)}/L`
                        : "—"
                    }
                  />
                  <KpiBox
                    label="Brut / MS (kg)"
                    value={`${formatNum(selected.total_as_fed_kg, 2)} / ${formatNum(selected.total_dm_kg, 2)}`}
                  />
                  <KpiBox
                    label="Marge IOFC / j"
                    value={
                      selected.iofc_per_head_day !== null
                        ? formatDA(selected.iofc_per_head_day, 0, locale)
                        : `${selected.head_count} têtes`
                    }
                  />
                </div>

                {/* Profil animal */}
                {Object.keys(profile).length > 0 && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-700">
                    <span className="font-bold text-slate-900">Profil du lot : </span>
                    {[
                      profile.species ? String(profile.species) : null,
                      profile.animalCategory ? `cat: ${String(profile.animalCategory)}` : null,
                      profile.dairyBreed ? `race: ${String(profile.dairyBreed)}` : null,
                      profile.youngBullType ? `type: ${String(profile.youngBullType)}` : null,
                      `${selected.head_count} têtes`,
                      profile.liveWeightKg ? `PV ${String(profile.liveWeightKg)} kg` : null,
                      Number(profile.milkYieldL) > 0 ? `Lait ${String(profile.milkYieldL)} L/j` : null,
                      Number(profile.targetAdgG) > 0 ? `GMQ ${String(profile.targetAdgG)} g/j` : null,
                      profile.bodyConditionScore !== undefined
                        ? `NEC ${String(profile.bodyConditionScore)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                )}

                {/* Couvertures */}
                {Object.keys(coverage).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Object.entries(coverage).map(([k, v]) => (
                      <span
                        key={k}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          v >= 95 && v <= 115
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                            : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                        }`}
                      >
                        {k}: {formatNum(v, 0)}%
                      </span>
                    ))}
                  </div>
                )}

                {/* Composition */}
                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-[11px]">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 text-start font-bold">Matière première</th>
                        <th className="px-2 py-2 text-end font-bold">kg brut</th>
                        <th className="px-2 py-2 text-end font-bold">kg MS</th>
                        <th className="px-2 py-2 text-end font-bold">% MS</th>
                        <th className="px-3 py-2 text-end font-bold">Coût / j</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {detailLines.map((line) => (
                        <tr key={line.code}>
                          <td className="px-3 py-1.5">
                            <span className="font-bold text-slate-900">
                              {line.name || ingMap.get(line.code)?.name || line.code}
                            </span>
                            <span className="ms-1.5 text-[10px] text-slate-400">{line.code}</span>
                          </td>
                          <td className="px-2 py-1.5 text-end font-semibold">{formatNum(line.qtyAsFedKg, 2)}</td>
                          <td className="px-2 py-1.5 text-end">{formatNum(line.qtyDmKg, 2)}</td>
                          <td className="px-2 py-1.5 text-end">{formatNum(line.pctDm, 1)}%</td>
                          <td className="px-3 py-1.5 text-end font-semibold text-brand-800">
                            {formatDA(line.costPerHeadDay, 1, locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Alertes */}
                {alerts.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {alerts.map((al, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 rounded-lg px-3 py-2 text-[11px] ${
                          al.level === "critical"
                            ? "bg-red-50 text-red-800"
                            : al.level === "warning"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-slate-50 text-slate-700"
                        }`}
                      >
                        {al.level === "info" ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{al.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function KpiBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
      <div className="text-[10px] font-semibold text-slate-500">{label}</div>
      <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">{value}</div>
    </div>
  );
}
