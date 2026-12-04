import { auth } from './firebase';
import type {
  AddressAlertRecord,
  AddressInspectionReport,
  AdminUserOverviewRecord,
  AlertLifecycleStatus,
  ApprovalsScanResult,
  AuthMeResponse,
  DappCheckReport,
  FlaggedThreatRecord,
  InspectorHistoryResponse,
  InspectorNetworkRecord,
  PlanFeaturesConfig,
  PublicPlansResponse,
  SubscriptionPlanRecord,
  SupportedLanguage,
  UserEntitlementsResponse,
  WatchedAddressRecord,
} from '../types/inspector';
import type { AssetChartSeries, ChartPeriod, MarketAsset } from '../types/vaultix';

const SESSION_STORAGE_KEY = 'chainguard_inspector_session_key';

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getOrCreateSessionKey(): string {
  try {
    const existing = localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `sess_${crypto.randomUUID()}`
        : `sess_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'public';
  }
}

async function inspectorFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const sessionKey = getOrCreateSessionKey();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-session-key': sessionKey,
    ...(init.headers as Record<string, string> | undefined),
  };

  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // ignore token error; backend will return 401 on protected routes
    }
  }

  const res = await fetch(path, {
    ...init,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { error: text };
  }
  if (!res.ok) {
    const errMsg =
      typeof json?.error === 'string' ? json.error : `Request failed (${res.status})`;
    const errCode = typeof json?.code === 'string' ? json.code : undefined;
    throw new ApiRequestError(errMsg, res.status, errCode);
  }
  return json as T;
}

export const inspectorApi = {
  // Public FREE scanners & reference data
  getNetworks: () => inspectorFetch<InspectorNetworkRecord[]>('/api/inspector/networks'),

  probeNetwork: (slug: string) =>
    inspectorFetch<{ network: InspectorNetworkRecord }>(`/api/inspector/networks/${slug}/probe`, {
      method: 'POST',
    }),

  scanAddress: (address: string, networkSlugs?: string[]) =>
    inspectorFetch<AddressInspectionReport>('/api/inspector/scan-address', {
      method: 'POST',
      body: JSON.stringify({ address, networkSlugs }),
    }),

  scanApprovals: (address: string, networkSlugs?: string[]) =>
    inspectorFetch<ApprovalsScanResult>('/api/inspector/scan-approvals', {
      method: 'POST',
      body: JSON.stringify({ address, networkSlugs }),
    }),

  checkDapp: (url: string) =>
    inspectorFetch<DappCheckReport>('/api/inspector/check-dapp', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),

  getMarketsOverview: () =>
    inspectorFetch<{ assets: MarketAsset[]; updatedAt: string }>('/api/markets/overview'),

  getMarketChart: (assetId: string, period: ChartPeriod) =>
    inspectorFetch<AssetChartSeries>(
      `/api/markets/chart/${encodeURIComponent(assetId)}?period=${encodeURIComponent(period)}`
    ),

  getThreats: () => inspectorFetch<FlaggedThreatRecord[]>('/api/inspector/threats'),

  getHistory: () => inspectorFetch<InspectorHistoryResponse>('/api/inspector/history'),

  // User Auth Profile & Language Preferences
  getMe: () => inspectorFetch<AuthMeResponse>('/api/auth/me'),

  saveLanguagePreference: (preferredLanguage: SupportedLanguage) =>
    inspectorFetch<{ ok: boolean; preferredLanguage: SupportedLanguage }>('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ preferredLanguage }),
    }),

  // Plans & Billing (Stripe)
  getPublicPlans: () => inspectorFetch<PublicPlansResponse>('/api/billing/plans'),

  getSubscription: () => inspectorFetch<UserEntitlementsResponse>('/api/billing/subscription'),

  createCheckoutSession: () =>
    inspectorFetch<{ url: string; sessionId: string }>('/api/billing/checkout-session', {
      method: 'POST',
    }),

  verifyCheckoutSession: (sessionId: string) =>
    inspectorFetch<UserEntitlementsResponse>('/api/billing/verify-session', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  cancelSubscription: () =>
    inspectorFetch<UserEntitlementsResponse>('/api/billing/cancel', {
      method: 'POST',
    }),

  reactivateSubscription: () =>
    inspectorFetch<UserEntitlementsResponse>('/api/billing/reactivate', {
      method: 'POST',
    }),

  createBillingPortal: () =>
    inspectorFetch<{ url: string }>('/api/billing/portal', {
      method: 'POST',
    }),

  // Authenticated PRO Watchlist & Alerts
  getWatchlist: () =>
    inspectorFetch<{
      items: WatchedAddressRecord[];
      alerts: AddressAlertRecord[];
      entitlements: UserEntitlementsResponse;
    }>('/api/inspector/watchlist'),

  addWatchedAddress: (payload: { address: string; label: string; networkSlugs?: string[] }) =>
    inspectorFetch<WatchedAddressRecord>('/api/inspector/watchlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateWatchedAddress: (id: number, payload: { isActive?: boolean; label?: string }) =>
    inspectorFetch<WatchedAddressRecord>(`/api/inspector/watchlist/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  checkWatchedNow: (id: number) =>
    inspectorFetch<{ watched: WatchedAddressRecord; newAlerts: AddressAlertRecord[] }>(
      `/api/inspector/watchlist/${id}/check-now`,
      { method: 'POST' }
    ),

  deleteWatchedAddress: (id: number) =>
    inspectorFetch<{ deleted: boolean }>(`/api/inspector/watchlist/${id}`, {
      method: 'DELETE',
    }),

  updateAlertStatus: (id: number, status: AlertLifecycleStatus) =>
    inspectorFetch<AddressAlertRecord>(`/api/inspector/alerts/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  markAlertsRead: () =>
    inspectorFetch<{ ok: boolean }>('/api/inspector/alerts/mark-read', {
      method: 'POST',
    }),

  // Admin Plan & Quota Management
  getAdminPlansOverview: () =>
    inspectorFetch<PublicPlansResponse & { users: AdminUserOverviewRecord[] }>('/api/admin/plans'),

  updateAdminPlan: (
    code: 'free' | 'pro',
    payload: {
      maxWatchedWallets?: number;
      monitorIntervalSeconds?: number;
      priceUsdCents?: number;
      stripePriceId?: string | null;
      description?: string;
      isActive?: boolean;
      features?: Partial<PlanFeaturesConfig>;
    }
  ) =>
    inspectorFetch<SubscriptionPlanRecord>(`/api/admin/plans/${code}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAdminUserLimit: (userId: number, customMaxWatchedWallets: number | null) =>
    inspectorFetch('/api/admin/users/' + userId + '/limits', {
      method: 'PATCH',
      body: JSON.stringify({ customMaxWatchedWallets }),
    }),
};
