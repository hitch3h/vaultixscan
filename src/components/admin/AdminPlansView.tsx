import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Save, Sliders } from 'lucide-react';
import type { SubscriptionUiTranslations } from '../../i18n/subscriptionTranslations';
import { inspectorApi } from '../../lib/inspectorApi';
import type {
  AdminUserOverviewRecord,
  PlanFeaturesConfig,
  SubscriptionPlanRecord,
} from '../../types/inspector';

interface Props {
  st: SubscriptionUiTranslations;
  unknownError?: string;
}

export const AdminPlansView: React.FC<Props> = ({ st, unknownError }) => {
  const [plans, setPlans] = useState<SubscriptionPlanRecord[]>([]);
  const [users, setUsers] = useState<AdminUserOverviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [customDrafts, setCustomDrafts] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await inspectorApi.getAdminPlansOverview();
      setPlans(res.plans);
      setUsers(res.users);
      const drafts: Record<number, string> = {};
      for (const u of res.users) {
        drafts[u.id] =
          u.customMaxWatchedWallets !== null && u.customMaxWatchedWallets !== undefined
            ? String(u.customMaxWatchedWallets)
            : '';
      }
      setCustomDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const updateLocalPlan = (code: string, patch: Partial<SubscriptionPlanRecord>) => {
    setPlans((prev) => prev.map((p) => (p.code === code ? { ...p, ...patch } : p)));
  };

  const toggleFeature = (code: string, key: keyof PlanFeaturesConfig) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.code === code
          ? { ...p, features: { ...p.features, [key]: !p.features[key] } }
          : p
      )
    );
  };

  const handleSavePlan = async (plan: SubscriptionPlanRecord) => {
    if (plan.code !== 'free' && plan.code !== 'pro') return;
    setSavingCode(plan.code);
    setError(null);
    setNotice(null);
    try {
      await inspectorApi.updateAdminPlan(plan.code, {
        maxWatchedWallets: plan.maxWatchedWallets,
        monitorIntervalSeconds: plan.monitorIntervalSeconds,
        priceUsdCents: plan.priceUsdCents,
        stripePriceId: plan.stripePriceId,
        features: plan.features,
      });
      setNotice(st.admin.savedNotice);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
    } finally {
      setSavingCode(null);
    }
  };

  const handleUserLimit = async (userId: number, value: number | null) => {
    setError(null);
    setNotice(null);
    try {
      await inspectorApi.updateAdminUserLimit(userId, value);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6">
        <div className="flex items-center gap-2.5">
          <Sliders className="w-5 h-5 text-[#35d5e8]" />
          <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
            {st.admin.title}
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[#91a2bd]">{st.admin.subtitle}</p>
      </section>

      {error && (
        <div className="rounded-lg border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-center gap-3 text-sm text-[#ff6f7d]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-[#35d49a]/40 bg-[#35d49a]/10 p-4 flex items-center gap-3 text-sm text-[#35d49a]">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
          <div className="h-72 rounded-lg border border-[#223149] bg-[#101827]" />
          <div className="h-72 rounded-lg border border-[#223149] bg-[#101827]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {plans.map((plan) => (
            <section
              key={plan.code}
              className="rounded-lg border border-[#223149] bg-[#101827] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#223149] pb-3">
                <span className="text-base font-semibold text-[#35d5e8]">{plan.name}</span>
                <span className="font-mono text-xs text-[#91a2bd] uppercase">{plan.code}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#91a2bd] block">{st.admin.maxWalletsLabel}</span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={plan.maxWatchedWallets}
                    onChange={(e) =>
                      updateLocalPlan(plan.code, {
                        maxWatchedWallets: Number(e.target.value || 0),
                      })
                    }
                    className="w-full h-10 rounded-md border border-[#223149] bg-[#080d18] px-3 font-mono tabular-nums text-sm text-[#edf3ff] focus:border-[#35d5e8] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#91a2bd] block">{st.admin.intervalSecondsLabel}</span>
                  <input
                    type="number"
                    min={0}
                    max={3600}
                    value={plan.monitorIntervalSeconds}
                    onChange={(e) =>
                      updateLocalPlan(plan.code, {
                        monitorIntervalSeconds: Number(e.target.value || 0),
                      })
                    }
                    className="w-full h-10 rounded-md border border-[#223149] bg-[#080d18] px-3 font-mono tabular-nums text-sm text-[#edf3ff] focus:border-[#35d5e8] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#91a2bd] block">{st.admin.priceCentsLabel}</span>
                  <input
                    type="number"
                    min={0}
                    value={plan.priceUsdCents}
                    onChange={(e) =>
                      updateLocalPlan(plan.code, {
                        priceUsdCents: Number(e.target.value || 0),
                      })
                    }
                    className="w-full h-10 rounded-md border border-[#223149] bg-[#080d18] px-3 font-mono tabular-nums text-sm text-[#edf3ff] focus:border-[#35d5e8] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#91a2bd] block">{st.admin.stripePriceIdLabel}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={plan.stripePriceId || ''}
                    onChange={(e) =>
                      updateLocalPlan(plan.code, { stripePriceId: e.target.value })
                    }
                    placeholder="price_..."
                    className="w-full h-10 rounded-md border border-[#223149] bg-[#080d18] px-3 font-mono text-xs text-[#edf3ff] placeholder:text-[#5c6f8d] focus:border-[#35d5e8] focus:outline-none"
                  />
                </label>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-medium text-[#91a2bd]">{st.admin.featuresHeading}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(plan.features) as Array<keyof PlanFeaturesConfig>).map((fkey) => (
                    <label
                      key={fkey}
                      className="flex items-center gap-2 text-xs text-[#d7e2f2] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(plan.features[fkey])}
                        onChange={() => toggleFeature(plan.code, fkey)}
                        className="accent-[#35d5e8] rounded"
                      />
                      <span>{st.admin.featureLabels[fkey] || fkey}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#223149] flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSavePlan(plan)}
                  disabled={savingCode === plan.code}
                  className="h-10 px-5 rounded-md bg-[#35d5e8] text-[#080d18] text-xs font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingCode === plan.code ? st.admin.savingBtn : st.admin.savePlanBtn}</span>
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Registered Users & Per-User Quota Overrides */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#edf3ff]">{st.admin.usersHeading}</h2>
          <span className="font-mono tabular-nums text-xs text-[#91a2bd]">{users.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{st.admin.colUserEmail}</th>
                <th className="px-4 py-2.5 text-start font-medium">{st.admin.colUserPlan}</th>
                <th className="px-4 py-2.5 text-start font-medium">{st.admin.colUserStatus}</th>
                <th className="px-4 py-2.5 text-start font-medium">{st.admin.colUserWatched}</th>
                <th className="px-4 py-2.5 text-start font-medium">{st.admin.colUserCustomLimit}</th>
                <th className="px-4 py-2.5 text-end font-medium">{st.admin.colUserAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#223149]">
              {users.map((u) => (
                <tr key={u.id} className="h-12 hover:bg-[#131f31]">
                  <td className="px-4 py-2.5 text-[#edf3ff]">
                    <div>{u.email}</div>
                    <div className="font-mono text-[11px] text-[#5c6f8d]">{u.role}</div>
                  </td>
                  <td className="px-4 py-2.5 font-mono uppercase text-[#35d5e8]">{u.planCode}</td>
                  <td className="px-4 py-2.5 text-[#d7e2f2]">{u.subscriptionStatus}</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-[#edf3ff]">
                    {u.watchedCount}
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={customDrafts[u.id] ?? ''}
                      onChange={(e) =>
                        setCustomDrafts((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      placeholder="—"
                      className="w-28 h-8 rounded border border-[#223149] bg-[#080d18] px-2 font-mono tabular-nums text-xs text-[#edf3ff] placeholder:text-[#5c6f8d]"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-end whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const raw = (customDrafts[u.id] ?? '').trim();
                          void handleUserLimit(u.id, raw === '' ? null : Number(raw));
                        }}
                        className="text-[#35d5e8] hover:underline cursor-pointer"
                      >
                        {st.admin.saveLimitBtn}
                      </button>
                      {u.customMaxWatchedWallets !== null && (
                        <button
                          type="button"
                          onClick={() => void handleUserLimit(u.id, null)}
                          className="text-[#91a2bd] hover:text-[#edf3ff] cursor-pointer"
                        >
                          {st.admin.resetLimitBtn}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
