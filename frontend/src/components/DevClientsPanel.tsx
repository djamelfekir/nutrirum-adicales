"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Mail,
  MapPin,
  Plus,
  Search,
  ShieldOff,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { ClientAccountRecord } from "@/lib/types";
import { Locale, TRANSLATIONS } from "@/lib/i18n";
import { formatDuration } from "@/lib/format";

interface DevClientsPanelProps {
  clients: ClientAccountRecord[];
  onActivateClient: (
    id: string,
    plan: "free" | "pro",
    durationDays?: number,
    isTrial?: boolean
  ) => void;
  onAddDemoClient: (companyName: string, contactName: string, email: string) => void;
  onViewClientRations?: (client: ClientAccountRecord) => void;
  onViewAllRations?: () => void;
  locale?: Locale;
}

interface EmailPreview {
  to: string;
  subject: string;
  body: string;
  periodLabel: string;
  expiresAt: string;
}

function buildPreviewEmail(
  client: ClientAccountRecord,
  durationDays: number,
  isTrial: boolean
): EmailPreview {
  const d = new Date();
  d.setDate(d.getDate() + durationDays);
  const exp = d.toLocaleDateString("fr-DZ");
  const periodLabel = isTrial
    ? `Période d'essai PRO (${durationDays} jours)`
    : `Abonnement PRO (${durationDays} jours)`;
  const subject = isTrial
    ? `NutriRum by ADICALES — Votre essai gratuit PRO (${durationDays} jours) est activé`
    : `NutriRum by ADICALES — Votre abonnement PRO (${durationDays} jours) est activé`;
  const body = `Bonjour ${client.contactName},

${isTrial ? `Votre période d'essai PRO gratuite de ${durationDays} jours` : `Votre abonnement PRO (${durationDays} jours)`} pour ${client.companyName} sur NutriRum by ADICALES est désormais actif.

Date d'expiration : ${exp}

Fonctionnalités débloquées :
- Catalogue complet des matières premières & aliments personnalisés
- Normes INRA (France) et FEDNA (Espagne)
- Toutes espèces et taille de lot illimitée
- Espace Admin (vérification des nutriments)
- Fiches PDF propres sans filigrane TEST

Sarl Adicales Algerie — www.adicales.com`;

  return { to: client.email, subject, body, periodLabel, expiresAt: exp };
}

export function DevClientsPanel({
  clients,
  onActivateClient,
  onAddDemoClient,
  onViewClientRations,
  onViewAllRations,
  locale = "fr",
}: DevClientsPanelProps) {
  const t = TRANSLATIONS[locale];
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "trial" | "free" | "pro">("all");
  const [newCompany, setNewCompany] = useState("");
  const [newContact, setNewContact] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailPreview, setEmailPreview] = useState<EmailPreview | null>(null);
  const [copied, setCopied] = useState(false);

  const pendingReqCount = useMemo(
    () => clients.filter((c) => c.activationRequested && c.plan === "free").length,
    [clients]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter === "pending" && !(c.activationRequested && c.plan === "free")) return false;
      if (filter === "trial" && !(c.plan !== "free" && c.isTrial)) return false;
      if (filter === "free" && c.plan !== "free") return false;
      if (filter === "pro" && !(c.plan !== "free" && !c.isTrial)) return false;
      if (
        q &&
        !c.companyName.toLowerCase().includes(q) &&
        !c.contactName.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [clients, search, filter]);

  const handleActivateWithEmail = (
    client: ClientAccountRecord,
    durationDays: number,
    isTrial = false
  ) => {
    onActivateClient(client.id, "pro", durationDays, isTrial);
    setEmailPreview(buildPreviewEmail(client, durationDays, isTrial));
    setCopied(false);
  };

  return (
    <section className="rounded-2xl border-2 border-slate-900/15 bg-slate-900 p-5 text-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#77bc1f] text-slate-950">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">{t.devTitle}</h2>
            <p className="mt-0.5 text-xs text-slate-300">{t.devSub}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onViewAllRations && (
            <button
              type="button"
              onClick={onViewAllRations}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#77bc1f] px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:opacity-90"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Toutes les formules
            </button>
          )}
          {pendingReqCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
              <Clock className="h-3.5 w-3.5" />
              {pendingReqCount} demande{pendingReqCount > 1 ? "s" : ""} en attente
            </span>
          )}
        </div>
      </div>

      {/* Filtres & recherche */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par email, ferme ou nom..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-[#77bc1f] focus:outline-none"
          />
        </div>
        <div className="inline-flex flex-wrap rounded-lg bg-slate-800 p-0.5 text-[11px] font-bold">
          {(
            [
              { id: "all", label: t.statusAll },
              { id: "pending", label: `${t.filterPending} (${pendingReqCount})` },
              { id: "trial", label: t.filterTrial },
              { id: "free", label: t.roleFree },
              { id: "pro", label: "PRO" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-md px-2.5 py-1 transition ${
                filter === f.id ? "bg-[#77bc1f] text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des clients */}
      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-700 bg-slate-950/60">
        <table className="w-full text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="px-3 py-2.5 text-left">{locale === "ar" ? "العميل / الشركة" : "Client / Société"}</th>
              <th className="px-2 py-2.5 text-left">Email</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "الاشتراك" : "Plan"}</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "بداية / نهاية" : locale === "en" ? "Start / End" : "Début / Fin"}</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "آخر دخول" : locale === "es" ? "Último acceso" : locale === "en" ? "Last login" : "Dern. connexion"}</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "IP" : "IP"}</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "الموقع GPS" : locale === "es" ? "Ubicación GPS" : locale === "en" ? "GPS location" : "Position GPS"}</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "المدة" : locale === "es" ? "Tiempo" : locale === "en" ? "Time spent" : "Temps passé"}</th>
              <th className="px-2 py-2.5 text-center">{locale === "ar" ? "دخول 30ي" : locale === "es" ? "Accesos 30d" : locale === "en" ? "Logins (30d)" : "Connex. (30j)"}</th>
              {onViewClientRations && (
                <th className="px-2 py-2.5 text-center">{locale === "ar" ? "الصيغ" : locale === "es" ? "Fórmulas" : locale === "en" ? "Formulas" : "Formules"}</th>
              )}
              <th className="px-3 py-2.5 text-right">{locale === "ar" ? "تفعيل" : "Actions 1 clic"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-2.5">
                  <div className="font-bold text-white">{c.companyName}</div>
                  <div className="text-[10px] text-slate-400">{c.contactName}</div>
                </td>
                <td className="px-2 py-2.5 font-mono text-[11px] text-slate-300">{c.email}</td>
                <td className="px-2 py-2.5 text-center">
                  {c.plan === "free" ? (
                    c.activationRequested ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        <Clock className="h-3 w-3" /> Demande PRO
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                        Gratuit
                      </span>
                    )
                  ) : c.isTrial ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                      <Sparkles className="h-3 w-3" /> ESSAI 7J
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {c.plan.toUpperCase()}
                    </span>
                  )}
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums text-[11px] text-slate-300">
                  <div>{c.startedAt ? `${locale === "ar" ? "من" : "Déb:"} ${c.startedAt}` : "—"}</div>
                  <div className="font-semibold text-white">
                    {c.expiresAt ? `${locale === "ar" ? "إلى" : "Fin:"} ${c.expiresAt}` : "—"}
                  </div>
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums text-[11px] text-slate-300">
                  {c.lastLoginAt || "—"}
                </td>
                <td className="px-2 py-2.5 text-center font-mono text-[10px] text-slate-300">
                  {c.lastLoginIp || "—"}
                </td>
                <td className="px-2 py-2.5 text-center text-[10px]">
                  {c.lastLatitude !== undefined && c.lastLongitude !== undefined ? (
                    <a
                      href={`https://www.google.com/maps?q=${c.lastLatitude},${c.lastLongitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono font-bold text-[#9ee146] hover:bg-emerald-500/25"
                      title="Ouvrir dans Google Maps"
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      {c.lastLatitude.toFixed(4)}, {c.lastLongitude.toFixed(4)}
                    </a>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums text-[11px] font-semibold text-sky-300">
                  {formatDuration(c.totalActiveSeconds, locale)}
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums text-[11px] font-bold text-[#9ee146]">
                  {c.loginsLast30d ?? 0}
                </td>
                {onViewClientRations && (
                  <td className="px-2 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => onViewClientRations(c)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-bold text-white hover:border-[#77bc1f] hover:text-[#9ee146]"
                    >
                      <ClipboardList className="h-3 w-3" />
                      {c.savedRationsCount ?? 0}
                    </button>
                  </td>
                )}
                <td className="px-3 py-2.5 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    <button
                      onClick={() => handleActivateWithEmail(c, 7, true)}
                      className="rounded-md bg-sky-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-sky-500"
                    >
                      {t.btnTrial7d}
                    </button>
                    <button
                      onClick={() => handleActivateWithEmail(c, 90, false)}
                      className="rounded-md bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-[#77bc1f] hover:text-slate-950"
                    >
                      {locale === "ar" ? "+3 أشهر" : locale === "es" ? "+3 meses" : locale === "en" ? "+3 mo" : "+3 mois"}
                    </button>
                    <button
                      onClick={() => handleActivateWithEmail(c, 180, false)}
                      className="rounded-md bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-[#77bc1f] hover:text-slate-950"
                    >
                      {t.btnMonth6}
                    </button>
                    <button
                      onClick={() => handleActivateWithEmail(c, 365, false)}
                      className="rounded-md bg-[#77bc1f] px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:opacity-90"
                    >
                      {t.btnYear1}
                    </button>
                    {c.plan !== "free" && (
                      <button
                        onClick={() => onActivateClient(c.id, "free")}
                        className="rounded-md border border-slate-700 p-1 text-slate-400 hover:border-red-500 hover:text-red-300"
                        title="Repasser en Gratuit"
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ajout rapide client (démo) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newEmail.trim() || !newCompany.trim()) return;
          onAddDemoClient(newCompany.trim(), newContact.trim() || "Client", newEmail.trim().toLowerCase());
          setNewCompany("");
          setNewContact("");
          setNewEmail("");
        }}
        className="mt-4 grid gap-2 sm:grid-cols-4"
      >
        <input
          required placeholder="Société / Ferme" value={newCompany}
          onChange={(e) => setNewCompany(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-white placeholder:text-slate-400"
        />
        <input
          placeholder="Nom contact" value={newContact}
          onChange={(e) => setNewContact(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-white placeholder:text-slate-400"
        />
        <input
          required type="email" placeholder="email@client.dz" value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-white placeholder:text-slate-400"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Ajouter un compte
        </button>
      </form>

      {/* Aperçu de l'email de confirmation généré */}
      {emailPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">{t.emailModalTitle}</h3>
                  <p className="text-[11px] text-slate-500">
                    {emailPreview.periodLabel} · valable jusqu&apos;au {emailPreview.expiresAt}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEmailPreview(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <div>
                <span className="font-semibold text-slate-500">À : </span>
                <span className="font-mono font-bold text-slate-800">{emailPreview.to}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Objet : </span>
                <span className="font-semibold text-slate-900">{emailPreview.subject}</span>
              </div>
              <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700">
                {emailPreview.body}
              </pre>
              <p className="text-[10px] text-slate-500">
                En production (backend FastAPI + SMTP dans <code>.env</code>), cet email est envoyé <strong>automatiquement</strong> en arrière-plan dès le clic.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(`Objet: ${emailPreview.subject}\n\n${emailPreview.body}`).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-brand-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t.btnCopied : t.btnCopyText}
              </button>
              <a
                href={`mailto:${encodeURIComponent(emailPreview.to)}?subject=${encodeURIComponent(
                  emailPreview.subject
                )}&body=${encodeURIComponent(emailPreview.body)}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-800"
              >
                <Mail className="h-3.5 w-3.5" />
                {t.btnOpenMail}
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
