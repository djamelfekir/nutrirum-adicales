export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
).replace(/\/$/, "");

export const IS_PROD_MODE = process.env.NEXT_PUBLIC_PROD_MODE === "true";

export interface AuthMeResponse {
  user_id: string;
  email: string;
  full_name: string;
  role: "super_admin" | "admin" | "nutritionist" | "sales_rep" | "farmer";
  tenant_id: string;
  tenant_name: string;
  currency: string;
  plan: "free" | "pro" | "enterprise";
  effective_plan: "free" | "pro" | "enterprise";
  started_at: string | null;
  expires_at: string | null;
  last_login_at: string | null;
  last_login_ip: string | null;
  last_latitude: number | null;
  last_longitude: number | null;
  total_active_seconds: number;
}

export interface ApiTenantRow {
  tenant_id: string;
  company_name: string;
  contact_name: string;
  email: string;
  plan: "free" | "pro" | "enterprise";
  effective_plan: "free" | "pro" | "enterprise";
  started_at: string | null;
  expires_at: string | null;
  last_login_at: string | null;
  last_login_ip: string | null;
  last_latitude: number | null;
  last_longitude: number | null;
  last_location_at: string | null;
  total_active_seconds: number;
  logins_last_30d: number;
  saved_rations_count?: number;
  created_at: string;
}

export interface ApiRationSnapshot {
  id: string;
  tenant_id: string;
  company_name?: string | null;
  user_email?: string | null;
  user_name?: string | null;
  name: string;
  farm_name: string | null;
  standard: "INRA" | "FEDNA";
  mode: "manual" | "optimize";
  head_count: number;
  cost_per_head_day: number;
  cost_per_liter_milk: number | null;
  iofc_per_head_day: number | null;
  total_dm_kg: number;
  total_as_fed_kg: number;
  profile_json: Record<string, unknown>;
  quantities_json: Record<string, number>;
  prices_json?: Record<string, number>;
  requirements_json?: Record<string, unknown>;
  evaluation_json?: Record<string, unknown>;
  latitude?: number | null;
  longitude?: number | null;
  location_at?: string | null;
  created_at: string | null;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `Erreur serveur (${res.status})` }));
    throw new Error(typeof err.detail === "string" ? err.detail : "Erreur API");
  }
  return res.json() as Promise<T>;
}

