import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { SubscriptionUiTranslations } from '../../i18n/subscriptionTranslations';
import { inspectorApi } from '../../lib/inspectorApi';
import type {
  AuthenticatedUserProfile,
  UserEntitlementsResponse,
} from '../../types/inspector';

interface Props {
  st: SubscriptionUiTranslations;
  unknownError?: string;
  userProfile: AuthenticatedUserProfile | null;
  entitlements: UserEntitlementsResponse | null;
  onRequireAuth: (mode?: 'signin' | 'register') => void;
  onRefreshEntitlements: () => Promise<void>;
  onOpenPricing: () => void;
}

export const SubscriptionView: React.FC<Props> = ({
  st,
  unknownError,
  userProfile,
  entitlements,
  onRequireAuth,
  onRefreshEntitlements,
  onOpenPricing,
}) => {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!userProfile) {
    return (
      <div className="rounded-lg border border-[#223149] bg-[#101827] p-8 text-center space-y-4">
        <Lock className="w-8 h-8 text-[#35d5e8] mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#edf3ff]">
            {st.subscription.signInRequiredTitle}
          </h2>
          <p className="text-xs text-[#91a2bd] max-w-md mx-auto leading-relaxed">
            {st.subscription.signInRequiredBody}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRequireAuth('signin')}
          className="h-10 px-5 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] cursor-pointer"
        >
          {st.auth.signIn}
        </button>
      </div>
    );
  }

  const sub = entitlements?.subscription;
  const isPro = Boolean(entitlements?.isProActive);
  const priceDisplay =
    sub && sub.priceUsdCents > 0
      ? `$${(sub.priceUsdCents / 100).toFixed(2)} / ${st.pricing.proCadence.replace('/', '').trim()}`
      : `${st.pricing.freePrice} — ${st.pricing.freeCadence}`;

  const statusLabel = sub
    ? st.subscription.statuses[sub.status] || sub.status
    : st.subscription.statuses.active;

  const handleCheckout = async () => {
    setBusyAction('checkout');
    setError(null);
    try {
      const res = await inspectorApi.createCheckoutSession();
      window.location.assign(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
      setBusyAction(null);
    }
  };

  const handleCancel = async () => {
    setBusyAction('cancel');
    setError(null);
    setNotice(null);
    try {
      await inspectorApi.cancelSubscription();
      await onRefreshEntitlements();
      setConfirmCancelOpen(false);
      setNotice(st.subscription.cancelScheduledNotice);
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
    } finally {
      setBusyAction(null);
    }
  };

  const handleReactivate = async () => {
    setBusyAction('reactivate');
    setError(null);
    setNotice(null);
    try {
      await inspectorApi.reactivateSubscription();
      await onRefreshEntitlements();
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
    } finally {
      setBusyAction(null);
    }
  };

  const handlePortal = async () => {
    setBusyAction('portal');
    setError(null);
    try {
      const res = await inspectorApi.createBillingPortal();
      window.location.assign(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : unknownError || st.subscription.statuses.past_due);
      setBusyAction(null);
    }
  };

  const formatDate = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
            {st.subscription.title}
          </h1>
          <p className="mt-1 text-sm text-[#91a2bd]">{st.subscription.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void onRefreshEntitlements()}
          className="h-9 px-3.5 rounded-md border border-[#223149] bg-[#080d18] text-xs font-medium text-[#d7e2f2] hover:border-[#35d5e8]/50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{userProfile.email}</span>
        </button>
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

      {/* Current Subscription Summary Grid */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <div className="text-xs text-[#91a2bd]">{st.subscription.currentPlanLabel}</div>
            <div className="mt-1 text-lg font-semibold text-[#35d5e8] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              <span>{isPro ? 'VAULTIX PRO' : 'VAULTIX FREE'}</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-[#91a2bd]">{st.subscription.statusLabel}</div>
            <div
              className={`mt-1 text-base font-semibold ${
                sub?.status === 'past_due'
                  ? 'text-[#ffbd59]'
                  : sub?.status === 'canceled' || sub?.status === 'expired'
                  ? 'text-[#ff6f7d]'
                  : 'text-[#35d49a]'
              }`}
            >
              {statusLabel}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#91a2bd]">{st.subscription.priceLabel}</div>
            <div className="mt-1 font-mono tabular-nums text-base font-semibold text-[#edf3ff]">
              {priceDisplay}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#91a2bd]">{st.subscription.startDateLabel}</div>
            <div className="mt-1 font-mono tabular-nums text-sm text-[#edf3ff]">
              {formatDate(sub?.startedAt)}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#91a2bd]">
              {sub?.cancelAtPeriodEnd
                ? st.subscription.accessUntilLabel
                : st.subscription.nextRenewalLabel}
            </div>
            <div className="mt-1 font-mono tabular-nums text-sm text-[#edf3ff]">
              {formatDate(sub?.currentPeriodEnd)}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#91a2bd]">{st.subscription.quotaUsageLabel}</div>
            <div className="mt-1 font-mono tabular-nums text-sm text-[#edf3ff]">
              {entitlements
                ? `${entitlements.limits.usedWatchedWallets} / ${entitlements.limits.maxWatchedWallets}`
                : '0 / 0'}
            </div>
          </div>
        </div>

        {sub?.cancelAtPeriodEnd && isPro && (
          <div className="rounded-md border border-[#ffbd59]/40 bg-[#ffbd59]/10 p-3.5 text-xs text-[#ffbd59]">
            {st.subscription.cancelScheduledNotice}
          </div>
        )}

        {/* Action Bar */}
        <div className="pt-4 border-t border-[#223149] flex flex-wrap items-center gap-3">
          {!isPro && (
            <>
              <button
                type="button"
                onClick={() => void handleCheckout()}
                disabled={busyAction !== null || !entitlements?.billingConfigured}
                className="h-10 px-5 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{st.subscription.upgradeToPro}</span>
              </button>
              <button
                type="button"
                onClick={onOpenPricing}
                className="h-10 px-4 rounded-md border border-[#223149] bg-[#080d18] text-xs font-medium text-[#d7e2f2] hover:border-[#35d5e8]/50 cursor-pointer"
              >
                {st.nav.pricing}
              </button>
            </>
          )}

          {isPro && sub?.stripeSubscriptionId && !sub.cancelAtPeriodEnd && (
            <button
              type="button"
              onClick={() => setConfirmCancelOpen((v) => !v)}
              disabled={busyAction !== null}
              className="h-10 px-4 rounded-md border border-[#ff6f7d]/40 bg-[#ff6f7d]/10 text-xs font-semibold text-[#ff6f7d] hover:bg-[#ff6f7d]/20 cursor-pointer"
            >
              {st.subscription.cancelButton}
            </button>
          )}

          {isPro && sub?.stripeSubscriptionId && sub.cancelAtPeriodEnd && (
            <button
              type="button"
              onClick={() => void handleReactivate()}
              disabled={busyAction !== null}
              className="h-10 px-4 rounded-md bg-[#35d5e8] text-[#080d18] text-xs font-semibold hover:bg-[#5ce0f0] cursor-pointer"
            >
              {st.subscription.reactivateButton}
            </button>
          )}

          {sub?.stripeCustomerId && entitlements?.billingConfigured && (
            <button
              type="button"
              onClick={() => void handlePortal()}
              disabled={busyAction !== null}
              className="h-10 px-4 rounded-md border border-[#223149] bg-[#080d18] text-xs font-medium text-[#d7e2f2] hover:border-[#35d5e8]/50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>{st.subscription.managePaymentMethod}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Cancellation Impact Explanation & Explicit Confirmation */}
        {confirmCancelOpen && (
          <div className="rounded-md border border-[#ff6f7d]/40 bg-[#080d18] p-4 space-y-3">
            <div className="text-sm font-semibold text-[#edf3ff]">
              {st.subscription.cancelExplainTitle}
            </div>
            <p className="text-xs text-[#91a2bd] leading-relaxed">
              {st.subscription.cancelExplainBody}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCancel()}
                disabled={busyAction === 'cancel'}
                className="h-9 px-4 rounded-md bg-[#ff6f7d] text-[#080d18] text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {busyAction === 'cancel'
                  ? st.subscription.cancelingButton
                  : st.subscription.confirmCancelBtn}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(false)}
                className="h-9 px-4 rounded-md border border-[#223149] text-xs font-medium text-[#edf3ff] hover:bg-[#131f31] cursor-pointer"
              >
                {st.subscription.keepSubBtn}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Payment History Table */}
      <section className="rounded-lg border border-[#223149] bg-[#101827] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#223149] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#edf3ff]">
            {st.subscription.paymentHistoryHeading}
          </h2>
          <span className="font-mono tabular-nums text-xs text-[#91a2bd]">
            {entitlements?.paymentHistory.length ?? 0}
          </span>
        </div>

        {!entitlements || entitlements.paymentHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#91a2bd]">
            {st.subscription.noPayments}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#0d1b2b] text-[#91a2bd] border-b border-[#223149]">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium">{st.subscription.colDate}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{st.subscription.colPlan}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{st.subscription.colAmount}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{st.subscription.colStatus}</th>
                  <th className="px-4 py-2.5 text-start font-medium">{st.subscription.colMethod}</th>
                  <th className="px-4 py-2.5 text-end font-medium">{st.subscription.colReceipt}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#223149]">
                {entitlements.paymentHistory.map((tx) => (
                  <tr key={tx.id} className="h-11 hover:bg-[#131f31]">
                    <td className="px-4 py-2.5 font-mono tabular-nums text-[#91a2bd] whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#edf3ff] uppercase">
                      {tx.planCode}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-[#edf3ff]">
                      ${(tx.amountCents / 100).toFixed(2)} {tx.currency.toUpperCase()}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={
                          tx.status === 'paid'
                            ? 'text-[#35d49a] font-medium'
                            : tx.status === 'failed'
                            ? 'text-[#ff6f7d] font-medium'
                            : 'text-[#ffbd59]'
                        }
                      >
                        {st.subscription.txStatuses[tx.status] || tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[#d7e2f2]">
                      {tx.paymentMethodSummary || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      {tx.receiptUrl ? (
                        <a
                          href={tx.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#35d5e8] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{st.subscription.viewReceipt}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[#5c6f8d]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
