import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Eye,
  Lock,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { SubscriptionUiTranslations } from '../../i18n/subscriptionTranslations';
import type { InspectorTranslations } from '../../i18n/translations';
import { inspectorApi } from '../../lib/inspectorApi';
import type {
  AddressAlertRecord,
  AlertLifecycleStatus,
  AuthenticatedUserProfile,
  UserEntitlementsResponse,
  WatchedAddressRecord,
} from '../../types/inspector';

interface Props {
  t: InspectorTranslations;
  st: SubscriptionUiTranslations;
  unknownError?: string;
  userProfile: AuthenticatedUserProfile | null;
  entitlements: UserEntitlementsResponse | null;
  prefillAddress?: string;
  liveAlerts: AddressAlertRecord[];
  onInspectAddress: (address: string) => void;
  onRequireAuth: (mode?: 'signin' | 'register') => void;
  onOpenPricing: () => void;
  onChanged?: () => void;
  onAlertsCleared?: () => void;
}

export const WatchlistMonitorView: React.FC<Props> = ({
  t,
  st,
  unknownError,
  userProfile,
  entitlements,
  prefillAddress,
  liveAlerts,
  onInspectAddress,
  onRequireAuth,
  onOpenPricing,
  onChanged,
  onAlertsCleared,
}) => {
  const [address, setAddress] = useState(prefillAddress || '');
  const [label, setLabel] = useState('');
  const [items, setItems] = useState<WatchedAddressRecord[]>([]);
  const [alerts, setAlerts] = useState<AddressAlertRecord[]>([]);
  const [serverEntitlements, setServerEntitlements] =
    useState<UserEntitlementsResponse | null>(entitlements);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkingId, setCheckingId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [alertFilter, setAlertFilter] = useState<'all' | AlertLifecycleStatus>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillAddress) setAddress(prefillAddress);
  }, [prefillAddress]);

  useEffect(() => {
    setServerEntitlements(entitlements);
  }, [entitlements]);

  const effectiveEnt = serverEntitlements || entitlements;
  const isProActive = Boolean(effectiveEnt?.isProActive);

  const loadData = async () => {
    if (!userProfile) {
      setLoading(false);
      return;
    }
    try {
      const res = await inspectorApi.getWatchlist();
      setItems(res.items);
      setAlerts(res.alerts);
      setServerEntitlements(res.entitlements);
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userProfile) {
      setLoading(true);
      void loadData();
    } else {
      setItems([]);
      setAlerts([]);
      setLoading(false);
    }
  }, [userProfile?.id]);

  useEffect(() => {
    if (liveAlerts.length > 0) {
      setAlerts((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const fresh = liveAlerts.filter((a) => !seen.has(a.id));
        return fresh.length > 0 ? [...fresh, ...prev] : prev;
      });
    }
  }, [liveAlerts]);

  const filteredAlerts = useMemo(() => {
    if (alertFilter === 'all') return alerts;
    return alerts.filter((a) => (a.status || (a.isRead ? 'read' : 'new')) === alertFilter);
  }, [alerts, alertFilter]);

  if (!userProfile) {
    return (
      <div className="rounded-lg border border-[#223149] bg-[#101827] p-8 text-center space-y-4">
        <Lock className="w-9 h-9 text-[#35d5e8] mx-auto" />
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-[#edf3ff]">{st.watchlistPro.signInTitle}</h2>
          <p className="text-xs text-[#91a2bd] max-w-lg mx-auto leading-relaxed">
            {st.watchlistPro.signInBody}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onRequireAuth('signin')}
            className="h-10 px-5 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] cursor-pointer"
          >
            {st.auth.signIn}
          </button>
          <button
            type="button"
            onClick={() => onRequireAuth('register')}
            className="h-10 px-5 rounded-md border border-[#223149] bg-[#080d18] text-sm font-medium text-[#edf3ff] hover:border-[#35d5e8]/60 cursor-pointer"
          >
            {st.auth.register}
          </button>
        </div>
      </div>
    );
  }

  if (!loading && !isProActive) {
    return (
      <div className="rounded-lg border border-[#35d5e8]/40 bg-[#101827] p-8 text-center space-y-4">
        <ShieldCheck className="w-9 h-9 text-[#35d5e8] mx-auto" />
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-[#edf3ff]">{st.watchlistPro.proGateTitle}</h2>
          <p className="text-xs text-[#91a2bd] max-w-lg mx-auto leading-relaxed">
            {st.watchlistPro.proGateBody}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPricing}
          className="h-10 px-6 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] cursor-pointer"
        >
          {st.watchlistPro.viewPricingBtn}
        </button>
      </div>
    );
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await inspectorApi.addWatchedAddress({
        address: address.trim(),
        label: label.trim() || address.trim().slice(0, 12),
      });
      setAddress('');
      setLabel('');
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: WatchedAddressRecord) => {
    setTogglingId(item.id);
    setError(null);
    try {
      await inspectorApi.updateWatchedAddress(item.id, { isActive: !item.isActive });
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCheckNow = async (id: number) => {
    setCheckingId(id);
    setError(null);
    try {
      await inspectorApi.checkWatchedNow(id);
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    } finally {
      setCheckingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await inspectorApi.deleteWatchedAddress(id);
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    }
  };

  const handleMarkRead = async () => {
    await inspectorApi.markAlertsRead().catch(() => {});
    setAlerts((prev) =>
      prev.map((a) => ({
        ...a,
        isRead: true,
        status: a.status === 'resolved' ? 'resolved' : 'read',
      }))
    );
    onAlertsCleared?.();
  };

  const handleAlertStatus = async (id: number, status: AlertLifecycleStatus) => {
    try {
      const updated = await inspectorApi.updateAlertStatus(id, status);
      setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || t.verdicts.high_risk);
    }
  };

  const maxWallets = effectiveEnt?.limits.maxWatchedWallets ?? 10;
  const intervalSec = effectiveEnt?.limits.monitorIntervalSeconds ?? 45;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
              {t.watchlist.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#91a2bd] max-w-3xl">{t.watchlist.subtitle}</p>
          </div>
          <div className="rounded-md border border-[#223149] bg-[#080d18] px-3.5 py-2 text-xs">
            <div className="text-[#91a2bd]">{st.watchlistPro.quotaLabel}</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-[#35d5e8]">
              {items.length} / {maxWallets}
            </div>
          </div>
        </div>

        <div className="text-xs text-[#91a2bd]">
          {st.watchlistPro.intervalNotice.replace('{seconds}', String(intervalSec))}
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            dir="ltr"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t.watchlist.addressPlaceholder}
            className="md:col-span-6 h-11 rounded-md border border-[#223149] bg-[#080d18] px-4 font-mono text-sm text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
          />
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t.watchlist.labelPlaceholder}
            className="md:col-span-3 h-11 rounded-md border border-[#223149] bg-[#080d18] px-4 text-sm text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !address.trim()}
            className="md:col-span-3 h-11 px-5 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>{submitting ? t.watchlist.addingButton : t.watchlist.addButton}</span>
          </button>
        </form>
      </section>

      {error && (
        <div className="rounded-lg border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-center gap-3 text-sm text-[#ff6f7d]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Watched Addresses Table */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#edf3ff]">{t.watchlist.watchedHeading}</h2>
          <span className="font-mono text-xs text-[#91a2bd] tabular-nums">
            {items.length} / {maxWallets}
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            <div className="h-10 rounded bg-[#080d18]" />
            <div className="h-10 rounded bg-[#080d18]" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <Eye className="w-8 h-8 text-[#35d5e8] mx-auto mb-2" />
            <div className="text-sm font-semibold text-[#edf3ff]">{t.watchlist.emptyWatchedTitle}</div>
            <p className="text-xs text-[#91a2bd] mt-1">{t.watchlist.emptyWatchedBody}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium">{t.watchlist.colLabel}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{t.watchlist.colAddress}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{t.watchlist.colNetworks}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{st.watchlistPro.colStatus}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{t.watchlist.colRisk}</th>
                  <th className="px-4 py-2.5 text-end font-medium">{t.watchlist.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#223149]">
                {items.map((item) => (
                  <tr key={item.id} className="h-11 hover:bg-[#131f31]">
                    <td className="px-4 py-2.5 font-medium text-[#edf3ff] whitespace-nowrap">
                      {item.label}
                    </td>
                    <td className="px-4 py-2.5 font-mono" dir="ltr">
                      <button
                        type="button"
                        onClick={() => onInspectAddress(item.address)}
                        className="text-[#35d5e8] hover:underline cursor-pointer"
                      >
                        {item.address}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#91a2bd]">
                      {item.networkSlugs.join(' · ').toUpperCase()}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className={item.isActive ? 'text-[#35d49a]' : 'text-[#ffbd59]'}>
                        {item.isActive ? st.watchlistPro.statusActive : st.watchlistPro.statusPaused}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={
                          item.riskStatus === 'high_risk'
                            ? 'text-[#ff6f7d] font-semibold'
                            : item.riskStatus === 'caution'
                            ? 'text-[#ffbd59] font-medium'
                            : 'text-[#35d49a]'
                        }
                      >
                        {t.verdicts[item.riskStatus] || item.riskStatus}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(item)}
                          disabled={togglingId === item.id}
                          className="text-[#d7e2f2] hover:text-[#35d5e8] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {item.isActive ? (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              <span>{st.watchlistPro.pauseBtn}</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>{st.watchlistPro.resumeBtn}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCheckNow(item.id)}
                          disabled={checkingId === item.id}
                          className="text-[#35d5e8] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${checkingId === item.id ? 'animate-spin' : ''}`}
                          />
                          <span>{t.watchlist.checkNow}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="text-[#ff6f7d] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.watchlist.remove}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Live Alerts & Event History Feed */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#edf3ff]">{t.watchlist.alertsHeading}</h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#080d18] rounded-md border border-[#223149]">
              {(['all', 'new', 'read', 'resolved'] as const).map((f) => {
                const labelMap = {
                  all: st.watchlistPro.filterAll,
                  new: st.watchlistPro.filterNew,
                  read: st.watchlistPro.filterRead,
                  resolved: st.watchlistPro.filterResolved,
                };
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAlertFilter(f)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      alertFilter === f
                        ? 'bg-[#131f31] text-[#35d5e8]'
                        : 'text-[#91a2bd] hover:text-[#edf3ff]'
                    }`}
                  >
                    {labelMap[f]}
                  </button>
                );
              })}
            </div>

            {alerts.some((a) => !a.isRead || a.status === 'new') && (
              <button
                type="button"
                onClick={() => void handleMarkRead()}
                className="text-xs text-[#35d5e8] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.watchlist.markAllRead}</span>
              </button>
            )}
          </div>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="p-8 text-center">
            <Bell className="w-8 h-8 text-[#91a2bd] mx-auto mb-2" />
            <div className="text-sm font-semibold text-[#edf3ff]">{t.watchlist.emptyAlertsTitle}</div>
            <p className="text-xs text-[#91a2bd] mt-1">{t.watchlist.emptyAlertsBody}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#223149]">
            {filteredAlerts.map((al) => {
              const alertStatus: AlertLifecycleStatus =
                al.status || (al.isRead ? 'read' : 'new');
              const alertTitle =
                al.titleKey === 'ALERT_NEW_RISK_INDICATOR'
                  ? st.watchlistPro.alertNewRiskTitle
                  : t.watchlist.alertTitles[al.titleKey] || al.titleKey;

              return (
                <div
                  key={al.id}
                  className={`p-4 md:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    alertStatus === 'new' ? 'bg-[#131f31]' : ''
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          al.severity === 'high'
                            ? 'text-[#ff6f7d]'
                            : al.severity === 'medium'
                            ? 'text-[#ffbd59]'
                            : 'text-[#35d5e8]'
                        }`}
                      >
                        {t.severity[al.severity]}
                      </span>
                      <span className="text-[#5c6f8d]" aria-hidden="true">·</span>
                      <span className="font-mono text-[#91a2bd]">
                        {al.networkSlug.toUpperCase()}
                      </span>
                      <span className="text-[#5c6f8d]" aria-hidden="true">·</span>
                      <span className="font-mono text-[#edf3ff]" dir="ltr">
                        {al.address}
                      </span>
                      <span className="text-[#5c6f8d]" aria-hidden="true">·</span>
                      <span
                        className={
                          alertStatus === 'new'
                            ? 'text-[#35d5e8] font-medium'
                            : alertStatus === 'resolved'
                            ? 'text-[#35d49a]'
                            : 'text-[#91a2bd]'
                        }
                      >
                        {st.watchlistPro.alertStatuses[alertStatus]}
                      </span>
                    </div>

                    <div className="text-sm font-medium text-[#edf3ff]">{alertTitle}</div>

                    <div className="font-mono text-xs text-[#91a2bd]">
                      {Object.entries(al.details)
                        .map(([k, v]) => `${k}: ${String(v ?? '—')}`)
                        .join(' · ')}
                    </div>

                    <div className="text-[11px] text-[#91a2bd]">
                      {st.watchlistPro.dataSourceLabel}: {al.dataSource || 'RPC Live Poller'}
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end gap-2 shrink-0">
                    <div className="text-xs font-mono tabular-nums text-[#91a2bd]">
                      {st.watchlistPro.discoveredAtLabel}:{' '}
                      {new Date(al.createdAt).toLocaleString()}
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      {alertStatus === 'new' && (
                        <button
                          type="button"
                          onClick={() => void handleAlertStatus(al.id, 'read')}
                          className="text-[#35d5e8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{st.watchlistPro.markReadBtn}</span>
                        </button>
                      )}
                      {alertStatus !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => void handleAlertStatus(al.id, 'resolved')}
                          className="text-[#35d49a] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>{st.watchlistPro.markResolvedBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