export async function loginApi(email: string, password: string): Promise<string> {
  const data = await apiRequest<{ access_token: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.access_token;
}

export async function registerApi(payload: {
  company_name: string;
  full_name: string;
  email: string;
  password: string;
  accepted_terms: boolean;
}): Promise<string> {
  const data = await apiRequest<{ access_token: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.access_token;
}

export async function fetchMeApi(token: string): Promise<AuthMeResponse> {
  return apiRequest<AuthMeResponse>("/auth/me", { method: "GET" }, token);
}

export async function heartbeatApi(token: string, seconds = 60): Promise<{ total_active_seconds: number }> {
  return apiRequest("/auth/heartbeat", { method: "POST", body: JSON.stringify({ seconds }) }, token);
}

export async function updateLocationApi(
  token: string,
  latitude: number,
  longitude: number
): Promise<{ saved: boolean }> {
  return apiRequest(
    "/auth/location",
    { method: "POST", body: JSON.stringify({ latitude, longitude }) },
    token
  );
}

export async function adminListTenantsApi(token: string): Promise<ApiTenantRow[]> {
  return apiRequest<ApiTenantRow[]>("/subscriptions/admin/tenants", { method: "GET" }, token);
}

export async function adminActivateTenantApi(
  token: string,
  payload: {
    tenant_id: string;
    plan: "free" | "pro" | "enterprise";
    duration_days: number;
    is_trial: boolean;
    send_email: boolean;
  }
): Promise<{
  tenant_id: string;
  plan: string;
  is_trial: boolean;
  duration_days: number;
  started_at: string | null;
  expires_at: string | null;
  email_queued: boolean;
}> {
  return apiRequest(
    "/subscriptions/admin/activate-tenant",
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export type PaymentPlanId = "3m" | "6m" | "12m";

export interface PaymentPlanInfo {
  id: PaymentPlanId;
  duration_days: number;
  price: number;
  currency: "DZD" | "EUR";
}

export interface PaymentContextResponse {
  country_code: string | null;
  detection_source: string;
  suggested_locale?: "fr" | "ar" | "es" | "en";
  currency: "DZD" | "EUR";
  provider: "ccp_baridimob" | "paypal";
  plans: PaymentPlanInfo[];
  paypal_configured: boolean;
  paypal_mode: string;
  paypal_client_id: string;
}

export async function fetchPaymentContextApi(): Promise<PaymentContextResponse> {
  return apiRequest<PaymentContextResponse>("/payments/context", { method: "GET" });
}

export async function createPayPalOrderApi(
  token: string,
  planId: PaymentPlanId
): Promise<{
  order_id: string;
  transaction_id: string;
  amount: number;
  currency: "EUR";
}> {
  return apiRequest(
    "/payments/paypal/create-order",
    { method: "POST", body: JSON.stringify({ plan_id: planId }) },
    token
  );
}

export async function capturePayPalOrderApi(
  token: string,
  orderId: string
): Promise<{
  status: string;
  activated?: boolean;
  already_paid?: boolean;
  expires_at: string | null;
}> {
  return apiRequest(
    "/payments/paypal/capture-order",
    { method: "POST", body: JSON.stringify({ order_id: orderId }) },
    token
  );
}

export async function listMyRationSnapshotsApi(token: string): Promise<ApiRationSnapshot[]> {
  return apiRequest<ApiRationSnapshot[]>("/ration-snapshots/me", { method: "GET" }, token);
}

export async function createRationSnapshotApi(
  token: string,
  payload: {
    name: string;
    farm_name?: string;
    standard: "INRA" | "FEDNA";
    mode: "manual" | "optimize";
    head_count: number;
    cost_per_head_day: number;
    cost_per_liter_milk: number | null;
    iofc_per_head_day: number | null;
    total_dm_kg: number;
    total_as_fed_kg: number;
    profile_json: Record<string, unknown>;
    quantities_json: Record<string, number>;
    prices_json?: Record<string, number>;
    requirements_json?: Record<string, unknown>;
    evaluation_json?: Record<string, unknown>;
    latitude?: number;
    longitude?: number;
  }
): Promise<ApiRationSnapshot> {
  return apiRequest<ApiRationSnapshot>(
    "/ration-snapshots",
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export async function deleteRationSnapshotApi(token: string, snapshotId: string): Promise<void> {
  const res = await fetch(`${API_URL}/ration-snapshots/${encodeURIComponent(snapshotId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Erreur suppression (${res.status})`);
  }
}

export async function adminListTenantRationSnapshotsApi(
  token: string,
  tenantId: string
): Promise<ApiRationSnapshot[]> {
  return apiRequest<ApiRationSnapshot[]>(
    `/ration-snapshots/admin/tenants/${encodeURIComponent(tenantId)}`,
    { method: "GET" },
    token
  );
}

export async function adminListAllRationSnapshotsApi(
  token: string,
  search?: string
): Promise<ApiRationSnapshot[]> {
  const qs = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return apiRequest<ApiRationSnapshot[]>(`/ration-snapshots/admin/all${qs}`, { method: "GET" }, token);
}

export interface ApiGlobalCustomIngredient {
  id: string;
  code: string;
  name: string;
  category: "forage" | "concentrate" | "byproduct" | "mineral_cmv" | "urea_additive";
  is_global: boolean;
  dm_pct: number;
  ufl: number;
  ufv: number;
  pdin_g: number;
  pdie_g: number;
  uel: number;
  ueb: number;
  uem: number;
  crude_fiber_pct: number;
  ndf_pct: number;
  adf_pct: number;
  starch_pct: number;
  fedna_enl_mcal: number;
  fedna_em_mcal: number;
  fedna_pb_g: number;
  fedna_pdia_g: number;
  ca_g: number;
  p_g: number;
  ee_pct: number;
  sugars_pct: number;
  na_g: number;
  k_g: number;
  cl_g: number;
  s_g: number;
  price_dzd_kg: number;
  verification_status: "pending" | "verified";
  verified_at?: string | null;
  source_note?: string | null;
}

export async function listGlobalCustomIngredientsApi(): Promise<ApiGlobalCustomIngredient[]> {
  return apiRequest<ApiGlobalCustomIngredient[]>("/ingredients/global-custom", { method: "GET" });
}

export async function createGlobalCustomIngredientApi(
  token: string,
  payload: Omit<ApiGlobalCustomIngredient, "id" | "is_global">
): Promise<ApiGlobalCustomIngredient> {
  return apiRequest<ApiGlobalCustomIngredient>(
    "/ingredients/global-custom",
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export async function updateGlobalCustomIngredientApi(
  token: string,
  code: string,
  payload: Omit<ApiGlobalCustomIngredient, "id" | "is_global">
): Promise<ApiGlobalCustomIngredient> {
  return apiRequest<ApiGlobalCustomIngredient>(
    `/ingredients/global-custom/${encodeURIComponent(code)}`,
    { method: "PUT", body: JSON.stringify(payload) },
    token
  );
}

export async function bulkUpsertGlobalCustomIngredientsApi(
  token: string,
  items: Array<Omit<ApiGlobalCustomIngredient, "id" | "is_global">>
): Promise<{ upserted: number }> {
  return apiRequest<{ upserted: number }>(
    "/ingredients/global-custom/bulk",
    { method: "POST", body: JSON.stringify(items) },
    token
  );
}

export async function deleteGlobalCustomIngredientApi(token: string, code: string): Promise<void> {
  const res = await fetch(`${API_URL}/ingredients/global-custom/${encodeURIComponent(code)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({ detail: `Erreur suppression (${res.status})` }));
    throw new Error(typeof err.detail === "string" ? err.detail : "Erreur suppression");
  }
}

export async function computeOptimizeApi(
  token: string,
  payload: {
    profile: Record<string, unknown>;
    standard: "INRA" | "FEDNA";
    ingredients: Array<Record<string, unknown>>;
    quantities: Record<string, number>;
    constraints: Record<string, { enabled: boolean; minValue: string; maxValue: string; unit: string }>;
  }
): Promise<{
  requirements: Record<string, unknown>;
  quantities: Record<string, number>;
  evaluation: {
    intakeEffective: number;
    costPerHeadDay: number;
    solverMethod?: string;
    solverDiagnostic?: string;
  };
}> {
  const res = await fetch(`${API_URL}/compute/optimize`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `Erreur serveur (${res.status})` }));
    const e = new Error(typeof err.detail === "string" ? err.detail : "Erreur API") as Error & {
      status?: number;
    };
    e.status = res.status;
    throw e;
  }
  return res.json();
}
