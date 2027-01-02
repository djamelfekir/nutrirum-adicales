"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  BookmarkPlus,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Edit3,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Milk,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Truck,
  Users,
  Wheat,
  X,
} from "lucide-react";
import {
  AccessTier,
  AnimalCategory,
  AnimalProfile,
  ClientAccountRecord,
  ClimateMode,
  ConstraintSetting,
  DairyBreed,
  IngredientCategory,
  IngredientItem,
  LactationStage,
  NutritionStandard,
  PriceUnit,
  SavedRationSnapshot,
  Species,
  YoungBullType,
} from "@/lib/types";
import {
  ANIMAL_CATEGORY_DEFAULTS,
  DAIRY_BREED_PRESETS,
  DEFAULT_ANIMAL_PROFILE,
  DEFAULT_VISIBLE_CODES,
  INITIAL_INGREDIENTS,
  INITIAL_QUANTITIES_AS_FED,
  SPECIES_PRESET_VISIBLE_CODES,
  YOUNG_BULL_INRA_2018,
  calculateRequirementsLocal,
  computeBacaMeq,
  evaluateBacaCoverage,
  evaluateRationLocal,
  getBacaNorm,
  optimizeRationHeuristicLocal,
} from "@/lib/inra-local";
import {
  buildConstraintsForStandard,
  getIncorporationBound,
  sortByPriorityIngredients,
} from "@/lib/incorporation-limits";
import {
  CURRENCY_OPTIONS,
  DisplayCurrency,
  asFedToDm,
  formatDA,
  formatNum,
  setDisplayCurrency,
  unitDA,
  unitDay,
  unitKg,
  unitL,
} from "@/lib/format";
import {
  LOCALE_META,
  Locale,
  TRANSLATIONS,
  translateCategory,
  translateIngredientName,
} from "@/lib/i18n";
import { CoverageGauge } from "./CoverageGauge";
import { AlertBanner } from "./AlertBanner";
import { RationReportView } from "./RationReportView";
import { AdminNutrientsPanel } from "./AdminNutrientsPanel";
import { DevClientsPanel } from "./DevClientsPanel";
import { AuthScreen } from "./AuthScreen";
import { RationCharts } from "./RationCharts";
import { AdicalesAdvisor } from "./AdicalesAdvisor";
import { FieldToolsPanel } from "./FieldToolsPanel";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ActivationModal } from "./ActivationModal";
import { IngredientPickerModal } from "./IngredientPickerModal";
import { AdminClientRationsModal } from "./AdminClientRationsModal";
import {
  ApiRationSnapshot,
  AuthMeResponse,
  IS_PROD_MODE,
  adminActivateTenantApi,
  adminListAllRationSnapshotsApi,
  adminListTenantRationSnapshotsApi,
  adminListTenantsApi,
  bulkUpsertGlobalCustomIngredientsApi,
  computeOptimizeApi,
  createGlobalCustomIngredientApi,
  createRationSnapshotApi,
  deleteGlobalCustomIngredientApi,
  deleteRationSnapshotApi,
  fetchMeApi,
  fetchPaymentContextApi,
  heartbeatApi,
  listGlobalCustomIngredientsApi,
  listMyRationSnapshotsApi,
  updateGlobalCustomIngredientApi,
  updateLocationApi,
} from "@/lib/api-client";

const TOKEN_STORAGE_KEY = "nutrirum_auth_token";

type TabId = "ration" | "animal" | "ingredients" | "field" | "admin" | "report";
type CalcMode = "manual" | "optimize";

const STORAGE_KEY = "nutrirum_adicales_state_v7";

// Ingrédients essentiels accessibles en version GRATUITE (les autres sont réservés PRO)
const FREE_INGREDIENT_CODES = new Set([
  "ENS_MAIS",
  "FH3010",
  "PAILLE",
  "DZ_FOIN_AVOINE",
  "SON_BLE",
  "CARB_CA",
  "CR7010",
  "MN4010",
]);
const FREE_MAX_HEAD_COUNT = 10;

const INITIAL_CLIENTS: ClientAccountRecord[] = [
  {
    id: "client-current",
    companyName: "Mon compte (Session actuelle)",
    contactName: "Utilisateur connecté",
    email: "client@ferme-dz.com",
    plan: "free",
    startedAt: "25/12/2026",
    lastLoginAt: "25/12/2026 22:00",
    lastLoginIp: "105.102.44.18",
    lastLatitude: 36.7525,
    lastLongitude: 3.042,
    totalActiveSeconds: 2520,
    loginsLast30d: 4,
    createdAt: "25/12/2026",
  },
  {
    id: "client-2",
    companyName: "Usine Aliment El Baraka",
    contactName: "Karim B.",
    email: "karim@elbaraka-dz.com",
    plan: "pro",
    startedAt: "10/12/2026",
    expiresAt: "10/12/2027",
    lastLoginAt: "25/12/2026 16:42",
    lastLoginIp: "41.107.18.92",
    lastLatitude: 36.1911,
    lastLongitude: 5.4137,
    totalActiveSeconds: 19440,
    loginsLast30d: 28,
    createdAt: "10/12/2026",
  },
  {
    id: "client-3",
    companyName: "Élevage Laitier des Hauts Plateaux",
    contactName: "Amine M.",
    email: "amine@elevage-setif.dz",
    plan: "free",
    startedAt: "24/12/2026",
    lastLoginAt: "24/12/2026 09:15",
    lastLoginIp: "154.121.63.7",
    totalActiveSeconds: 5100,
    loginsLast30d: 7,
    activationRequested: true,
    createdAt: "24/12/2026",
  },
];

function addDaysFormatted(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("fr-DZ");
}

