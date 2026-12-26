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
  created_at: string;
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