export function RationWorkspace() {
  const [tier, setTier] = useState<AccessTier>("free");
  const [locale, setLocale] = useState<Locale>("fr");
  const [currency, setCurrency] = useState<DisplayCurrency>("DZD");
  setDisplayCurrency(currency);
  const [tab, setTab] = useState<TabId>("ration");
  const [mode, setMode] = useState<CalcMode>("optimize");
  const [standard, setStandard] = useState<NutritionStandard>("INRA");
  const [companyName, setCompanyName] = useState("");
  const [rationName, setRationName] = useState("Ration Laitière Standard 28L");
  const [profile, setProfile] = useState<AnimalProfile>(DEFAULT_ANIMAL_PROFILE);
  const [ingredients, setIngredients] = useState<IngredientItem[]>(INITIAL_INGREDIENTS);
  const [visibleCodes, setVisibleCodes] = useState<string[]>(DEFAULT_VISIBLE_CODES);
  const [defaultVisibleCodes, setDefaultVisibleCodes] = useState<string[]>(DEFAULT_VISIBLE_CODES);
  const [activeListPreset, setActiveListPreset] = useState<Species | "default" | null>("default");
  const [showIngredientPicker, setShowIngredientPicker] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>(INITIAL_QUANTITIES_AS_FED);
  const [constraints, setConstraints] = useState<Record<string, ConstraintSetting>>(() =>
    buildConstraintsForStandard("INRA", INITIAL_INGREDIENTS)
  );
  const [clients, setClients] = useState<ClientAccountRecord[]>(INITIAL_CLIENTS);
  const [bulkPriceUnit, setBulkPriceUnit] = useState<PriceUnit>("kg");
  const [darkMode, setDarkMode] = useState(false);
  const [baseline, setBaseline] = useState<SavedRationSnapshot | null>(null);
  const [history, setHistory] = useState<SavedRationSnapshot[]>([]);
  const [quickSaveName, setQuickSaveName] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [requestEmail, setRequestEmail] = useState("client@ferme-dz.com");
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthMeResponse | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(IS_PROD_MODE);
  const [hydrated, setHydrated] = useState(false);
  const [showDevClientsPanel, setShowDevClientsPanel] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSolverSource, setLastSolverSource] = useState<"server_simplex" | "local_offline" | "server_error" | null>(null);
  const [lastSolverError, setLastSolverError] = useState<string | null>(null);
  const lastCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  // Modale Super Admin : consultation des formules et optimisations des abonnés
  const [rationsModalOpen, setRationsModalOpen] = useState(false);
  const [rationsModalTitle, setRationsModalTitle] = useState("");
  const [rationsModalSubtitle, setRationsModalSubtitle] = useState<string | undefined>(undefined);
  const [rationsModalLoading, setRationsModalLoading] = useState(false);
  const [rationsModalError, setRationsModalError] = useState<string | null>(null);
  const [rationsModalItems, setRationsModalItems] = useState<ApiRationSnapshot[]>([]);

  // Formulaire nouvel ingrédient personnalisé (PRO / DEV)
  const [newIngName, setNewIngName] = useState("");
  const [newIngCat, setNewIngCat] = useState<IngredientCategory>("concentrate");
  const [newIngDm, setNewIngDm] = useState("88");
  const [newIngUfl, setNewIngUfl] = useState("1.00");
  const [newIngPrice, setNewIngPrice] = useState("65");

  // Restauration de session réelle (en mode production)
  const loadAuthSession = async (token: string) => {
    const me = await fetchMeApi(token);
    setAuthToken(token);
    setAuthUser(me);
    setRequestEmail(me.email);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    if (me.last_latitude !== null && me.last_longitude !== null) {
      lastCoordsRef.current = { lat: me.last_latitude, lng: me.last_longitude };
    }

    if (me.role === "super_admin") {
      setTier("dev");
      const rows = await adminListTenantsApi(token).catch(() => []);
      setClients(
        rows.map((r) => ({
          id: r.tenant_id,
          companyName: r.company_name,
          contactName: r.contact_name,
          email: r.email,
          plan: r.effective_plan,
          startedAt: r.started_at ? new Date(r.started_at).toLocaleDateString("fr-DZ") : undefined,
          expiresAt: r.expires_at ? new Date(r.expires_at).toLocaleDateString("fr-DZ") : undefined,
          lastLoginAt: r.last_login_at
            ? new Date(r.last_login_at).toLocaleString("fr-DZ", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit",
              })
            : undefined,
          lastLoginIp: r.last_login_ip || undefined,
          lastLatitude: r.last_latitude ?? undefined,
          lastLongitude: r.last_longitude ?? undefined,
          totalActiveSeconds: r.total_active_seconds ?? 0,
          loginsLast30d: r.logins_last_30d ?? 0,
          savedRationsCount: r.saved_rations_count ?? 0,
          createdAt: new Date(r.created_at).toLocaleDateString("fr-DZ"),
        }))
      );
    } else if (me.effective_plan === "pro" || me.effective_plan === "enterprise") {
      setTier("pro");
    } else {
      setTier("free");
    }

    // Synchro cloud des rations sauvegardées du client connecté
    try {
      const serverSnaps = await listMyRationSnapshotsApi(token);
      if (Array.isArray(serverSnaps) && serverSnaps.length > 0) {
        const mapped: SavedRationSnapshot[] = serverSnaps.map((s) => ({
          id: s.id,
          name: s.name,
          farmName: s.farm_name || "",
          standard: s.standard,
          mode: s.mode,
          savedAt: s.created_at ? new Date(s.created_at).toLocaleDateString("fr-DZ") : "",
          headCount: s.head_count,
          costPerHeadDay: s.cost_per_head_day,
          costPerLiterMilk: s.cost_per_liter_milk,
          iofcPerHeadDay: s.iofc_per_head_day,
          totalDmKg: s.total_dm_kg,
          totalAsFedKg: s.total_as_fed_kg,
          quantities: s.quantities_json || {},
          profile: (s.profile_json && Object.keys(s.profile_json).length > 0
            ? (s.profile_json as unknown as AnimalProfile)
            : undefined),
          syncedToServer: true,
          latitude: s.latitude ?? null,
          longitude: s.longitude ?? null,
          locationAt: s.location_at ?? null,
        }));
        setHistory((prev) => {
          const ids = new Set(mapped.map((m) => m.id));
          const locals = prev.filter((p) => !ids.has(p.id) && !p.syncedToServer);
          return [...mapped, ...locals].slice(0, 50);
        });
      }
    } catch {
      // ignore if offline
    }
  };

  useEffect(() => {
    if (!IS_PROD_MODE) return;
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) {
      setAuthLoading(false);
      return;
    }
    loadAuthSession(savedToken)
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setAuthToken(null);
        setAuthUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  // Chargement des matières premières globales ajoutées par le Super Admin (visibles par tous)
  useEffect(() => {
    if (!IS_PROD_MODE || !hydrated) return;
    let cancelled = false;
    listGlobalCustomIngredientsApi()
      .then((rows) => {
        if (cancelled || !Array.isArray(rows) || rows.length === 0) return;
        const mapped: IngredientItem[] = rows.map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          category: r.category,
          isGlobal: false,
          dmPct: r.dm_pct,
          ufl: r.ufl,
          ufv: r.ufv,
          pdinG: r.pdin_g,
          pdieG: r.pdie_g,
          uel: r.uel,
          ueb: r.ueb,
          uem: r.uem,
          crudeFiberPct: r.crude_fiber_pct,
          ndfPct: r.ndf_pct,
          adfPct: r.adf_pct,
          starchPct: r.starch_pct,
          fednaEnlMcal: r.fedna_enl_mcal,
          fednaEmMcal: r.fedna_em_mcal,
          fednaPbG: r.fedna_pb_g,
          fednaPdiaG: r.fedna_pdia_g,
          caG: r.ca_g,
          pG: r.p_g,
          eePct: r.ee_pct,
          sugarsPct: r.sugars_pct,
          naG: r.na_g,
          kG: r.k_g,
          clG: r.cl_g,
          sG: r.s_g,
          priceDzdKg: r.price_dzd_kg,
          verificationStatus: r.verification_status,
          verifiedAt: r.verified_at ?? undefined,
          sourceNote: r.source_note ?? undefined,
        }));
        setIngredients((prev) => {
          const prevByCode = new Map(prev.map((i) => [i.code, i]));
          const additions: IngredientItem[] = [];
          for (const item of mapped) {
            const existing = prevByCode.get(item.code);
            if (!existing) {
              additions.push(item);
            } else {
              prevByCode.set(item.code, {
                ...item,
                id: existing.isGlobal ? existing.id : item.id,
                isGlobal: existing.isGlobal,
                priceDzdKg:
                  existing.priceDzdKg > 0 && item.priceDzdKg === 0
                    ? existing.priceDzdKg
                    : item.priceDzdKg,
                adminEdited: true,
              });
            }
          }
          const updated = prev.map((i) => prevByCode.get(i.code) ?? i);
          return additions.length > 0 ? [...additions, ...updated] : updated;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  // Envoi d'un heartbeat toutes les 60 s tant que l'onglet est visible (suivi temps passé + IP)
  useEffect(() => {
    if (!IS_PROD_MODE || !authToken) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        heartbeatApi(authToken, 60).catch(() => {});
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, [authToken]);

  // Demande discrète de position GPS (mobile/PC) — ne bloque jamais si refusée
  useEffect(() => {
    if (!IS_PROD_MODE || !authToken || typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        lastCoordsRef.current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        updateLocationApi(authToken, pos.coords.latitude, pos.coords.longitude).catch(() => {});
      },
      () => {
        // Refus ou GPS indisponible : ignoré silencieusement
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 5 * 60 * 1000 }
    );
  }, [authToken]);

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthToken(null);
    setAuthUser(null);
    setTier("free");
    setTab("ration");
  };

  useEffect(() => {
    let cancelled = false;
    try {
      const isManual = localStorage.getItem("nutrirum_locale_manual") === "1";
      const isCurrencyManual = localStorage.getItem("nutrirum_currency_manual") === "1";
      const sharedLocale = localStorage.getItem("nutrirum_locale");
      const savedCurrency = localStorage.getItem("nutrirum_currency") as DisplayCurrency | null;
      if (
        savedCurrency &&
        CURRENCY_OPTIONS.some((c) => c.code === savedCurrency)
      ) {
        setCurrency(savedCurrency);
        setDisplayCurrency(savedCurrency);
      }
      if (
        sharedLocale === "fr" ||
        sharedLocale === "ar" ||
        sharedLocale === "es" ||
        sharedLocale === "en"
      ) {
        setLocale(sharedLocale);
      }
      if (!isManual || !isCurrencyManual) {
        fetchPaymentContextApi()
          .then((ctx) => {
            if (cancelled) return;
            if (ctx.suggested_locale && localStorage.getItem("nutrirum_locale_manual") !== "1") {
              setLocale(ctx.suggested_locale);
            }
            if (localStorage.getItem("nutrirum_currency_manual") !== "1") {
              const autoCur: DisplayCurrency = ctx.country_code === "DZ" ? "DZD" : "EUR";
              setCurrency(autoCur);
              setDisplayCurrency(autoCur);
              try {
                localStorage.setItem("nutrirum_currency", autoCur);
              } catch {
                // ignore
              }
            }
          })
          .catch(() => {});
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!IS_PROD_MODE && (parsed.tier === "free" || parsed.tier === "pro" || parsed.tier === "dev")) {
          setTier(parsed.tier);
        }
        if (parsed.profile) setProfile(parsed.profile);
        if (
          !sharedLocale &&
          (parsed.locale === "fr" ||
            parsed.locale === "ar" ||
            parsed.locale === "es" ||
            parsed.locale === "en")
        ) {
          setLocale(parsed.locale);
        }
        if (parsed.standard === "INRA" || parsed.standard === "FEDNA") setStandard(parsed.standard);
        if (Array.isArray(parsed.ingredients) && parsed.ingredients.length > 0) {
          // Fusion douce : conserve les prix/modifs/aliments perso et ajoute les nouveaux aliments INRA 2018 / FEDNA 2019
          const savedByCode = new Map<string, IngredientItem>(
            parsed.ingredients.map((item: IngredientItem) => [item.code, item])
          );
          const merged: IngredientItem[] = INITIAL_INGREDIENTS.map((catItem) => {
            const saved = savedByCode.get(catItem.code);
            if (!saved) return catItem;
            if (saved.adminEdited) {
              return {
                ...catItem,
                ...saved,
                isGlobal: catItem.isGlobal,
                id: catItem.id,
              };
            }
            return {
              ...catItem,
              priceDzdKg: saved.priceDzdKg ?? catItem.priceDzdKg,
              verificationStatus: saved.verificationStatus ?? catItem.verificationStatus,
              verifiedAt: saved.verifiedAt,
            };
          });
          const catCodes = new Set(INITIAL_INGREDIENTS.map((i) => i.code));
          for (const saved of parsed.ingredients as IngredientItem[]) {
            if (!catCodes.has(saved.code)) merged.push(saved);
          }
          setIngredients(merged);
        }
        if (Array.isArray(parsed.visibleCodes) && parsed.visibleCodes.length > 0) {
          setVisibleCodes(parsed.visibleCodes);
        }
        if (Array.isArray(parsed.defaultVisibleCodes) && parsed.defaultVisibleCodes.length > 0) {
          setDefaultVisibleCodes(parsed.defaultVisibleCodes);
        }
        if (
          parsed.activeListPreset === "dairy_cattle" ||
          parsed.activeListPreset === "beef_cattle" ||
          parsed.activeListPreset === "sheep" ||
          parsed.activeListPreset === "goat" ||
          parsed.activeListPreset === "default" ||
          parsed.activeListPreset === null
        ) {
          setActiveListPreset(parsed.activeListPreset);
        }
        if (parsed.quantities) setQuantities(parsed.quantities);
        if (parsed.constraints) {
          const loadedStd: NutritionStandard = parsed.standard === "FEDNA" ? "FEDNA" : "INRA";
          const defaults = buildConstraintsForStandard(loadedStd, INITIAL_INGREDIENTS);
          setConstraints({ ...defaults, ...parsed.constraints });
        }
        if (Array.isArray(parsed.clients) && parsed.clients.length > 0) setClients(parsed.clients);
        if (Array.isArray(parsed.history)) setHistory(parsed.history);
        if (parsed.baseline) setBaseline(parsed.baseline);
        if (typeof parsed.darkMode === "boolean") setDarkMode(parsed.darkMode);
        if (typeof parsed.companyName === "string") setCompanyName(parsed.companyName);
        if (parsed.rationName) setRationName(parsed.rationName);
      }
    } catch {
      // ignore
    }
    setHydrated(true);
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectLocale = (next: Locale) => {
    setLocale(next);
    try {
      localStorage.setItem("nutrirum_locale_manual", "1");
      localStorage.setItem("nutrirum_locale", next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tier, locale, darkMode, profile, standard, ingredients, visibleCodes, defaultVisibleCodes, activeListPreset, quantities,
          constraints, clients, history, baseline, companyName, rationName,
        })
      );
    } catch {
      // ignore
    }
  }, [hydrated, tier, locale, darkMode, profile, standard, ingredients, visibleCodes, defaultVisibleCodes, activeListPreset, quantities, constraints, clients, history, baseline, companyName, rationName]);

  // Synchronise direction RTL (Arabe) / LTR (Français, Anglais)
  useEffect(() => {
    document.documentElement.dir = LOCALE_META[locale].dir;
    document.documentElement.lang = locale;
    try {
      localStorage.setItem("nutrirum_locale", locale);
    } catch {
      // ignore
    }
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const t = TRANSLATIONS[locale];

  const isFree = tier === "free";
  const isDev = tier === "dev";
  // Si on repasse en Gratuit alors qu'on était sur FEDNA, on sécurise l'état
  useEffect(() => {
    if (isFree && standard === "FEDNA") setStandard("INRA");
  }, [isFree, standard]);

  const handleSwitchStandard = (next: NutritionStandard) => {
    setStandard(next);
    setConstraints((prev) => buildConstraintsForStandard(next, ingredients, prev));
    flash(
      next === "FEDNA"
        ? "Norme FEDNA activée — limites min/max d'incorporation mises à jour."
        : "Norme INRA 2018 activée — limites min/max d'incorporation mises à jour."
    );
  };

  // Filtrage strict selon abonnement ET sélection personnalisée des matières premières affichées dans Ration
  // Tri prioritaire : Ensilage de maïs, Foin de luzerne (bouton floral), Paille de blé, Foin d'avoine, Son de blé, puis le reste
  const visibleIngredients = useMemo(() => {
    if (isFree) {
      return sortByPriorityIngredients(ingredients.filter((i) => FREE_INGREDIENT_CODES.has(i.code)));
    }
    const allowed = new Set(visibleCodes);
    return sortByPriorityIngredients(
      ingredients.filter((i) => allowed.has(i.code) || (quantities[i.code] ?? 0) > 0)
    );
  }, [isFree, ingredients, visibleCodes, quantities]);
  const lockedIngredientsCount = ingredients.length - visibleIngredients.length;

  const handleToggleVisibleCode = (code: string) => {
    setVisibleCodes((prev) => {
      const exists = prev.includes(code);
      if (exists) {
        setQuantities((qPrev) => ({ ...qPrev, [code]: 0 }));
        return prev.filter((c) => c !== code);
      }
      return [...prev, code];
    });
  };

  const handleSaveDefaultVisibleCodes = (codes: string[]) => {
    const clean = codes.length > 0 ? Array.from(new Set(codes)) : DEFAULT_VISIBLE_CODES;
    setDefaultVisibleCodes(clean);
    setActiveListPreset("default");
    flash(`Liste par défaut enregistrée (${clean.length} matières premières).`);
  };

  const handleApplyPresetCodes = (codes: string[], label: string, presetKey: Species | "default") => {
    setVisibleCodes(codes);
    setActiveListPreset(presetKey);
    flash(`Sélection Ration : ${label} (${codes.length} aliments).`);
  };

  // Profil effectif (plafond 10 têtes et bovin laitier en mode Gratuit)
  const effectiveProfile = useMemo<AnimalProfile>(
    () =>
      isFree
        ? {
            ...profile,
            species: "dairy_cattle",
            headCount: Math.min(FREE_MAX_HEAD_COUNT, Math.max(1, profile.headCount)),
            companyName: undefined,
          } as AnimalProfile
        : profile,
    [isFree, profile]
  );

  // Quantités effectives (ingrédients verrouillés exclus en Gratuit)
  const effectiveQuantities = useMemo<Record<string, number>>(() => {
    if (!isFree) return quantities;
    const map: Record<string, number> = {};
    for (const ing of visibleIngredients) {
      map[ing.code] = quantities[ing.code] ?? 0;
    }
    return map;
  }, [isFree, visibleIngredients, quantities]);

  const effectiveStandard: NutritionStandard = isFree ? "INRA" : standard;

  const requirements = useMemo(
    () => calculateRequirementsLocal(effectiveProfile, effectiveStandard),
    [effectiveProfile, effectiveStandard]
  );
  const evaluation = useMemo(
    () => evaluateRationLocal(effectiveProfile, requirements, visibleIngredients, effectiveQuantities),
    [effectiveProfile, requirements, visibleIngredients, effectiveQuantities]
  );

  const rationEnergyTotals = useMemo(() => {
    let ufl = 0;
    let ufv = 0;
    let enl = 0;
    let em = 0;
    for (const ing of visibleIngredients) {
      const qty = Math.max(0, effectiveQuantities[ing.code] ?? 0);
      if (qty <= 0) continue;
      const dm = asFedToDm(qty, ing.dmPct);
      ufl += dm * ing.ufl;
      ufv += dm * ing.ufv;
      enl += dm * ing.fednaEnlMcal;
      em += dm * ing.fednaEmMcal;
    }
    return { ufl, ufv, enl, em };
  }, [visibleIngredients, effectiveQuantities]);

  const pendingCount = useMemo(
    () => ingredients.filter((i) => i.verificationStatus === "pending").length,
    [ingredients]
  );

  const flash = (msg: string, ms = 4500) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), ms);
  };

  const handleQtyChange = (code: string, value: string) => {
    const num = parseFloat(value);
    setQuantities((prev) => ({ ...prev, [code]: Number.isFinite(num) && num >= 0 ? num : 0 }));
  };

  const getCurrentCoordsFast = (): Promise<{ lat: number; lng: number } | null> => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return Promise.resolve(lastCoordsRef.current);
    }
    return new Promise((resolve) => {
      let done = false;
      const finish = (coords: { lat: number; lng: number } | null) => {
        if (done) return;
        done = true;
        resolve(coords ?? lastCoordsRef.current);
      };
      const timer = window.setTimeout(() => finish(lastCoordsRef.current), 3500);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          window.clearTimeout(timer);
          const fresh = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          lastCoordsRef.current = fresh;
          finish(fresh);
        },
        () => {
          window.clearTimeout(timer);
          finish(lastCoordsRef.current);
        },
        { enableHighAccuracy: false, timeout: 3500, maximumAge: 2 * 60 * 1000 }
      );
    });
  };

  const persistSnapshotToCloud = async (
    name: string,
    modeTag: "manual" | "optimize",
    qtyMap: Record<string, number>,
    ev: ReturnType<typeof evaluateRationLocal>
  ): Promise<ApiRationSnapshot | null> => {
    if (!IS_PROD_MODE || !authToken) return null;
    try {
      const coords = await getCurrentCoordsFast();
      const pricesSnapshot: Record<string, number> = {};
      for (const ing of visibleIngredients) {
        if ((qtyMap[ing.code] ?? 0) > 0) pricesSnapshot[ing.code] = ing.priceDzdKg;
      }
      return await createRationSnapshotApi(authToken, {
        name,
        farm_name: profile.farmName || undefined,
        standard: effectiveStandard,
        mode: modeTag,
        head_count: effectiveProfile.headCount,
        cost_per_head_day: ev.costPerHeadDay,
        cost_per_liter_milk: ev.costPerLiterMilk,
        iofc_per_head_day: ev.iofcPerHeadDay,
        total_dm_kg: ev.totalDmKg,
        total_as_fed_kg: ev.totalAsFedKg,
        profile_json: effectiveProfile as unknown as Record<string, unknown>,
        quantities_json: { ...qtyMap },
        prices_json: pricesSnapshot,
        requirements_json: requirements as unknown as Record<string, unknown>,
        evaluation_json: {
          coveragePct: ev.coveragePct,
          alerts: ev.alerts,
          lines: ev.lines,
        },
        latitude: coords?.lat,
        longitude: coords?.lng,
      });
    } catch {
      return null;
    }
  };

  const getTabHref = (id: TabId): string => (id === "ration" ? "/ration" : `/ration?tab=${id}`);

  const navigateTab = (id: TabId) => {
    setTab(id);
    if (typeof window !== "undefined") {
      const nextUrl = getTabHref(id);
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = new URLSearchParams(window.location.search).get("tab");
    const valid: TabId[] = ["ration", "animal", "ingredients", "field", "admin", "report"];
    if (raw && valid.includes(raw as TabId)) {
      setTab(raw as TabId);
    }
  }, []);

  const handleRunOptimize = async () => {
    let fallbackReason: string | null = null;
    if (IS_PROD_MODE && authToken) {
      try {
        const res = await computeOptimizeApi(authToken, {
          profile: effectiveProfile as unknown as Record<string, unknown>,
          standard: effectiveStandard,
          ingredients: visibleIngredients as unknown as Array<Record<string, unknown>>,
          quantities: effectiveQuantities,
          constraints,
        });
        setQuantities((prev) => ({ ...prev, ...res.quantities }));
        const ciPct =
          requirements.maxIntake > 0
            ? (res.evaluation.intakeEffective / requirements.maxIntake) * 100
            : 0;
        const solverTag =
          res.evaluation.solverMethod === "simplex_cbc"
            ? "Simplexe CBC — Serveur"
            : "Serveur (Heuristique)";
        const diagNote = res.evaluation.solverDiagnostic ? ` — ⚠ ${res.evaluation.solverDiagnostic}` : "";
        setLastSolverSource("server_simplex");
        setLastSolverError(null);
        flash(
          `Ration optimisée [${solverTag}] (${effectiveStandard} / ${currency}) — CI : ${res.evaluation.intakeEffective} / ${requirements.maxIntake} ${requirements.intakeUnit} (${ciPct.toFixed(1)}%)${diagNote}`
        );
        return;
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 401) {
          handleLogout();
          flash(
            err instanceof Error
              ? err.message
              : "Votre session a été remplacée par une connexion sur un autre navigateur."
          );
          return;
        }
        if (status === 429) {
          flash(err instanceof Error ? err.message : "Trop de requêtes, patientez quelques secondes.");
          return;
        }
        fallbackReason = err instanceof Error ? err.message : "Serveur injoignable";
      }
    } else if (IS_PROD_MODE && !authToken) {
      fallbackReason = "Session non connectée au serveur";
    }
    const optimized = optimizeRationHeuristicLocal(
      effectiveProfile,
      requirements,
      visibleIngredients,
      effectiveQuantities,
      constraints
    );
    setQuantities((prev) => ({ ...prev, ...optimized }));
    const optEval = evaluateRationLocal(effectiveProfile, requirements, visibleIngredients, optimized);
    const ciPct = requirements.maxIntake > 0 ? (optEval.intakeEffective / requirements.maxIntake) * 100 : 0;
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    setLastSolverSource(offline ? "local_offline" : "server_error");
    setLastSolverError(offline ? "Pas de connexion Internet" : fallbackReason);
    flash(
      offline
        ? `⚠ MODE HORS-LIGNE (Pas d'Internet) — Optimisation calculée localement sur l'appareil (${effectiveStandard} / ${currency}) — CI : ${optEval.intakeEffective} / ${requirements.maxIntake} ${requirements.intakeUnit} (${ciPct.toFixed(1)}%).`
        : `⚠ MODE LOCAL (${fallbackReason || "Serveur indisponible"}) — Repli sur l'algorithme local (${effectiveStandard} / ${currency}) — CI : ${optEval.intakeEffective} / ${requirements.maxIntake} ${requirements.intakeUnit} (${ciPct.toFixed(1)}%).`
    );
  };

  const handleBulkPriceChange = (id: string, inputVal: string) => {
    const num = parseFloat(inputVal);
    if (!Number.isFinite(num) || num < 0) return;
    const divisor = bulkPriceUnit === "ton" ? 1000 : bulkPriceUnit === "quintal" ? 100 : 1;
    setIngredients((prev) => prev.map((ing) => (ing.id === id ? { ...ing, priceDzdKg: num / divisor } : ing)));
  };

  const displayBulkPrice = (priceKg: number): string => {
    const mult = bulkPriceUnit === "ton" ? 1000 : bulkPriceUnit === "quintal" ? 100 : 1;
    return String(Math.round(priceKg * mult * 100) / 100);
  };

  const handleDuplicateIngredient = (src: IngredientItem) => {
    if (isFree) {
      setShowUpgradeModal(true);
      return;
    }
    const suffix = Math.floor(Math.random() * 900 + 100);
    const clone: IngredientItem = {
      ...src,
      id: `custom-${Date.now()}`,
      code: `${src.code}_${suffix}`,
      name: `${src.name} (Perso)`,
      isGlobal: false,
      verificationStatus: "pending",
    };
    setIngredients((prev) => [clone, ...prev]);
    flash(`Ingrédient « ${clone.name} » dupliqué.`);
  };

  const handleCreateIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFree) {
      setShowUpgradeModal(true);
      return;
    }
    if (!newIngName.trim()) return;
    const uflVal = Math.max(0, parseFloat(newIngUfl) || 0);
    const item: IngredientItem = {
      id: `custom-${Date.now()}`,
      code: `PERSO_${Date.now().toString().slice(-4)}`,
      name: newIngName.trim(),
      category: newIngCat,
      isGlobal: false,
      dmPct: Math.min(100, Math.max(1, parseFloat(newIngDm) || 88)),
      ufl: uflVal,
      ufv: uflVal,
      pdinG: 120,
      pdieG: 110,
      uel: newIngCat === "forage" ? 1.05 : 0,
      ueb: newIngCat === "forage" ? 1.1 : 0,
      uem: newIngCat === "forage" ? 1.15 : 0,
      crudeFiberPct: newIngCat === "forage" ? 28 : 8,
      ndfPct: newIngCat === "forage" ? 52 : 22,
      adfPct: newIngCat === "forage" ? 31 : 10,
      starchPct: newIngCat === "concentrate" ? 45 : 2,
      fednaEnlMcal: Math.round(uflVal * 1.7 * 100) / 100,
      fednaEmMcal: Math.round(uflVal * 2.75 * 100) / 100,
      fednaPbG: 160,
      fednaPdiaG: 50,
      caG: 3.0,
      pG: 3.5,
      priceDzdKg: Math.max(0, parseFloat(newIngPrice) || 0),
      verificationStatus: "pending",
      sourceNote: "Créé manuellement — à vérifier dans Admin.",
    };
    setIngredients((prev) => [item, ...prev]);
    setNewIngName("");
    flash(`Ingrédient « ${item.name} » ajouté.`);
  };

  const mapIngredientToApiPayload = (item: IngredientItem) => ({
    code: item.code,
    name: item.name,
    category: item.category,
    dm_pct: item.dmPct,
    ufl: item.ufl,
    ufv: item.ufv,
    pdin_g: item.pdinG,
    pdie_g: item.pdieG,
    uel: item.uel,
    ueb: item.ueb,
    uem: item.uem,
    crude_fiber_pct: item.crudeFiberPct,
    ndf_pct: item.ndfPct,
    adf_pct: item.adfPct,
    starch_pct: item.starchPct,
    fedna_enl_mcal: item.fednaEnlMcal,
    fedna_em_mcal: item.fednaEmMcal,
    fedna_pb_g: item.fednaPbG,
    fedna_pdia_g: item.fednaPdiaG,
    ca_g: item.caG,
    p_g: item.pG,
    ee_pct: item.eePct ?? 0,
    sugars_pct: item.sugarsPct ?? 0,
    na_g: item.naG ?? 0,
    k_g: item.kG ?? 0,
    cl_g: item.clG ?? 0,
    s_g: item.sG ?? 0,
    price_dzd_kg: item.priceDzdKg,
    verification_status: item.verificationStatus,
    verified_at: item.verifiedAt ?? null,
    source_note: item.sourceNote ?? null,
  });

  const handleCreateGlobalIngredient = async (created: IngredientItem) => {
    // Utilisateur PRO : ajout personnel uniquement (ne modifie pas la base de données globale)
    if (!isDev) {
      const personal: IngredientItem = { ...created, isGlobal: false, isTenantCustom: true };
      setIngredients((prev) => [personal, ...prev]);
      flash(`« ${personal.name} » ajoutée à votre compte personnel.`);
      return;
    }
    setIngredients((prev) => [created, ...prev]);
    if (IS_PROD_MODE && authToken && isDev) {
      try {
        const saved = await createGlobalCustomIngredientApi(authToken, mapIngredientToApiPayload(created));
        setIngredients((prev) =>
          prev.map((i) => (i.code === created.code ? { ...i, id: saved.id } : i))
        );
        flash(`« ${created.name} » ajoutée et publiée pour tous les utilisateurs.`);
      } catch (err) {
        setIngredients((prev) => prev.filter((i) => i.id !== created.id));
        flash(err instanceof Error ? err.message : "Erreur lors de l'enregistrement serveur.");
      }
      return;
    }
    flash(`« ${created.name} » ajoutée dans Admin / Dev.`);
  };

  const handleUpdateIngredient = (updated: IngredientItem) => {
    if (!isDev) return; // Utilisateur PRO ne peut pas modifier la base de données
    const stamped: IngredientItem = { ...updated, adminEdited: true };
    setIngredients((prev) => prev.map((i) => (i.id === updated.id ? stamped : i)));
    if (IS_PROD_MODE && authToken && isDev) {
      updateGlobalCustomIngredientApi(authToken, stamped.code, mapIngredientToApiPayload(stamped)).catch(
        () => {}
      );
    }
    flash(
      updated.verificationStatus === "verified"
        ? `« ${updated.name} » mis à jour et marqué Vérifié.`
        : `« ${updated.name} » mis à jour.`
    );
  };

  const handleDeleteGlobalIngredient = (item: IngredientItem) => {
    if (!isDev && !item.isTenantCustom) return; // Utilisateur PRO ne peut supprimer que ses propres ajouts
    setIngredients((prev) => prev.filter((i) => i.code !== item.code));
    setVisibleCodes((prev) => prev.filter((c) => c !== item.code));
    if (IS_PROD_MODE && authToken && isDev && !item.isGlobal) {
      deleteGlobalCustomIngredientApi(authToken, item.code).catch(() => {});
    }
    flash(`« ${item.name} » supprimée.`);
  };

  const handleBulkImportIngredients = async (
    toUpdate: IngredientItem[],
    toCreate: IngredientItem[]
  ) => {
    if (!isDev) return;
    setIngredients((prev) => {
      const updMap = new Map(toUpdate.map((u) => [u.code.toUpperCase(), u]));
      const next = prev.map((item) => {
        const hit = updMap.get(item.code.toUpperCase());
        if (!hit) return item;
        return {
          ...item,
          ...hit,
          id: item.id,
          isGlobal: item.isGlobal,
          adminEdited: true,
        };
      });
      const existingCodes = new Set(next.map((i) => i.code.toUpperCase()));
      const fresh = toCreate
        .filter((c) => !existingCodes.has(c.code.toUpperCase()))
        .map((c) => ({ ...c, isGlobal: false, adminEdited: true }));
      return fresh.length > 0 ? [...fresh, ...next] : next;
    });

    if (IS_PROD_MODE && authToken) {
      const allToSync = [...toUpdate, ...toCreate].map((item) => mapIngredientToApiPayload(item));
      try {
        const res = await bulkUpsertGlobalCustomIngredientsApi(authToken, allToSync);
        flash(
          `Import CSV enregistré sur le serveur (${res.upserted} matière(s)) : ${toUpdate.length} mise(s) à jour, ${toCreate.length} ajoutée(s).`
        );
        return;
      } catch (err) {
        flash(
          err instanceof Error
            ? `Import appliqué localement mais échec synchro serveur : ${err.message}`
            : "Import appliqué localement mais échec synchro serveur."
        );
        return;
      }
    }
    flash(
      `Import CSV terminé : ${toUpdate.length} mise(s) à jour, ${toCreate.length} ajoutée(s).`
    );
  };

  const handleVerifyAll = () => {
    const now = new Date().toLocaleDateString("fr-DZ");
    setIngredients((prev) =>
      prev.map((i) => ({ ...i, verificationStatus: "verified", verifiedAt: now }))
    );
    flash("Toutes les matières premières ont été marquées vérifiées.");
  };

  const handleActivateClient = async (
    id: string,
    plan: "free" | "pro",
    durationDays?: number,
    isTrial = false
  ) => {
    if (IS_PROD_MODE && authToken) {
      try {
        const res = await adminActivateTenantApi(authToken, {
          tenant_id: id,
          plan,
          duration_days: durationDays || 365,
          is_trial: isTrial,
          send_email: true,
        });
        const startLabel = res.started_at ? new Date(res.started_at).toLocaleDateString("fr-DZ") : undefined;
        const expLabel = res.expires_at ? new Date(res.expires_at).toLocaleDateString("fr-DZ") : undefined;
        setClients((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  plan,
                  isTrial: plan === "pro" ? isTrial : false,
                  startedAt: startLabel,
                  expiresAt: expLabel,
                  activationRequested: false,
                }
              : c
          )
        );
        flash(
          plan === "pro"
            ? `Activé sur le serveur (${durationDays} j)${res.email_queued ? " — email SMTP mis en file d'envoi." : "."}`
            : "Compte repassé en Gratuit sur le serveur."
        );
      } catch (err) {
        flash(err instanceof Error ? err.message : "Erreur d'activation API");
      }
      return;
    }

    const todayLabel = new Date().toLocaleDateString("fr-DZ");
    const expiresAt = plan === "pro" && durationDays ? addDaysFormatted(durationDays) : undefined;
    setClients((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              plan,
              isTrial: plan === "pro" ? isTrial : false,
              startedAt: plan === "pro" ? todayLabel : undefined,
              expiresAt,
              activationRequested: false,
            }
          : c
      )
    );
    const target = clients.find((c) => c.id === id);
    if (plan === "pro") {
      flash(
        isTrial
          ? `Essai PRO de ${durationDays} jours activé pour « ${target?.companyName || id} » (échéance ${expiresAt}) — email de confirmation prêt.`
          : `Compte « ${target?.companyName || id} » activé en PRO (${durationDays} jours, échéance ${expiresAt}) — email de confirmation prêt.`
      );
    } else {
      flash(`Compte « ${target?.companyName || id} » repassé en Gratuit.`);
    }
  };

  const handleAddDemoClient = (company: string, contactName: string, email: string) => {
    setClients((prev) => [
      {
        id: `client-${Date.now()}`,
        companyName: company,
        contactName,
        email,
        plan: "free",
        createdAt: new Date().toLocaleDateString("fr-DZ"),
      },
      ...prev,
    ]);
    flash(`Compte client « ${company} » ajouté (Gratuit).`);
  };

  const handleRequestActivation = (emailRaw: string, planLabel: string, isTrial: boolean) => {
    const cleaned = emailRaw.trim().toLowerCase();
    setClients((prev) => {
      const exists = prev.some((c) => c.email === cleaned);
      if (exists) {
        return prev.map((c) =>
          c.email === cleaned ? { ...c, activationRequested: true, isTrial } : c
        );
      }
      return [
        {
          id: `client-${Date.now()}`,
          companyName: profile.farmName || "Nouveau client",
          contactName: isTrial ? "Demande Essai 7j" : `Demande ${planLabel}`,
          email: cleaned,
          plan: "free",
          isTrial,
          activationRequested: true,
          createdAt: new Date().toLocaleDateString("fr-DZ"),
        },
        ...prev,
      ];
    });
    setShowUpgradeModal(false);
    flash(
      isTrial
        ? `Demande d'essai gratuit (7 jours) enregistrée pour ${cleaned}. Contact : nutrirum@adicales.com`
        : `Demande d'activation « ${planLabel} » enregistrée pour ${cleaned}. Envoyez votre reçu scanné à nutrirum@adicales.com.`
    );
  };

  const handleSaveBaseline = () => {
    const snap: SavedRationSnapshot = {
      id: `base-${Date.now()}`,
      name: rationName,
      farmName: profile.farmName,
      standard: effectiveStandard,
      savedAt: new Date().toLocaleDateString("fr-DZ"),
      headCount: effectiveProfile.headCount,
      costPerHeadDay: evaluation.costPerHeadDay,
      costPerLiterMilk: evaluation.costPerLiterMilk,
      iofcPerHeadDay: evaluation.iofcPerHeadDay,
      totalDmKg: evaluation.totalDmKg,
      totalAsFedKg: evaluation.totalAsFedKg,
      quantities: { ...effectiveQuantities },
    };
    setBaseline(snap);
    flash(
      locale === "ar"
        ? "تم حفظ العليقة المرجعية للمقارنة (قبل / بعد)."
        : "Ration actuelle mémorisée pour la comparaison Avant / Après."
    );
  };

  const handleSaveToHistory = (name: string) => {
    const cleanName = name.trim();
    if (!cleanName) {
      flash(
        locale === "ar"
          ? "يرجى إدخال اسم للعليقة قبل الحفظ."
          : locale === "es"
            ? "Por favor, introduzca un nombre para la ración antes de guardar."
            : locale === "en"
              ? "Please enter a name for the ration before saving."
              : "Veuillez saisir un nom pour la formule avant d'enregistrer."
      );
      return;
    }
    const tempId = `hist-${Date.now()}`;
    const snap: SavedRationSnapshot = {
      id: tempId,
      name: cleanName,
      farmName: profile.farmName,
      standard: effectiveStandard,
      mode: mode === "optimize" ? "optimize" : "manual",
      savedAt: new Date().toLocaleDateString("fr-DZ"),
      headCount: effectiveProfile.headCount,
      costPerHeadDay: evaluation.costPerHeadDay,
      costPerLiterMilk: evaluation.costPerLiterMilk,
      iofcPerHeadDay: evaluation.iofcPerHeadDay,
      totalDmKg: evaluation.totalDmKg,
      totalAsFedKg: evaluation.totalAsFedKg,
      quantities: { ...effectiveQuantities },
      profile: { ...effectiveProfile },
      syncedToServer: false,
    };
    setHistory((prev) => [snap, ...prev].slice(0, 50));
    if (IS_PROD_MODE && authToken) {
      persistSnapshotToCloud(cleanName, mode === "optimize" ? "optimize" : "manual", effectiveQuantities, evaluation).then(
        (saved) => {
          if (saved) {
            setHistory((prev) =>
              prev.map((h) =>
                h.id === tempId
                  ? {
                      ...h,
                      id: saved.id,
                      syncedToServer: true,
                      latitude: saved.latitude ?? null,
                      longitude: saved.longitude ?? null,
                      locationAt: saved.location_at ?? null,
                    }
                  : h
              )
            );
            if (isDev) {
              setClients((prev) =>
                prev.map((c) =>
                  c.id === saved.tenant_id
                    ? { ...c, savedRationsCount: (c.savedRationsCount ?? 0) + 1 }
                    : c
                )
              );
            }
            flash(`Ration « ${name} » sauvegardée sur votre compte (cloud).`);
          } else {
            flash(`Ration « ${name} » enregistrée localement (hors ligne).`);
          }
        }
      );
    } else {
      flash(`Ration « ${name} » enregistrée dans l'historique.`);
    }
  };

  const handleDeleteFromHistory = (id: string) => {
    const target = history.find((h) => h.id === id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
    if (IS_PROD_MODE && authToken && (target?.syncedToServer || /^[0-9a-f-]{36}$/i.test(id))) {
      deleteRationSnapshotApi(authToken, id).catch(() => {});
    }
  };

  const handleLoadFromHistory = (snap: SavedRationSnapshot) => {
    setQuantities({ ...snap.quantities });
    if (snap.profile && !isFree) setProfile({ ...profile, ...snap.profile });
    if (!isFree) setStandard(snap.standard);
    setRationName(snap.name);
    const activeCodes = Object.entries(snap.quantities)
      .filter(([, q]) => Number(q) > 0)
      .map(([c]) => c);
    if (!isFree && activeCodes.length > 0) {
      setVisibleCodes((prev) => Array.from(new Set([...prev, ...activeCodes])));
    }
    setTab("ration");
    flash(`Ration « ${snap.name} » rechargée.`);
  };

  const handleOpenClientRations = async (client: ClientAccountRecord) => {
    setRationsModalOpen(true);
    setRationsModalTitle(`Formules — ${client.companyName}`);
    setRationsModalSubtitle(`${client.contactName} · ${client.email}`);
    setRationsModalLoading(true);
    setRationsModalError(null);
    setRationsModalItems([]);
    if (!IS_PROD_MODE || !authToken) {
      setRationsModalLoading(false);
      setRationsModalError("Disponible en mode production (connecté au serveur PostgreSQL).");
      return;
    }
    try {
      const rows = await adminListTenantRationSnapshotsApi(authToken, client.id);
      setRationsModalItems(rows);
    } catch (e) {
      setRationsModalError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setRationsModalLoading(false);
    }
  };

  const handleOpenAllRations = async () => {
    setRationsModalOpen(true);
    setRationsModalTitle("Toutes les formules des abonnés");
    setRationsModalSubtitle("200 dernières simulations et optimisations enregistrées sur le serveur");
    setRationsModalLoading(true);
    setRationsModalError(null);
    setRationsModalItems([]);
    if (!IS_PROD_MODE || !authToken) {
      setRationsModalLoading(false);
      setRationsModalError("Disponible en mode production (connecté au serveur PostgreSQL).");
      return;
    }
    try {
      const rows = await adminListAllRationSnapshotsApi(authToken);
      setRationsModalItems(rows);
    } catch (e) {
      setRationsModalError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setRationsModalLoading(false);
    }
  };

  const handleLoadAdminSnapshotIntoWorkspace = (snap: ApiRationSnapshot) => {
    setQuantities({ ...(snap.quantities_json || {}) });
    if (snap.profile_json && Object.keys(snap.profile_json).length > 0) {
      setProfile((prev) => ({ ...prev, ...(snap.profile_json as unknown as Partial<AnimalProfile>) }));
    }
    setStandard(snap.standard === "FEDNA" ? "FEDNA" : "INRA");
    setRationName(snap.name);
    const activeCodes = Object.entries(snap.quantities_json || {})
      .filter(([, q]) => Number(q) > 0)
      .map(([c]) => c);
    if (activeCodes.length > 0) {
      setVisibleCodes((prev) => Array.from(new Set([...prev, ...activeCodes])));
    }
    setRationsModalOpen(false);
    setTab("ration");
    flash(`Formule client « ${snap.name} » chargée dans le calculateur.`);
  };

  const handleApplyMoistureFix = (code: string, newAsFedKg: number, newDmPct: number) => {
    setIngredients((prev) => prev.map((i) => (i.code === code ? { ...i, dmPct: newDmPct } : i)));
    setQuantities((prev) => ({ ...prev, [code]: newAsFedKg }));
    flash(`Correction appliquée : ${code} mis à ${newDmPct}% MS → ${newAsFedKg} kg bruts.`);
  };

  const handleResetDemo = () => {
    setTier("free");
    setCompanyName("");
    setProfile(DEFAULT_ANIMAL_PROFILE);
    setStandard("INRA");
    setIngredients(INITIAL_INGREDIENTS);
    setQuantities(INITIAL_QUANTITIES_AS_FED);
    setClients(INITIAL_CLIENTS);
    localStorage.removeItem(STORAGE_KEY);
    flash("Données par défaut restaurées (mode Gratuit).");
  };

  const navItems = [
    { id: "ration" as const, label: t.navRation, shortLabel: t.navRation, icon: Calculator },
    { id: "animal" as const, label: t.navConfig, shortLabel: t.navConfigShort, icon: Milk },
    {
      id: "ingredients" as const,
      label: `${t.navPricesShort} ${unitDA(locale, currency)}`,
      shortLabel: t.navPricesShort,
      icon: Wheat,
    },
    {
      id: "field" as const,
      label: locale === "ar" ? "الميدان" : locale === "es" ? "Campo" : locale === "en" ? "Field" : "Terrain",
      shortLabel: locale === "ar" ? "ميدان" : locale === "es" ? "Campo" : locale === "en" ? "Field" : "Terrain",
      icon: Truck,
    },
    {
      id: "admin" as const,
      label: isDev
        ? t.navAdminDev
        : locale === "ar"
          ? "المواد الأولية"
          : locale === "es"
            ? "Materias primas"
            : locale === "en"
              ? "Raw materials"
              : "Matières premières",
      shortLabel: isDev
        ? t.navAdmin
        : locale === "ar"
          ? "المواد"
          : locale === "es"
            ? "Materias"
            : locale === "en"
              ? "Feeds"
              : "Matières",
      icon: isDev ? ShieldCheck : BookOpen,
    },
    { id: "report" as const, label: t.navReport, shortLabel: t.navReportShort, icon: FileText },
  ];

  if (IS_PROD_MODE && authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
        Chargement...
      </div>
    );
  }

  if (IS_PROD_MODE && !authUser) {
    return (
      <AuthScreen
        onAuthenticated={loadAuthSession}
        locale={locale}
        onChangeLocale={setLocale}
      />
    );
  }

  return (
    <div dir={LOCALE_META[locale].dir} className="min-h-screen bg-slate-50 pb-24 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:pb-8">
      {/* Bandeau d'aperçu des 3 niveaux (masqué automatiquement en PRODUCTION) */}
      {!IS_PROD_MODE && (
        <div className="no-print border-b border-slate-800 bg-slate-900 text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px]">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="font-semibold text-[#9ee146]">{t.demoBanner}</span>
              <span className="hidden sm:inline">{t.demoBannerSub}</span>
            </div>
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 font-bold">
              {(
                [
                  { id: "free", label: t.roleFree },
                  { id: "pro", label: t.rolePro },
                  { id: "dev", label: t.roleDev },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setTier(r.id)}
                  className={`rounded-md px-2.5 py-0.5 transition ${
                    tier === r.id ? "bg-[#77bc1f] text-slate-950" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Header NutriRum by ADICALES (2 lignes propres sur mobile, 1 ligne sur desktop) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:px-4">
          {/* Ligne 1 mobile / Gauche desktop */}
          <div className="flex shrink-0 items-center justify-between gap-2 lg:justify-start lg:gap-2">
            <div className="flex shrink-0 items-center gap-2">
              <Link href="/" title="Accueil NutriRum by ADICALES" className="shrink-0">
                <img
                  src="/images/adicales-logo.png"
                  alt="Sarl Adicales Algerie"
                  className="h-7 w-auto shrink-0 object-contain sm:h-8"
                />
              </Link>
              <div className="hidden h-7 w-px shrink-0 bg-slate-200 sm:block" />
              <div className="shrink-0 leading-tight">
                <h1 className="whitespace-nowrap text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  NutriRum
                </h1>
                <div className="whitespace-nowrap text-[10px] font-bold text-brand-700 dark:text-[#9ee146]">
                  by ADICALES
                </div>
              </div>
            </div>

            {/* Badge rôle + Mode sombre + Déconnexion alignés à droite sur mobile */}
            <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
              <button
                onClick={() => setDarkMode((v) => !v)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                title={darkMode ? "Mode clair" : "Mode sombre"}
                aria-label="Mode sombre"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
              <span
                className={`whitespace-nowrap rounded px-1.5 py-1 text-[10px] font-bold ring-1 ${
                  isFree
                    ? "bg-amber-50 text-amber-800 ring-amber-200"
                    : isDev
                      ? "bg-slate-900 text-[#9ee146] ring-slate-700"
                      : "bg-emerald-50 text-emerald-800 ring-emerald-200"
                }`}
              >
                {isFree ? t.badgeFree : isDev ? t.badgeSuperAdmin : t.badgePro}
              </span>
              {IS_PROD_MODE && authUser ? (
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  title={`Déconnexion (${authUser.email})`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={handleResetDemo}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  title="Réinitialiser"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <nav className="hidden items-center gap-0.5 rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <a
                  key={item.id}
                  href={getTabHref(item.id)}
                  onClick={(e) => {
                    if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      navigateTab(item.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "bg-white text-brand-800 shadow-sm dark:bg-slate-950 dark:text-[#9ee146]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Ligne 2 mobile / Droite desktop : drapeaux circulaires + INRA/FEDNA */}
          <div className="flex shrink-0 items-center justify-between gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800 lg:justify-end lg:border-t-0 lg:pt-0">
            <LanguageSwitcher locale={locale} onChange={handleSelectLocale} />

            <div className="flex items-center gap-1">
              {/* Toggle Mode sombre (desktop uniquement, déjà en ligne 1 sur mobile) */}
              <button
                onClick={() => setDarkMode((v) => !v)}
                className="hidden rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:inline-flex"
                title={darkMode ? "Mode clair" : "Mode sombre"}
                aria-label="Mode sombre"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              {isFree ? (
                <button
                  onClick={() => setShowUpgradeModal(true)}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#77bc1f] px-2 py-1 text-[11px] font-extrabold text-slate-950 shadow-sm hover:opacity-90"
                >
                  <KeyRound className="h-3 w-3" />
                  <span>{t.upgradeBtn}</span>
                </button>
              ) : (
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-bold dark:border-slate-700 dark:bg-slate-800">
                  {(["INRA", "FEDNA"] as const).map((std) => (
                    <button
                      key={std}
                      onClick={() => handleSwitchStandard(std)}
                      className={`rounded-md px-1.5 py-1 transition ${
                        standard === std ? "bg-brand-700 text-white shadow-sm" : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {std}
                    </button>
                  ))}
                </div>
              )}

              <span
                className={`hidden whitespace-nowrap rounded-lg px-1.5 py-1 text-[10px] font-bold ring-1 lg:inline-flex ${
                  isFree
                    ? "bg-amber-50 text-amber-800 ring-amber-200"
                    : isDev
                      ? "bg-slate-900 text-[#9ee146] ring-slate-700"
                      : "bg-emerald-50 text-emerald-800 ring-emerald-200"
                }`}
              >
                {isFree ? t.badgeFree : isDev ? t.badgeSuperAdmin : t.badgePro}
              </span>

              {IS_PROD_MODE && authUser ? (
                <button
                  onClick={handleLogout}
                  className="hidden items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 lg:inline-flex"
                  title={`Déconnexion (${authUser.email})`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">{t.logout}</span>
                </button>
              ) : (
                <button
                  onClick={handleResetDemo}
                  className="hidden rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:inline-flex"
                  title="Réinitialiser"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5">
        {statusMessage && (
          <div className="no-print mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs font-medium text-brand-900">
            {statusMessage}
          </div>
        )}

        {/* KPI Bar (inclut Marge IOFC) */}
        {tab === "ration" && (
          <div className="space-y-4 pb-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-700 to-brand-800 p-4 text-white shadow-sm">
                <div className="text-[11px] font-medium text-brand-100">{t.kpiCostHead}</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums">
                  {formatDA(evaluation.costPerHeadDay, 2, locale)}
                </div>
                <div className="mt-1 text-[11px] text-brand-100">
                  {t.kpiBatch} ({effectiveProfile.headCount}) : {formatDA(evaluation.costPerBatchDay, 0, locale)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500">{t.kpiCostMilk}</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {evaluation.costPerLiterMilk !== null
                    ? `${formatNum(evaluation.costPerLiterMilk, 2, locale)} ${unitDA(locale)}/${unitL(locale)}`
                    : "—"}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {t.kpiProduction} : {effectiveProfile.milkYieldL} {unitL(locale)}/{unitDay(locale)} · {effectiveStandard}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm dark:border-emerald-900 dark:bg-emerald-950/40">
                <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  {locale === "ar" ? "الهامش بعد العلف (IOFC)" : locale === "en" ? "Margin / IOFC" : "Marge lait (IOFC)"}
                </div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-emerald-900 dark:text-emerald-200">
                  {evaluation.iofcPerHeadDay !== null
                    ? formatDA(evaluation.iofcPerHeadDay, 0, locale)
                    : "—"}
                </div>
                <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                  {evaluation.iofcPerBatchMonth !== null
                    ? `${locale === "ar" ? "شهر" : "Mois"} : ${formatDA(evaluation.iofcPerBatchMonth, 0, locale)}`
                    : "—"}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-[11px] font-medium text-slate-500">{t.kpiIntake}</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatNum(evaluation.totalAsFedKg, 2, locale)} {unitKg(locale)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {t.kpiCalcEngine} : <strong className="text-slate-700 dark:text-slate-300">{formatNum(evaluation.totalDmKg, 2, locale)} {t.colDmKg}</strong>
                </div>
              </div>

              <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-1">
                <div className="text-[11px] font-medium text-slate-500">
                  {effectiveStandard === "FEDNA" ? t.kpiBalanceFedna : t.kpiBalance}
                </div>
                <div className="mt-1 text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {effectiveStandard === "FEDNA"
                    ? `NDF ${formatNum(evaluation.ndfPctDm, 1)}% · ADF ${formatNum(evaluation.adfPctDm, 1)}%`
                    : `CB ${formatNum(evaluation.cbPctDm, 1)}% · Am ${formatNum(evaluation.starchPctDm, 1)}%`}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Ca/P : {evaluation.caPRatio ?? "—"} · BACA : {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
                  {" · "}MG {formatNum(evaluation.eePctDm, 1)}%
                  {evaluation.forageNdfPctDm !== undefined ? ` · NDFf ${formatNum(evaluation.forageNdfPctDm, 1)}%` : ""}
                </div>
              </div>
            </div>

            {/* Comparateur Avant / Après */}
            {baseline && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs dark:border-sky-900 dark:bg-sky-950/40">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-sky-900 dark:text-sky-200">
                    <ArrowLeftRight className="h-4 w-4" />
                    {locale === "ar" ? "مقارنة قبل / بعد" : "Avant / Après"} :
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {formatDA(baseline.costPerHeadDay, 2, locale)} →{" "}
                    <strong>{formatDA(evaluation.costPerHeadDay, 2, locale)}</strong>
                  </span>
                  {(() => {
                    const diffHead = evaluation.costPerHeadDay - baseline.costPerHeadDay;
                    const diffMonth = diffHead * effectiveProfile.headCount * 30;
                    const cheaper = diffHead <= 0;
                    return (
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold tabular-nums ${
                          cheaper
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {diffHead > 0 ? "+" : ""}
                        {formatDA(diffHead, 2, locale)}/{locale === "ar" ? "رأس" : "t."} ({diffMonth > 0 ? "+" : ""}
                        {formatDA(diffMonth, 0, locale)}/{locale === "ar" ? "شهر" : "mois"})
                      </span>
                    );
                  })()}
                </div>
                <button
                  onClick={() => setBaseline(null)}
                  className="text-[11px] font-semibold text-sky-700 hover:underline dark:text-sky-300"
                >
                  {locale === "ar" ? "إغلاق" : "Effacer"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ONGLET 1 : RATION */}
        {tab === "ration" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <section className={`space-y-4 ${mode === "optimize" ? "lg:col-span-12" : "lg:col-span-8"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    onClick={() => setMode("optimize")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      mode === "optimize" ? "bg-white text-brand-800 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    {t.modeOptimize}
                  </button>
                  <button
                    onClick={() => setMode("manual")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      mode === "manual" ? "bg-white text-brand-800 shadow-sm" : "text-slate-600"
                    }`}
                  >
                    {t.modeManual}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const label = quickSaveName.trim();
                      if (!label) {
                        flash(
                          locale === "ar"
                            ? "يرجى إدخال اسم للعليقة قبل الحفظ."
                            : locale === "es"
                              ? "Por favor, introduzca un nombre para la ración antes de guardar."
                              : locale === "en"
                                ? "Please enter a name for the ration before saving."
                                : "Veuillez saisir un nom pour la formule avant d'enregistrer."
                        );
                        return;
                      }
                      handleSaveToHistory(label);
                      setQuickSaveName("");
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={quickSaveName}
                      onChange={(e) => setQuickSaveName(e.target.value)}
                      placeholder={
                        locale === "ar"
                          ? "اسم العليقة للحفظ..."
                          : locale === "es"
                            ? "Nombre de ración..."
                            : locale === "en"
                              ? "Ration name..."
                              : "Nom de la ration..."
                      }
                      className="w-36 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 sm:w-44"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-[#77bc1f] dark:text-slate-950"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      {locale === "ar"
                        ? "حفظ"
                        : locale === "es"
                          ? "Guardar"
                          : locale === "en"
                            ? "Save"
                            : "Enregistrer"}
                    </button>
                  </form>
                  <button
                    onClick={handleSaveBaseline}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    {locale === "ar" ? "حفظ للمقارنة" : "Comparer (Avant)"}
                  </button>
                  {mode === "optimize" && (
                    <>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          !isOnline || lastSolverSource === "local_offline" || lastSolverSource === "server_error"
                            ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
                            : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                        }`}
                        title={lastSolverError || undefined}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            !isOnline || lastSolverSource === "local_offline" || lastSolverSource === "server_error"
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                        />
                        {!isOnline || lastSolverSource === "local_offline"
                          ? locale === "ar"
                            ? "بدون إنترنت (محلي)"
                            : "Hors-ligne (Local)"
                          : lastSolverSource === "server_error"
                            ? "Repli local"
                            : locale === "ar"
                              ? "متصل بالخادم"
                              : "Serveur (Simplexe)"}
                      </span>
                      <button
                        onClick={handleRunOptimize}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-800"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {t.btnOptimize} ({effectiveStandard} / {unitDA(locale)})
                      </button>
                    </>
                  )}
                </div>
              </div>

              {(!isOnline || lastSolverSource === "local_offline" || lastSolverSource === "server_error") && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
                  <span>
                    {!isOnline || lastSolverSource === "local_offline"
                      ? "⚠ Pas de connexion Internet : l'application utilise l'algorithme local hors-ligne (résultat approximatif). Reconnectez-vous à Internet puis cliquez « Optimiser » pour obtenir le calcul exact du serveur."
                      : `⚠ Serveur indisponible (${lastSolverError || "erreur réseau"}) : optimisation effectuée avec l'algorithme local.`}
                  </span>
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                  <span className="text-xs font-bold text-slate-700">
                    {locale === "ar"
                      ? `المواد الأولية المعروضة (${visibleIngredients.length}/${ingredients.length})`
                      : locale === "es"
                        ? `Ingredientes mostrados (${visibleIngredients.length}/${ingredients.length})`
                        : locale === "en"
                          ? `Visible ingredients (${visibleIngredients.length}/${ingredients.length})`
                          : `Matières premières affichées (${visibleIngredients.length}/${ingredients.length})`}
                  </span>
                  {!isFree && (
                    <button
                      type="button"
                      onClick={() => setShowIngredientPicker(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-brand-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {locale === "ar"
                        ? "إضافة / إزالة مواد"
                        : locale === "es"
                          ? "Añadir / quitar ingredientes"
                          : locale === "en"
                            ? "Add / remove ingredients"
                            : "Ajouter / gérer les ingrédients"}
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="sticky start-0 z-10 bg-slate-50 px-3 py-2.5 text-start font-semibold">{t.colIngredient}</th>
                        <th className="hidden px-2 py-2.5 text-end font-semibold sm:table-cell">{t.colDmPct}</th>
                        <th className="px-2 py-2.5 text-end font-semibold">{t.colPriceKg}</th>
                        {mode === "manual" ? (
                          <>
                            <th className="px-3 py-2.5 text-end font-semibold">{t.colAsFed}</th>
                            <th className="px-2 py-2.5 text-end font-semibold">{t.colDmKg}</th>
                            <th className="hidden px-3 py-2.5 text-end font-semibold sm:table-cell">{t.colCostDay}</th>
                            <th className="bg-sky-50 px-2 py-2.5 text-end font-bold text-sky-900">BACA</th>
                          </>
                        ) : (
                          <>
                            <th className="px-2 py-2.5 text-center font-semibold">{t.colActive}</th>
                            <th className="px-2 py-2.5 text-end font-semibold">{t.colMin}</th>
                            <th className="px-2 py-2.5 text-end font-semibold">{t.colMax}</th>
                            <th className="px-2 py-2.5 text-end font-semibold">{t.colResult}</th>
                            <th className="px-2 py-2.5 text-end font-semibold">%</th>
                            {effectiveStandard === "INRA" ? (
                              <>
                                <th className="bg-emerald-50 px-2 py-2.5 text-end font-bold text-emerald-900">UFL</th>
                                <th className="bg-emerald-50 px-2 py-2.5 text-end font-bold text-emerald-900">UFV</th>
                                <th className="bg-emerald-50 px-2 py-2.5 text-end font-bold text-emerald-900">PDIN</th>
                                <th className="bg-emerald-50 px-2 py-2.5 text-end font-bold text-emerald-900">PDIE</th>
                                <th className="bg-emerald-50 px-2 py-2.5 text-end font-bold text-emerald-900">CB %</th>
                                <th className="px-2 py-2.5 text-end font-bold">NDF</th>
                                <th className="px-2 py-2.5 text-end font-bold">ADF</th>
                                <th className="px-2 py-2.5 text-end font-bold">Amid.%</th>
                                <th className="px-2 py-2.5 text-end font-bold">Ca g</th>
                                <th className="px-2 py-2.5 text-end font-bold">P g</th>
                                <th className="bg-sky-50 px-2 py-2.5 text-end font-bold text-sky-900">BACA</th>
                              </>
                            ) : (
                              <>
                                <th className="bg-amber-50 px-2 py-2.5 text-end font-bold text-amber-900">ENl</th>
                                <th className="bg-amber-50 px-2 py-2.5 text-end font-bold text-amber-900">EM</th>
                                <th className="bg-amber-50 px-2 py-2.5 text-end font-bold text-amber-900">PB</th>
                                <th className="bg-amber-50 px-2 py-2.5 text-end font-bold text-amber-900">PDIA</th>
                                <th className="px-2 py-2.5 text-end font-bold">NDF</th>
                                <th className="px-2 py-2.5 text-end font-bold">ADF</th>
                                <th className="px-2 py-2.5 text-end font-bold">Amid.%</th>
                                <th className="px-2 py-2.5 text-end font-bold">Ca g</th>
                                <th className="px-2 py-2.5 text-end font-bold">P g</th>
                                <th className="bg-sky-50 px-2 py-2.5 text-end font-bold text-sky-900">BACA</th>
                              </>
                            )}
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleIngredients.map((ing) => {
                        const qty = effectiveQuantities[ing.code] ?? 0;
                        const dm = asFedToDm(qty, ing.dmPct);
                        const c = constraints[ing.code] ?? {
                          enabled: true,
                          minValue: "",
                          maxValue: ing.defaultMaxAsFedKg ? String(ing.defaultMaxAsFedKg) : "",
                          unit: "kg_as_fed",
                        };

                        return (
                          <tr key={ing.id} className={qty > 0 ? "bg-emerald-50/30" : ""}>
                            <td className="sticky start-0 z-10 bg-white px-3 py-2">
                              <div className="flex items-start justify-between gap-1.5">
                                <div>
                                  <div className="font-semibold text-slate-900">
                                    {translateIngredientName(ing.code, ing.name, locale)}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {translateCategory(ing.category, locale)} · {ing.dmPct}% MS
                                  </div>
                                </div>
                                {!isFree && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleVisibleCode(ing.code)}
                                    title="Masquer de l'onglet Ration"
                                    className="mt-0.5 rounded p-0.5 text-slate-300 hover:bg-red-50 hover:text-red-600"
                                    aria-label="Retirer de la ration"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="hidden px-2 py-2 text-right tabular-nums text-slate-500 sm:table-cell">
                              {ing.dmPct}%
                            </td>
                            <td className="px-2 py-2 text-end tabular-nums text-slate-600">
                              {formatNum(ing.priceDzdKg, 0, locale)} {unitDA(locale)}
                            </td>

                            {mode === "manual" ? (
                              <>
                                <td className="px-3 py-2 text-right">
                                  <input
                                    type="number" step="0.05" min="0"
                                    value={qty === 0 ? "" : qty}
                                    placeholder="0"
                                    onChange={(e) => handleQtyChange(ing.code, e.target.value)}
                                    className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-right font-bold tabular-nums text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                                  />
                                </td>
                                <td className="px-2 py-2 text-right font-medium tabular-nums text-slate-700">
                                  {formatNum(dm)}
                                </td>
                                <td className="hidden px-3 py-2 text-end tabular-nums text-slate-600 sm:table-cell">
                                  {formatDA(qty * ing.priceDzdKg, 1, locale)}
                                </td>
                                {(() => {
                                  const baca = computeBacaMeq(ing);
                                  return (
                                    <td
                                      className={`bg-sky-50/40 px-2 py-2 text-end font-bold tabular-nums ${
                                        baca > 0 ? "text-emerald-700" : baca < 0 ? "text-rose-700" : "text-slate-500"
                                      }`}
                                    >
                                      {baca > 0 ? `+${baca}` : baca}
                                    </td>
                                  );
                                })()}
                              </>
                            ) : (
                              <>
                                <td className="px-2 py-2 text-center">
                                  <input
                                    type="checkbox" checked={c.enabled}
                                    onChange={(e) =>
                                      setConstraints((prev) => ({
                                        ...prev,
                                        [ing.code]: { ...c, enabled: e.target.checked },
                                      }))
                                    }
                                    className="h-4 w-4 accent-brand-700"
                                  />
                                </td>
                                <td className="px-2 py-2 text-right">
                                  <input
                                    type="number" step="0.1" min="0" value={c.minValue} placeholder="0"
                                    title={getIncorporationBound(effectiveStandard, ing)?.source}
                                    onChange={(e) =>
                                      setConstraints((prev) => ({
                                        ...prev,
                                        [ing.code]: { ...c, minValue: e.target.value },
                                      }))
                                    }
                                    className="w-16 rounded-lg border border-slate-300 px-1.5 py-1 text-right tabular-nums"
                                  />
                                </td>
                                <td className="px-2 py-2 text-right">
                                  <input
                                    type="number" step="0.1" min="0" value={c.maxValue} placeholder="auto"
                                    title={getIncorporationBound(effectiveStandard, ing)?.source}
                                    onChange={(e) =>
                                      setConstraints((prev) => ({
                                        ...prev,
                                        [ing.code]: { ...c, maxValue: e.target.value },
                                      }))
                                    }
                                    className="w-16 rounded-lg border border-slate-300 px-1.5 py-1 text-right tabular-nums"
                                  />
                                </td>
                                <td className="px-2 py-2 text-end font-bold tabular-nums text-brand-800">
                                  {qty > 0 ? `${formatNum(qty, 2, locale)} ${unitKg(locale)}` : "—"}
                                </td>
                                <td className="px-2 py-2 text-end font-bold tabular-nums text-brand-800">
                                  {qty > 0 && evaluation.totalAsFedKg > 0
                                    ? `${formatNum((qty / evaluation.totalAsFedKg) * 100, 1, locale)}%`
                                    : ""}
                                </td>
                                {effectiveStandard === "INRA" ? (
                                  <>
                                    <td className="bg-emerald-50/40 px-2 py-2 text-end tabular-nums">{ing.ufl.toFixed(2)}</td>
                                    <td className="bg-emerald-50/40 px-2 py-2 text-end tabular-nums">{ing.ufv.toFixed(2)}</td>
                                    <td className="bg-emerald-50/40 px-2 py-2 text-end tabular-nums">{ing.pdinG}</td>
                                    <td className="bg-emerald-50/40 px-2 py-2 text-end tabular-nums">{ing.pdieG}</td>
                                    <td className="bg-emerald-50/40 px-2 py-2 text-end tabular-nums">{ing.crudeFiberPct}%</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.ndfPct}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.adfPct}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.starchPct}%</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.caG}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.pG}</td>
                                    {(() => {
                                      const baca = computeBacaMeq(ing);
                                      return (
                                        <td
                                          className={`bg-sky-50/40 px-2 py-2 text-end font-bold tabular-nums ${
                                            baca > 0 ? "text-emerald-700" : baca < 0 ? "text-rose-700" : "text-slate-500"
                                          }`}
                                        >
                                          {baca > 0 ? `+${baca}` : baca}
                                        </td>
                                      );
                                    })()}
                                  </>
                                ) : (
                                  <>
                                    <td className="bg-amber-50/40 px-2 py-2 text-end tabular-nums">{ing.fednaEnlMcal.toFixed(2)}</td>
                                    <td className="bg-amber-50/40 px-2 py-2 text-end tabular-nums">{ing.fednaEmMcal.toFixed(2)}</td>
                                    <td className="bg-amber-50/40 px-2 py-2 text-end tabular-nums">{ing.fednaPbG}</td>
                                    <td className="bg-amber-50/40 px-2 py-2 text-end tabular-nums">{ing.fednaPdiaG}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.ndfPct}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.adfPct}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.starchPct}%</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.caG}</td>
                                    <td className="px-2 py-2 text-end tabular-nums">{ing.pG}</td>
                                    {(() => {
                                      const baca = computeBacaMeq(ing);
                                      return (
                                        <td
                                          className={`bg-sky-50/40 px-2 py-2 text-end font-bold tabular-nums ${
                                            baca > 0 ? "text-emerald-700" : baca < 0 ? "text-rose-700" : "text-slate-500"
                                          }`}
                                        >
                                          {baca > 0 ? `+${baca}` : baca}
                                        </td>
                                      );
                                    })()}
                                  </>
                                )}
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t-2 border-slate-300 bg-slate-100/90 font-bold text-slate-900">
                      <tr>
                        <td className="sticky start-0 z-10 bg-slate-100 px-3 py-2.5">
                          <div className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                            {locale === "ar"
                              ? "مجموع العليقة"
                              : locale === "es"
                                ? "TOTAL RACIÓN"
                                : "TOTAL RATION"}
                          </div>
                          <div className="text-[10px] font-medium text-slate-500">
                            {formatNum(evaluation.totalDmKg, 2, locale)} kg MS
                          </div>
                        </td>
                        <td className="hidden px-2 py-2.5 text-right tabular-nums text-slate-700 sm:table-cell">
                          {evaluation.totalAsFedKg > 0
                            ? `${formatNum((evaluation.totalDmKg / evaluation.totalAsFedKg) * 100, 1, locale)}%`
                            : "—"}
                        </td>
                        <td className="px-2 py-2.5 text-end tabular-nums text-slate-700">
                          {formatDA(evaluation.costPerHeadDay, 0, locale)}
                        </td>
                        {mode === "manual" ? (
                          <>
                            <td className="px-3 py-2.5 text-end tabular-nums text-brand-800">
                              {formatNum(evaluation.totalAsFedKg, 2, locale)} {unitKg(locale)}
                            </td>
                            <td className="px-2 py-2.5 text-end tabular-nums text-slate-800">
                              {formatNum(evaluation.totalDmKg, 2, locale)}
                            </td>
                            <td className="hidden px-3 py-2.5 text-end tabular-nums text-slate-800 sm:table-cell">
                              {formatDA(evaluation.costPerHeadDay, 1, locale)}
                            </td>
                            <td
                              className={`bg-sky-50 px-2 py-2.5 text-end font-extrabold tabular-nums ${
                                evaluation.dcadMeqKgDm > 0
                                  ? "text-emerald-700"
                                  : evaluation.dcadMeqKgDm < 0
                                    ? "text-rose-700"
                                    : "text-slate-600"
                              }`}
                            >
                              {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-2 py-2.5 text-center text-slate-400">—</td>
                            <td className="px-2 py-2.5 text-end text-slate-400">—</td>
                            <td className="px-2 py-2.5 text-end text-slate-400">—</td>
                            <td className="px-2 py-2.5 text-end font-extrabold tabular-nums text-brand-800">
                              {formatNum(evaluation.totalAsFedKg, 2, locale)} {unitKg(locale)}
                            </td>
                            <td className="px-2 py-2.5 text-end font-extrabold tabular-nums text-brand-800">
                              {evaluation.totalAsFedKg > 0 ? `${formatNum(100, 1, locale)}%` : "0%"}
                            </td>
                            {effectiveStandard === "INRA" ? (
                              <>
                                <td className="bg-emerald-50 px-2 py-2.5 text-end tabular-nums text-emerald-950">
                                  {rationEnergyTotals.ufl.toFixed(2)}
                                </td>
                                <td className="bg-emerald-50 px-2 py-2.5 text-end tabular-nums text-emerald-950">
                                  {rationEnergyTotals.ufv.toFixed(2)}
                                </td>
                                <td className="bg-emerald-50 px-2 py-2.5 text-end tabular-nums text-emerald-950">
                                  {formatNum(evaluation.proteinPrimarySupplyG, 0, locale)}
                                </td>
                                <td className="bg-emerald-50 px-2 py-2.5 text-end tabular-nums text-emerald-950">
                                  {formatNum(evaluation.proteinSecondarySupplyG, 0, locale)}
                                </td>
                                <td className="bg-emerald-50 px-2 py-2.5 text-end tabular-nums text-emerald-950">
                                  {formatNum(evaluation.cbPctDm, 1, locale)}%
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.ndfPctDm, 1, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.adfPctDm, 1, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.starchPctDm, 1, locale)}%
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.caSupplyG, 1, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.pSupplyG, 1, locale)}
                                </td>
                                <td
                                  className={`bg-sky-50 px-2 py-2.5 text-end font-extrabold tabular-nums ${
                                    evaluation.dcadMeqKgDm > 0
                                      ? "text-emerald-700"
                                      : evaluation.dcadMeqKgDm < 0
                                        ? "text-rose-700"
                                        : "text-slate-600"
                                  }`}
                                >
                                  {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="bg-amber-50 px-2 py-2.5 text-end tabular-nums text-amber-950">
                                  {rationEnergyTotals.enl.toFixed(2)}
                                </td>
                                <td className="bg-amber-50 px-2 py-2.5 text-end tabular-nums text-amber-950">
                                  {rationEnergyTotals.em.toFixed(2)}
                                </td>
                                <td className="bg-amber-50 px-2 py-2.5 text-end tabular-nums text-amber-950">
                                  {formatNum(evaluation.proteinPrimarySupplyG, 0, locale)}
                                </td>
                                <td className="bg-amber-50 px-2 py-2.5 text-end tabular-nums text-amber-950">
                                  {formatNum(evaluation.proteinSecondarySupplyG, 0, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.ndfPctDm, 1, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.adfPctDm, 1, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.starchPctDm, 1, locale)}%
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.caSupplyG, 1, locale)}
                                </td>
                                <td className="px-2 py-2.5 text-end tabular-nums">
                                  {formatNum(evaluation.pSupplyG, 1, locale)}
                                </td>
                                <td
                                  className={`bg-sky-50 px-2 py-2.5 text-end font-extrabold tabular-nums ${
                                    evaluation.dcadMeqKgDm > 0
                                      ? "text-emerald-700"
                                      : evaluation.dcadMeqKgDm < 0
                                        ? "text-rose-700"
                                        : "text-slate-600"
                                  }`}
                                >
                                  {evaluation.dcadMeqKgDm > 0 ? `+${evaluation.dcadMeqKgDm}` : evaluation.dcadMeqKgDm}
                                </td>
                              </>
                            )}
                          </>
                        )}
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Bandeau d'incitation PRO sur les ingrédients masqués */}
                {isFree && lockedIngredientsCount > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200 bg-amber-50 px-4 py-3 text-xs">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        <strong>{lockedIngredientsCount}</strong> {t.lockedIngredientsMsg} <strong>PRO</strong>.
                      </span>
                    </div>
                    <button
                      onClick={() => setShowUpgradeModal(true)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                    >
                      {t.unlockAll}
                    </button>
                  </div>
                )}
              </div>
            </section>

            <aside className={mode === "optimize" ? "grid gap-4 lg:col-span-12 lg:grid-cols-2" : "space-y-4 lg:col-span-4"}>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    {t.coverageTitle} {requirements.standard}
                  </h2>
                  <span className="text-[11px] font-medium text-slate-500">
                    {effectiveProfile.headCount} {t.heads}
                  </span>
                </div>
                <div className="space-y-3">
                  <CoverageGauge
                    label={requirements.energyUnit}
                    pct={evaluation.coveragePct[requirements.energyUnit]}
                    detail={`${evaluation.energySupply} / ${requirements.energyNeed}`}
                  />
                  <CoverageGauge
                    label={requirements.proteinPrimaryLabel}
                    pct={evaluation.coveragePct[requirements.proteinPrimaryLabel]}
                    detail={`${evaluation.proteinPrimarySupplyG} / ${requirements.proteinPrimaryNeedG} g`}
                  />
                  <CoverageGauge
                    label={requirements.proteinSecondaryLabel}
                    pct={evaluation.coveragePct[requirements.proteinSecondaryLabel]}
                    detail={`${evaluation.proteinSecondarySupplyG} / ${requirements.proteinSecondaryNeedG} g`}
                  />
                  <CoverageGauge
                    label="Calcium (Ca)"
                    pct={evaluation.coveragePct.Ca}
                    detail={`${evaluation.caSupplyG} / ${requirements.caNeedG} g`}
                  />
                  <CoverageGauge
                    label="Phosphore (P)"
                    pct={evaluation.coveragePct.P}
                    detail={`${evaluation.pSupplyG} / ${requirements.pNeedG} g`}
                  />
                  <CoverageGauge
                    label={`${t.intakeCap} (${requirements.intakeUnit})`}
                    pct={evaluation.coveragePct[requirements.intakeUnit]}
                    detail={`${evaluation.intakeEffective} / ${requirements.maxIntake}`}
                    isLimit
                  />
                  {(() => {
                    const bacaNorm = getBacaNorm(effectiveProfile);
                    const bacaEval = evaluateBacaCoverage(evaluation.dcadMeqKgDm, bacaNorm);
                    const fmtS = (v: number) => (v > 0 ? `+${v}` : String(v));
                    return (
                      <CoverageGauge
                        label="BACA (mEq/kg MS)"
                        pct={bacaEval.pct}
                        detail={`${fmtS(evaluation.dcadMeqKgDm)} / ${fmtS(bacaNorm.target)} (${fmtS(bacaNorm.min)} à ${fmtS(bacaNorm.max)})`}
                        overrideStatus={bacaEval.status}
                      />
                    );
                  })()}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] tabular-nums text-slate-600">
                  <span>NDF fourrager (cible ≥ {requirements.minForageNdfPctDm ?? 19}%)</span>
                  <span className={`text-end font-bold ${(evaluation.forageNdfPctDm ?? 20) < (requirements.minForageNdfPctDm ?? 19) ? "text-amber-700" : "text-slate-800"}`}>
                    {formatNum(evaluation.forageNdfPctDm ?? 0, 1, locale)}% MS
                  </span>
                  <span>MG / Lipides EE (max {requirements.maxEePctDm ?? 5.5}%)</span>
                  <span className={`text-end font-bold ${evaluation.eePctDm > (requirements.maxEePctDm ?? 5.5) ? "text-red-700" : "text-slate-800"}`}>
                    {formatNum(evaluation.eePctDm, 1, locale)}% MS
                  </span>
                  {effectiveStandard === "INRA" && (
                    <>
                      <span>BPR / ΔdMO INRA 2018</span>
                      <span className="text-end font-bold text-slate-800">
                        {(evaluation.bprGPerKgDm ?? 0) > 0 ? `+${evaluation.bprGPerKgDm}` : evaluation.bprGPerKgDm ?? 0} g · Δ {(evaluation.deltaDmoTotalPct ?? 0) > 0 ? `+${evaluation.deltaDmoTotalPct}` : evaluation.deltaDmoTotalPct ?? 0}%
                      </span>
                    </>
                  )}
                  {effectiveProfile.species === "dairy_cattle" && (evaluation.lysDiPctPdie ?? 0) > 0 && (
                    <>
                      <span>LysDI / MetDI (% PDIE)</span>
                      <span className="text-end font-bold text-slate-800">
                        {formatNum(evaluation.lysDiPctPdie ?? 0, 1, locale)}% / {formatNum(evaluation.metDiPctPdie ?? 0, 1, locale)}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              <AlertBanner alerts={evaluation.alerts} locale={locale} />

              <AdicalesAdvisor
                profile={effectiveProfile}
                requirements={requirements}
                evaluation={evaluation}
                locale={locale}
                onApplyCarbCa={
                  !isFree
                    ? (extraKg) => {
                        setQuantities((prev) => ({
                          ...prev,
                          CARB_CA: Math.round(((prev.CARB_CA ?? 0) + extraKg) * 100) / 100,
                        }));
                        flash(`+${Math.round(extraKg * 1000)} g de Carbonate de Calcium Adicales ajoutés.`);
                      }
                    : undefined
                }
              />

              <a
                href={getTabHref("report")}
                onClick={(e) => {
                  if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    navigateTab("report");
                  }
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-slate-800"
              >
                <FileText className="h-4 w-4" />
                {isFree ? t.btnPreviewPdfTest : t.btnGeneratePdf}
              </a>
            </aside>

            {/* Graphiques coût & ratio fourrages/concentrés */}
            <div className="lg:col-span-12">
              <RationCharts evaluation={evaluation} locale={locale} />
            </div>

            {/* Mes rations enregistrées (accès direct) */}
            <div className="lg:col-span-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {locale === "ar"
                      ? `علائقي المحفوظة (${history.length})`
                      : locale === "es"
                        ? `Mis raciones guardadas (${history.length})`
                        : locale === "en"
                          ? `My saved rations (${history.length})`
                          : `Mes rations enregistrées (${history.length})`}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {locale === "ar"
                      ? "احفظ أي عليقة باسم تختاره للرجوع إليها لاحقاً"
                      : locale === "es"
                        ? "Guarde cualquier ración con su propio nombre para consultarla luego"
                        : locale === "en"
                          ? "Save any ration with a custom name to reload it anytime"
                          : "Enregistrez vos rations sous le nom de votre choix pour les consulter plus tard"}
                  </span>
                </div>

                {history.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700">
                    {locale === "ar"
                      ? "لا توجد علائق محفوظة بعد. اكتب اسماً أعلى الجدول ثم اضغط «حفظ»."
                      : locale === "es"
                        ? "Aún no hay raciones guardadas. Escriba un nombre arriba y pulse «Guardar»."
                        : locale === "en"
                          ? "No saved rations yet. Type a name above the table and click Save."
                          : "Aucune ration enregistrée. Saisissez un nom au-dessus du tableau puis cliquez « Enregistrer »."}
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {history.map((snap) => (
                      <div
                        key={snap.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/70"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">{snap.name}</span>
                            <span className="shrink-0 rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-800">
                              {snap.standard}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {snap.savedAt} · {formatDA(snap.costPerHeadDay, 2, locale)} /{" "}
                            {locale === "ar" ? "رأس" : "t."}
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleLoadFromHistory(snap)}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-brand-800"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {locale === "ar" ? "تحميل" : locale === "es" ? "Cargar" : locale === "en" ? "Load" : "Charger"}
                          </button>
                          <button
                            onClick={() => {
                              const nextName = window.prompt(
                                locale === "ar" ? "الاسم الجديد:" : "Nouveau nom :",
                                snap.name
                              );
                              if (nextName && nextName.trim()) {
                                setHistory((prev) =>
                                  prev.map((h) => (h.id === snap.id ? { ...h, name: nextName.trim() } : h))
                                );
                              }
                            }}
                            className="rounded-lg border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                            title="Renommer"
                          >
                            <Edit3 className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteFromHistory(snap.id)}
                            className="rounded-lg border border-slate-300 bg-white p-1 text-slate-500 hover:border-red-300 hover:text-red-600 dark:border-slate-600 dark:bg-slate-900"
                            title="Supprimer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ONGLET 2 : CONFIG & LOT */}
        {tab === "animal" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="space-y-5 lg:col-span-7">
              {/* Carte Mon Abonnement (dates début / fin visibles par l'utilisateur) */}
              {(() => {
                const currentClient = clients.find((c) => c.email === authUser?.email) || clients[0];
                const startedLabel = authUser?.started_at
                  ? new Date(authUser.started_at).toLocaleDateString("fr-DZ")
                  : currentClient?.startedAt || "—";
                const expiresLabel = authUser?.expires_at
                  ? new Date(authUser.expires_at).toLocaleDateString("fr-DZ")
                  : currentClient?.expiresAt || (isFree ? "—" : "—");
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <div className="font-extrabold text-slate-900 dark:text-white">
                        {locale === "ar"
                          ? "اشتراكك الحالي"
                          : locale === "en"
                            ? "My subscription"
                            : "Mon abonnement"}
                        <span
                          className={`ms-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isFree
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {isFree ? t.badgeFree : isDev ? t.badgeSuperAdmin : t.badgePro}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <span>
                          {locale === "ar" ? "تاريخ البداية:" : locale === "en" ? "Start date:" : "Début :"}{" "}
                          <strong className="tabular-nums text-slate-900 dark:text-white">{startedLabel}</strong>
                        </span>
                        <span>
                          {locale === "ar" ? "تاريخ الانتهاء:" : locale === "en" ? "End date:" : "Fin :"}{" "}
                          <strong className="tabular-nums text-slate-900 dark:text-white">{expiresLabel}</strong>
                        </span>
                      </div>
                    </div>
                    {isFree && (
                      <button
                        onClick={() => setShowUpgradeModal(true)}
                        className="rounded-lg bg-[#77bc1f] px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:opacity-90"
                      >
                        {t.upgradeBtn}
                      </button>
                    )}
                  </div>
                );
              })()}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-sm font-bold text-slate-900">
                  {t.configStdTitle}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchStandard("INRA")}
                    className={`rounded-xl border-2 p-3.5 text-start transition ${
                      effectiveStandard === "INRA"
                        ? "border-brand-700 bg-brand-50/70"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">INRA (France)</span>
                      {effectiveStandard === "INRA" && (
                        <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[10px] font-bold text-white">
                          {t.active}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">{t.inraDesc}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => (isFree ? setShowUpgradeModal(true) : handleSwitchStandard("FEDNA"))}
                    className={`rounded-xl border-2 p-3.5 text-start transition ${
                      effectiveStandard === "FEDNA"
                        ? "border-brand-700 bg-brand-50/70"
                        : isFree
                          ? "border-dashed border-amber-300 bg-amber-50/40"
                          : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">FEDNA (Espagne)</span>
                      {isFree ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Lock className="h-3 w-3" /> PRO
                        </span>
                      ) : (
                        effectiveStandard === "FEDNA" && (
                          <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[10px] font-bold text-white">
                            {t.active}
                          </span>
                        )
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">{t.fednaDesc}</p>
                  </button>
                </div>
              </div>

              {/* Sélecteur de monnaie / devise (détection auto IP : DZ → DZD, Europe/hors DZ → EUR) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {locale === "ar"
                        ? "العملة المستخدمة في الحسابات"
                        : locale === "es"
                          ? "Moneda de formulación"
                          : locale === "en"
                            ? "Formulation currency"
                            : "Monnaie / Devise de formulation"}
                    </h2>
                  </div>
                  <select
                    value={currency}
                    onChange={(e) => {
                      const next = e.target.value as DisplayCurrency;
                      setCurrency(next);
                      setDisplayCurrency(next);
                      try {
                        localStorage.setItem("nutrirum_currency", next);
                        localStorage.setItem("nutrirum_currency_manual", "1");
                      } catch {
                        // ignore
                      }
                      flash(
                        locale === "ar"
                          ? `تم تغيير العملة إلى ${next}`
                          : locale === "es"
                            ? `Moneda cambiada a ${next}`
                            : locale === "en"
                              ? `Currency updated to ${next}`
                              : `Devise enregistrée : ${next}`
                      );
                    }}
                    className="rounded-xl border border-brand-300 bg-brand-50/40 px-3 py-2 text-xs font-bold text-slate-900 focus:border-brand-600 focus:outline-none"
                  >
                    {CURRENCY_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">{t.animalProfileTitle}</h2>
                  {isFree && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                      <Lock className="h-3 w-3" /> {t.limitedFreeMode}
                    </span>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-slate-700">
                    {t.labelCompany} {isFree && <span className="text-amber-600">· PRO</span>}
                    <input
                      disabled={isFree}
                      value={isFree ? "" : companyName}
                      placeholder={isFree ? t.reservedPro : t.companyPlaceholder}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    {t.labelFarm}
                    <input
                      value={profile.farmName}
                      onChange={(e) => setProfile({ ...profile, farmName: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    {t.labelSpecies} {isFree && <span className="text-amber-600">· {t.dairyOnlyFree}</span>}
                    <select
                      disabled={isFree}
                      value={effectiveProfile.species}
                      onChange={(e) => {
                        const nextSpecies = e.target.value as Species;
                        if (nextSpecies === "dairy_cattle") {
                          setProfile({
                            ...profile,
                            species: nextSpecies,
                            liveWeightKg: 650,
                            milkYieldL: 28,
                            fatGL: 38,
                            proteinGL: 32,
                            lactationStage: "mid",
                            targetAdgG: 0,
                          });
                        } else if (nextSpecies === "beef_cattle") {
                          const def = ANIMAL_CATEGORY_DEFAULTS.young_bull;
                          setProfile({
                            ...profile,
                            species: nextSpecies,
                            animalCategory: "young_bull",
                            liveWeightKg: def.defaultWeightKg,
                            milkYieldL: 0,
                            targetAdgG: def.defaultAdgG,
                          });
                        } else if (nextSpecies === "sheep") {
                          const def = ANIMAL_CATEGORY_DEFAULTS.lamb;
                          setProfile({
                            ...profile,
                            species: nextSpecies,
                            animalCategory: "lamb",
                            liveWeightKg: def.defaultWeightKg,
                            milkYieldL: 0,
                            targetAdgG: def.defaultAdgG,
                          });
                        } else {
                          setProfile({
                            ...profile,
                            species: nextSpecies,
                            animalCategory: undefined,
                            liveWeightKg: 55,
                            milkYieldL: 2.5,
                            fatGL: 35,
                            proteinGL: 31,
                            milkPriceDzdL: 120,
                            targetAdgG: 0,
                          });
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100"
                    >
                      <option value="dairy_cattle">{t.speciesDairy}</option>
                      <option value="beef_cattle">{t.speciesBeef} (PRO)</option>
                      <option value="sheep">{t.speciesSheep} (PRO)</option>
                      <option value="goat">{t.speciesGoat} (PRO)</option>
                    </select>
                  </label>
                  {effectiveProfile.species === "dairy_cattle" && (
                    <label className="text-xs font-semibold text-slate-700">
                      {t.labelDairyBreed}
                      <select
                        value={profile.dairyBreed ?? "prim_holstein"}
                        onChange={(e) => {
                          const nextBreed = e.target.value as DairyBreed;
                          if (nextBreed === "custom") {
                            setProfile({ ...profile, dairyBreed: "custom" });
                            return;
                          }
                          const preset = DAIRY_BREED_PRESETS[nextBreed];
                          setProfile({
                            ...profile,
                            dairyBreed: nextBreed,
                            liveWeightKg: preset.liveWeightKg,
                            milkYieldL: preset.milkYieldL,
                            fatGL: preset.fatGL,
                            proteinGL: preset.proteinGL,
                            lactationStage: preset.lactationStage,
                            activityFactor: preset.activityFactor,
                            parityMultiparous: preset.parityMultiparous,
                            bodyConditionScore: preset.bodyConditionScore,
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-brand-300 bg-brand-50/40 px-3 py-2 font-semibold text-slate-900 focus:border-brand-600 focus:outline-none"
                      >
                        <option value="custom">{t.breedCustom}</option>
                        <option value="prim_holstein">{t.breedHolstein}</option>
                        <option value="montbeliarde">{t.breedMontbeliarde}</option>
                        <option value="normande">{t.breedNormande}</option>
                        <option value="fleckvieh">{t.breedFleckvieh}</option>
                        <option value="brune_des_alpes">{t.breedBrownSwiss}</option>
                        <option value="jersiaise">{t.breedJersey}</option>
                        <option value="locale_amelioree">{t.breedLocalImproved}</option>
                      </select>
                    </label>
                  )}
                  {!isFree && (effectiveProfile.species === "beef_cattle" || effectiveProfile.species === "sheep") && (
                    <label className="text-xs font-semibold text-slate-700">
                      {t.labelAnimalCategory}
                      <select
                        value={
                          effectiveProfile.species === "beef_cattle"
                            ? (profile.animalCategory && ANIMAL_CATEGORY_DEFAULTS[profile.animalCategory]?.species === "beef_cattle"
                                ? profile.animalCategory
                                : "young_bull")
                            : (profile.animalCategory && ANIMAL_CATEGORY_DEFAULTS[profile.animalCategory]?.species === "sheep"
                                ? profile.animalCategory
                                : "lamb")
                        }
                        onChange={(e) => {
                          const nextCat = e.target.value as AnimalCategory;
                          const def = ANIMAL_CATEGORY_DEFAULTS[nextCat];
                          setProfile({
                            ...profile,
                            animalCategory: nextCat,
                            liveWeightKg: def.defaultWeightKg,
                            targetAdgG: def.defaultAdgG,
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-brand-300 bg-brand-50/40 px-3 py-2 font-semibold text-slate-900 focus:border-brand-600 focus:outline-none"
                      >
                        {effectiveProfile.species === "beef_cattle" ? (
                          <>
                            <option value="young_bull">{t.catYoungBull}</option>
                            <option value="bull">{t.catBull}</option>
                            <option value="steer">{t.catSteer}</option>
                            <option value="cull_cow">{t.catCullCow}</option>
                          </>
                        ) : (
                          <>
                            <option value="lamb">{t.catLamb}</option>
                            <option value="ram">{t.catRam}</option>
                            <option value="cull_ewe">{t.catCullEwe}</option>
                          </>
                        )}
                      </select>
                    </label>
                  )}
                  {!isFree &&
                    effectiveProfile.species === "beef_cattle" &&
                    (!profile.animalCategory ||
                      ANIMAL_CATEGORY_DEFAULTS[profile.animalCategory]?.species !== "beef_cattle" ||
                      profile.animalCategory === "young_bull") && (
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelYoungBullType}
                        <select
                          value={profile.youngBullType ?? "dairy_cross"}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              youngBullType: e.target.value as YoungBullType,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-brand-300 bg-brand-50/40 px-3 py-2 font-semibold text-slate-900 focus:border-brand-600 focus:outline-none"
                        >
                          <option value="dairy_cross">{t.ybDairyCross}</option>
                          <option value="dairy">{t.ybDairy}</option>
                          <option value="beef_ref">{t.ybBeefRef}</option>
                          <option value="beef_limited">{t.ybBeefLimited}</option>
                          <option value="beef_high">{t.ybBeefHigh}</option>
                        </select>
                      </label>
                    )}
                  <label className="text-xs font-semibold text-slate-700">
                    {t.labelHeadCount} {isFree && <span className="text-amber-600">· {t.maxHeadsFree}</span>}
                    <input
                      type="number"
                      min={1}
                      max={isFree ? FREE_MAX_HEAD_COUNT : undefined}
                      value={effectiveProfile.headCount}
                      onChange={(e) => {
                        const raw = Math.max(1, Number(e.target.value));
                        setProfile({
                          ...profile,
                          headCount: isFree ? Math.min(FREE_MAX_HEAD_COUNT, raw) : raw,
                        });
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    {t.labelWeight}
                    <input
                      type="number" min={20}
                      value={profile.liveWeightKg}
                      onChange={(e) => setProfile({ ...profile, liveWeightKg: Math.max(20, Number(e.target.value)) })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                    />
                  </label>
                  {!isFree && (effectiveProfile.species === "beef_cattle" || effectiveProfile.species === "sheep") && (
                    <label className="text-xs font-semibold text-slate-700">
                      {t.labelAdg}
                      <input
                        type="number"
                        step="50"
                        min={0}
                        max={effectiveProfile.species === "sheep" ? 600 : 2500}
                        value={profile.targetAdgG}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            targetAdgG: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                      />
                    </label>
                  )}
                  {effectiveProfile.species === "dairy_cattle" && (
                    <>
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelMilk}
                        <input
                          type="number" step="0.5" min={0}
                          value={profile.milkYieldL}
                          onChange={(e) => setProfile({ ...profile, milkYieldL: Math.max(0, Number(e.target.value)) })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        {locale === "ar" ? `سعر بيع الحليب (${unitDA(locale)}/${unitL(locale)})` : `Prix de vente du lait (${unitDA(locale)}/${unitL(locale)})`}
                        <input
                          type="number" step="1" min={0}
                          value={profile.milkPriceDzdL ?? 90}
                          onChange={(e) => setProfile({ ...profile, milkPriceDzdL: Math.max(0, Number(e.target.value)) })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        TB (g/L) {isFree && <span className="text-amber-600">· PRO</span>}
                        <input
                          disabled={isFree} type="number" step="0.5" value={profile.fatGL}
                          onChange={(e) => setProfile({ ...profile, fatGL: Math.max(0, Number(e.target.value)) })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums disabled:bg-slate-100"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        TP (g/L) {isFree && <span className="text-amber-600">· PRO</span>}
                        <input
                          disabled={isFree} type="number" step="0.5" value={profile.proteinGL}
                          onChange={(e) => setProfile({ ...profile, proteinGL: Math.max(0, Number(e.target.value)) })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums disabled:bg-slate-100"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelStage} {isFree && <span className="text-amber-600">· PRO</span>}
                        <select
                          disabled={isFree} value={profile.lactationStage}
                          onChange={(e) => setProfile({ ...profile, lactationStage: e.target.value as LactationStage })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100"
                        >
                          <option value="early">{t.stageEarly}</option>
                          <option value="mid">{t.stageMid}</option>
                          <option value="late">{t.stageLate}</option>
                          <option value="dry">{t.stageDry}</option>
                        </select>
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelParity} {isFree && <span className="text-amber-600">· PRO</span>}
                        <select
                          disabled={isFree}
                          value={profile.parityMultiparous ? "multi" : "primi"}
                          onChange={(e) =>
                            setProfile({ ...profile, parityMultiparous: e.target.value === "multi" })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100"
                        >
                          <option value="multi">{t.parityMulti}</option>
                          <option value="primi">{t.parityPrimi}</option>
                        </select>
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelBcs} {isFree && <span className="text-amber-600">· PRO</span>}
                        <input
                          disabled={isFree}
                          type="number"
                          step="0.25"
                          min={0}
                          max={5}
                          value={profile.bodyConditionScore ?? 2.5}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              bodyConditionScore: Math.min(5, Math.max(0, Number(e.target.value))),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums disabled:bg-slate-100"
                        />
                      </label>
                    </>
                  )}
                  {!isFree && effectiveProfile.species === "goat" && (
                    <>
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelMilk}
                        <input
                          type="number"
                          step="0.2"
                          min={0}
                          value={profile.milkYieldL}
                          onChange={(e) =>
                            setProfile({ ...profile, milkYieldL: Math.max(0, Number(e.target.value)) })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        {locale === "ar" ? `سعر بيع الحليب (${unitDA(locale)}/${unitL(locale)})` : `Prix de vente du lait (${unitDA(locale)}/${unitL(locale)})`}
                        <input
                          type="number"
                          step="1"
                          min={0}
                          value={profile.milkPriceDzdL ?? 120}
                          onChange={(e) =>
                            setProfile({ ...profile, milkPriceDzdL: Math.max(0, Number(e.target.value)) })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        TB (g/L)
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          value={profile.fatGL}
                          onChange={(e) =>
                            setProfile({ ...profile, fatGL: Math.max(0, Number(e.target.value)) })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-700">
                        TP (g/L)
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          value={profile.proteinGL}
                          onChange={(e) =>
                            setProfile({ ...profile, proteinGL: Math.max(0, Number(e.target.value)) })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                    </>
                  )}
                  {!isFree &&
                    effectiveProfile.species === "beef_cattle" &&
                    profile.animalCategory === "cull_cow" && (
                      <label className="text-xs font-semibold text-slate-700">
                        {t.labelBcs}
                        <input
                          type="number"
                          step="0.25"
                          min={0}
                          max={5}
                          value={profile.bodyConditionScore ?? 2.5}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              bodyConditionScore: Math.min(5, Math.max(0, Number(e.target.value))),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal tabular-nums"
                        />
                      </label>
                    )}
                  <label className="text-xs font-semibold text-slate-700">
                    {t.labelHousing} {isFree && <span className="text-amber-600">· PRO</span>}
                    <select
                      disabled={isFree} value={String(profile.activityFactor)}
                      onChange={(e) => setProfile({ ...profile, activityFactor: parseFloat(e.target.value) })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100"
                    >
                      <option value="1">{t.housingTied}</option>
                      <option value="1.1">{t.housingFree}</option>
                      <option value="1.2">{t.housingPasture}</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    {locale === "ar"
                      ? "المناخ / الإجهاد الحراري (THI)"
                      : locale === "es"
                        ? "Clima / Estrés térmico (THI)"
                        : locale === "en"
                          ? "Climate / Heat stress (THI)"
                          : "Climat / Stress thermique (THI)"}
                    <select
                      disabled={isFree}
                      value={profile.climateMode ?? "normal"}
                      onChange={(e) => setProfile({ ...profile, climateMode: e.target.value as ClimateMode })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal disabled:bg-slate-100"
                    >
                      <option value="normal">
                        {locale === "ar" ? "عادي (< 26 °C)" : locale === "es" ? "Normal (< 26 °C)" : locale === "en" ? "Normal (< 26 °C)" : "Normal (< 26 °C)"}
                      </option>
                      <option value="heat_moderate">
                        {locale === "ar" ? "حرارة متوسطة 26–32 °C (CI -8%, BACA +320)" : locale === "es" ? "Calor moderado 26–32 °C (CI -8%, BACA +320)" : locale === "en" ? "Moderate heat 26–32 °C (DMI -8%, DCAD +320)" : "Chaleur modérée 26–32 °C (CI -8%, BACA +320)"}
                      </option>
                      <option value="heat_severe">
                        {locale === "ar" ? "حرارة شديدة > 32 °C (CI -15%, BACA +360)" : locale === "es" ? "Calor severo > 32 °C (CI -15%, BACA +360)" : locale === "en" ? "Severe heat > 32 °C (DMI -15%, DCAD +360)" : "Forte chaleur > 32 °C (CI -15%, BACA +360)"}
                      </option>
                    </select>
                  </label>
                  {effectiveStandard === "INRA" && (
                    <label className="sm:col-span-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={profile.useInraInteractions !== false}
                        onChange={(e) => setProfile({ ...profile, useInraInteractions: e.target.checked })}
                        className="h-4 w-4 accent-brand-700"
                      />
                      <span>
                        {locale === "ar"
                          ? "تفعيل التفاعلات الهضمية INRA 2018 (NI × PCO × BPR)"
                          : locale === "es"
                            ? "Activar interacciones digestivas INRA 2018 (NI × PCO × BPR)"
                            : locale === "en"
                              ? "Enable INRA 2018 digestive interactions (NI × PCO × BPR)"
                              : "Interactions digestives INRA 2018 Systali (NI × PCO × BPR)"}
                      </span>
                    </label>
                  )}
                  <div className="sm:col-span-2 rounded-xl border border-brand-200 bg-brand-50/60 px-3.5 py-2.5 text-[11px] text-brand-900">
                    <span className="font-bold">
                      {locale === "ar"
                        ? "السعة القصوى للاستهلاك (CI max): "
                        : locale === "es"
                          ? "Capacidad máx. de ingestión (CI max): "
                          : locale === "en"
                            ? "Max intake capacity (DMI max): "
                            : "Capacité d'ingestion maximale (CI max) : "}
                    </span>
                    <span className="font-extrabold tabular-nums">
                      {formatNum(requirements.maxIntake, 2)} {requirements.intakeUnit}
                    </span>
                    {(requirements.bcsEnergyDelta ?? 0) !== 0 && (
                      <span className="ms-2 text-[10px] font-semibold text-emerald-800">
                        · NEC ({(requirements.bcsEnergyDelta ?? 0) > 0 ? `+${requirements.bcsEnergyDelta}` : requirements.bcsEnergyDelta} {requirements.energyUnit})
                      </span>
                    )}
                    {(requirements.climateIntakeFactor ?? 1) < 1 && (
                      <span className="ms-2 text-[10px] font-semibold text-amber-800">
                        · THI (CI ×{requirements.climateIntakeFactor})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Sélection permanente & liste par défaut des matières premières affichées dans Ration */}
              {!isFree && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        {locale === "ar"
                          ? "المواد الأولية المعروضة في تبويب العليقة"
                          : locale === "es"
                            ? "Materias primas visibles en Ración"
                            : locale === "en"
                              ? "Visible ingredients in Ration tab"
                              : "Matières premières affichées dans Ration"}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {visibleCodes.length} / {ingredients.length}{" "}
                        {locale === "ar"
                          ? "مفعّلة — لا تعرض الكل إلا ما تحتاجه."
                          : locale === "es"
                            ? "activos — muestre solo lo que utiliza."
                            : locale === "en"
                              ? "active — display only what you use."
                              : "actives — n'affichez que les matières premières que vous utilisez."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowIngredientPicker(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {locale === "ar"
                        ? "اختيار المواد"
                        : locale === "es"
                          ? "Elegir ingredientes"
                          : locale === "en"
                            ? "Choose ingredients"
                            : "Choisir les matières premières"}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(
                      [
                        { key: "dairy_cattle", label: t.speciesDairy },
                        { key: "beef_cattle", label: t.speciesBeef },
                        { key: "sheep", label: t.speciesSheep },
                        { key: "goat", label: t.speciesGoat },
                      ] as const
                    ).map((sp) => {
                      const isActive = activeListPreset === sp.key;
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() =>
                            handleApplyPresetCodes(
                              SPECIES_PRESET_VISIBLE_CODES[sp.key],
                              sp.label,
                              sp.key
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                            isActive
                              ? "border-brand-700 bg-brand-700 text-white shadow-sm ring-2 ring-brand-200"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={activeListPreset === "default"}
                      onClick={() =>
                        handleApplyPresetCodes(
                          defaultVisibleCodes,
                          locale === "ar"
                            ? "قائمتي الافتراضية"
                            : locale === "es"
                              ? "Mi lista por defecto"
                              : locale === "en"
                                ? "My default list"
                                : "Ma liste par défaut",
                          "default"
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        activeListPreset === "default"
                          ? "border-amber-500 bg-amber-500 text-white shadow-sm ring-2 ring-amber-200"
                          : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                      }`}
                    >
                      <Star className="h-3 w-3" />
                      {locale === "ar"
                        ? `قائمتي الافتراضية (${defaultVisibleCodes.length})`
                        : locale === "es"
                          ? `Mi lista por defecto (${defaultVisibleCodes.length})`
                          : locale === "en"
                            ? `My default list (${defaultVisibleCodes.length})`
                            : `Ma liste par défaut (${defaultVisibleCodes.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveDefaultVisibleCodes(visibleCodes)}
                      className="rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1.5 text-[11px] font-bold text-brand-800 hover:bg-brand-100"
                    >
                      {locale === "ar"
                        ? "حفظ الحالية كافتراضية"
                        : locale === "es"
                          ? "Guardar actual como defecto"
                          : locale === "en"
                            ? "Save current as default"
                            : "Définir l'actuelle par défaut"}
                    </button>
                  </div>
                  {activeListPreset && (
                    <p className="mt-2.5 rounded-lg bg-brand-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-brand-800">
                      {locale === "ar"
                        ? "القائمة المحددة حاليًا: "
                        : locale === "es"
                          ? "Lista seleccionada: "
                          : locale === "en"
                            ? "Selected list: "
                            : "Liste sélectionnée : "}
                      <span className="font-extrabold">
                        {activeListPreset === "dairy_cattle"
                          ? t.speciesDairy
                          : activeListPreset === "beef_cattle"
                            ? t.speciesBeef
                            : activeListPreset === "sheep"
                              ? t.speciesSheep
                              : activeListPreset === "goat"
                                ? t.speciesGoat
                                : locale === "ar"
                                  ? "قائمتي الافتراضية"
                                  : locale === "es"
                                    ? "Mi lista por defecto"
                                    : locale === "en"
                                      ? "My default list"
                                      : "Ma liste par défaut"}
                      </span>
                      {locale === "ar"
                        ? " — اضغط على «اختيار المواد» لتعديلها."
                        : locale === "es"
                          ? " — pulse «Elegir ingredientes» para personalizarla."
                          : locale === "en"
                            ? " — click “Choose ingredients” to customize it."
                            : " — cliquez sur « Choisir les matières premières » pour la personnaliser."}
                    </p>
                  )}
                </div>
              )}
            </section>

            <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                {t.dailyNeeds} ({requirements.standard})
              </h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-brand-50 p-3">
                  <div className="text-brand-700">{t.energy} ({requirements.energyUnit})</div>
                  <div className="mt-1 text-xl font-extrabold text-brand-900 tabular-nums">
                    {requirements.energyNeed}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-slate-500">{requirements.proteinPrimaryLabel}</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {requirements.proteinPrimaryNeedG} g
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-slate-500">{requirements.proteinSecondaryLabel}</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {requirements.proteinSecondaryNeedG} g
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-slate-500">Ca / P</div>
                  <div className="mt-1 text-base font-extrabold text-slate-900 tabular-nums">
                    {requirements.caNeedG} / {requirements.pNeedG} g
                  </div>
                </div>
                <div className="col-span-2 rounded-xl border border-slate-200 p-3">
                  <div className="text-slate-500">{t.maxIntakeLabel}</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                    {requirements.maxIntake} {requirements.intakeUnit} / jour
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* ONGLET 3 : PRIX EN MASSE */}
        {tab === "ingredients" && (
          <div className="space-y-5">
            {isFree && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-600" />
                  <span>
                    {t.customLockedMsg} <strong>PRO</strong>.
                  </span>
                </div>
                <button
                  onClick={() => setShowUpgradeModal(true)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white"
                >
                  {t.upgradeBtn}
                </button>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {t.bulkPricesTitle.replace(/\(DZD\)|\(DA\)|\(دج\)/g, `(${currency})`)}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t.bulkPricesSub.replace(/\b(DA|DZD)\b/g, unitDA(locale, currency)).replace(/دج/g, unitDA(locale, currency))}
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
                  {(
                    [
                      { id: "kg", label: t.unitKg },
                      { id: "quintal", label: t.unitQuintal },
                      { id: "ton", label: t.unitTon },
                    ] as const
                  ).map((u) => (
                    <button
                      key={u.id}
                      onClick={() => setBulkPriceUnit(u.id)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        bulkPriceUnit === u.id ? "bg-white text-brand-800 shadow-sm" : "text-slate-600"
                      }`}
                    >
                      {u.label.replace(/\b(DA|DZD)\b/g, unitDA(locale, currency)).replace(/دج/g, unitDA(locale, currency))}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 text-start font-semibold">{t.colIngredient}</th>
                      <th className="px-2 py-2.5 text-end font-semibold">{t.colDmPct}</th>
                      <th className="px-2 py-2.5 text-end font-semibold">
                        {effectiveStandard === "FEDNA" ? "ENl" : "UFL"}
                      </th>
                      <th className="px-3 py-2.5 text-end font-semibold">
                        {(bulkPriceUnit === "kg" ? t.unitKg : bulkPriceUnit === "quintal" ? t.unitQuintal : t.unitTon)
                          .replace(/\b(DA|DZD)\b/g, unitDA(locale, currency))
                          .replace(/دج/g, unitDA(locale, currency))}
                      </th>
                      {!isFree && <th className="px-3 py-2.5 text-end font-semibold">{t.colActions}</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleIngredients.map((ing) => (
                      <tr key={ing.id}>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900">
                            {translateIngredientName(ing.code, ing.name, locale)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {translateCategory(ing.category, locale)}
                          </div>
                        </td>
                        <td className="px-2 py-2 text-end tabular-nums">{ing.dmPct}%</td>
                        <td className="px-2 py-2 text-end tabular-nums">
                          {effectiveStandard === "FEDNA" ? ing.fednaEnlMcal.toFixed(2) : ing.ufl.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-end">
                          <input
                            type="number" min="0" step="1"
                            value={displayBulkPrice(ing.priceDzdKg)}
                            onChange={(e) => handleBulkPriceChange(ing.id, e.target.value)}
                            className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-end font-bold tabular-nums"
                          />
                        </td>
                        {!isFree && (
                          <td className="px-3 py-2 text-end">
                            <button
                              onClick={() => handleDuplicateIngredient(ing)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <Copy className="h-3 w-3" />
                              {t.btnDuplicate}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ONGLET TERRAIN : Plan commande Stocks, TMR, Humidité ensilage, Historique */}
        {tab === "field" && (
          <FieldToolsPanel
            profile={effectiveProfile}
            ingredients={visibleIngredients}
            quantities={effectiveQuantities}
            evaluation={evaluation}
            history={history}
            locale={locale}
            onApplyMoistureFix={handleApplyMoistureFix}
            onSaveToHistory={handleSaveToHistory}
            onLoadFromHistory={handleLoadFromHistory}
            onDeleteHistory={handleDeleteFromHistory}
          />
        )}

        {/* ONGLET 4 : ADMIN (Super Admin = gestion complète) / MATIÈRES PREMIÈRES (utilisateurs = lecture seule) */}
        {tab === "admin" && (
          <div className="space-y-6">
            {isDev && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950 px-5 py-3.5 text-white shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#77bc1f] text-slate-950">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                        <span>Espace Développeur — Clients &amp; Activation</span>
                        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#9ee146]">
                          {clients.length} comptes
                        </span>
                        {clients.filter((c) => c.activationRequested).length > 0 && (
                          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                            {clients.filter((c) => c.activationRequested).length} demande(s)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Essai 7 jours, activations PRO, IP/GPS et suivi des formules clients.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenAllRations}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#77bc1f] px-3 py-2 text-xs font-extrabold text-slate-950 hover:opacity-90"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      Toutes les formules
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDevClientsPanel((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
                    >
                      {showDevClientsPanel ? (
                        <>
                          <ChevronUp className="h-4 w-4" />
                          Masquer le tableau
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          Afficher le tableau clients
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {showDevClientsPanel && (
                  <DevClientsPanel
                    clients={clients}
                    onActivateClient={handleActivateClient}
                    onAddDemoClient={handleAddDemoClient}
                    onViewClientRations={handleOpenClientRations}
                    onViewAllRations={handleOpenAllRations}
                    locale={locale}
                  />
                )}
              </div>
            )}
            <AdminNutrientsPanel
              ingredients={isFree && !isDev ? visibleIngredients : ingredients}
              onUpdateIngredient={handleUpdateIngredient}
              onCreateIngredient={!isFree ? handleCreateGlobalIngredient : undefined}
              onDeleteIngredient={!isFree ? handleDeleteGlobalIngredient : undefined}
              onBulkImportIngredients={isDev ? handleBulkImportIngredients : undefined}
              onVerifyAll={handleVerifyAll}
              locale={locale}
              readOnly={!isDev}
              allowAddCustom={!isFree}
            />
          </div>
        )}

        {/* ONGLET 5 : RAPPORT PDF */}
        {tab === "report" && (
          <RationReportView
            profile={effectiveProfile}
            requirements={requirements}
            evaluation={evaluation}
            ingredients={ingredients}
            companyName={isFree ? "" : companyName}
            rationName={rationName}
            isFreeTrial={isFree}
            onRequestUpgrade={() => setShowUpgradeModal(true)}
            locale={locale}
            generatedByEmail={authUser?.email}
          />
        )}
      </main>

      <IngredientPickerModal
        open={showIngredientPicker}
        locale={locale}
        standard={effectiveStandard}
        ingredients={ingredients}
        visibleCodes={visibleCodes}
        onToggleCode={handleToggleVisibleCode}
        onSaveAsDefault={handleSaveDefaultVisibleCodes}
        onClose={() => setShowIngredientPicker(false)}
      />

      <AdminClientRationsModal
        open={rationsModalOpen}
        title={rationsModalTitle}
        subtitle={rationsModalSubtitle}
        loading={rationsModalLoading}
        error={rationsModalError}
        snapshots={rationsModalItems}
        ingredients={ingredients}
        locale={locale}
        onClose={() => setRationsModalOpen(false)}
        onLoadIntoWorkspace={handleLoadAdminSnapshotIntoWorkspace}
      />

      {/* Modal d'activation (IP DZ: Edahabia/CIB/CCP en DA • Hors DZ: PayPal en EUR • Essai 7j) */}
      <ActivationModal
        open={showUpgradeModal}
        locale={locale}
        email={requestEmail}
        authToken={authToken}
        onEmailChange={setRequestEmail}
        onClose={() => setShowUpgradeModal(false)}
        onSubmitRequest={handleRequestActivation}
        onPaymentSuccess={(_provider, _expiresAt) => {
          flash("Paiement confirmé ! Votre abonnement NutriRum PRO est désormais actif.");
          if (IS_PROD_MODE && authToken) {
            loadAuthSession(authToken).catch(() => {});
          }
        }}
      />

      {/* Navigation basse mobile (tient toujours sur 1 seule ligne) */}
      <nav
        className={`no-print fixed bottom-0 left-0 right-0 z-40 grid border-t border-slate-200 bg-white py-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900 lg:hidden ${
          navItems.length >= 6 ? "grid-cols-6" : "grid-cols-5"
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <a
              key={item.id}
              href={getTabHref(item.id)}
              onClick={(e) => {
                if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateTab(item.id);
                }
              }}
              className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-semibold ${
                active ? "text-brand-700" : "text-slate-500"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.shortLabel}
            </a>
          );
        })}
      </nav>
    </div>
  );
}
