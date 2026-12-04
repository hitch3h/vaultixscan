import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import type { SubscriptionUiTranslations } from '../../i18n/subscriptionTranslations';
import { inspectorApi } from '../../lib/inspectorApi';
import type {
  AuthenticatedUserProfile,
  PublicPlansResponse,
  UserEntitlementsResponse,
} from '../../types/inspector';

interface Props {
  st: SubscriptionUiTranslations;
  userProfile: AuthenticatedUserProfile | null;
  entitlements: UserEntitlementsResponse | null;
  onRequireAuth: (mode?: 'signin' | 'register') => void;
  onOpenSubscription: () => void;
}

export const PricingView: React.FC<Props> = ({
  st,
  userProfile,
  entitlements,
  onRequireAuth,
  onOpenSubscription,
}) => {
  const [plansData, setPlansData] = useState<PublicPlansResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    inspectorApi
      .getPublicPlans()
      .then((res) => {
        if (active) setPlansData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load plans');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const freePlan = plansData?.plans.find((p) => p.code === 'free');
  const proPlan = plansData?.plans.find((p) => p.code === 'pro');
  const proPriceFormatted = proPlan
    ? `$${(proPlan.priceUsdCents / 100).toFixed(2)}`
    : '$1.99';
  const proWalletLimit = proPlan?.maxWatchedWallets ?? 10;
  const isProActive = Boolean(entitlements?.isProActive);
  const billingConfigured = plansData?.billingConfigured ?? false;

  const handleSubscribe = async () => {
    if (!userProfile) {
      onRequireAuth('register');
      return;
    }
    if (isProActive) {
      onOpenSubscription();
      return;
    }
    setStartingCheckout(true);
    setError(null);
    try {
      const res = await inspectorApi.createCheckoutSession();
      window.location.assign(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start checkout');
      setStartingCheckout(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#223149] bg-[#101827] p-5 md:p-6">
        <div className="max-w-3xl">
          <h1 className="balance-text text-xl md:text-2xl font-semibold text-[#edf3ff]">
            {st.pricing.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#91a2bd] leading-relaxed">{st.pricing.subtitle}</p>
        </div>
      </section>

      {!loading && plansData && !billingConfigured && (
        <div className="rounded-lg border border-[#ffbd59]/40 bg-[#ffbd59]/10 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#ffbd59] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <div className="font-semibold text-[#ffbd59]">
              {st.pricing.gatewayNotConfiguredTitle}
            </div>
            <p className="text-[#d7e2f2] leading-relaxed">{st.pricing.gatewayNotConfiguredBody}</p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#ff6f7d]/50 bg-[#ff6f7d]/10 p-4 flex items-center gap-3 text-sm text-[#ff6f7d]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          <div className="h-96 rounded-lg border border-[#223149] bg-[#101827]" />
          <div className="h-96 rounded-lg border border-[#223149] bg-[#101827]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* FREE PLAN CARD */}
          <section className="rounded-lg border border-[#223149] bg-[#101827] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#91a2bd]">
                  <span className="font-semibold tracking-wider text-[#edf3ff]">
                    {freePlan?.name || st.pricing.freeTitle}
                  </span>
                  <span>{st.pricing.freeBadge}</span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-3xl font-bold text-[#edf3ff]">
                    {st.pricing.freePrice}
                  </span>
                  <span className="text-sm text-[#91a2bd]">— {st.pricing.freeCadence}</span>
                </div>

                <p className="text-sm text-[#91a2bd] leading-relaxed">{st.pricing.freeDesc}</p>
              </div>

              <div className="border-t border-[#223149] pt-5 space-y-3">
                {st.pricing.freeFeatures.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-[#d7e2f2]">
                    <Check className="w-4 h-4 text-[#35d49a] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#223149]">
              <div className="w-full h-11 px-4 rounded-md border border-[#223149] bg-[#080d18] text-sm font-medium text-[#91a2bd] flex items-center justify-center">
                {userProfile && !isProActive ? st.pricing.freeCtaCurrent : st.pricing.freeCtaGuest}
              </div>
            </div>
          </section>

          {/* VAULTIX PRO PLAN CARD */}
          <section className="rounded-lg border border-[#35d5e8]/60 bg-[#101827] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold tracking-wider text-[#35d5e8]">
                    {proPlan?.name || st.pricing.proTitle}
                  </span>
                  <span className="text-[#91a2bd] font-mono tabular-nums">
                    {st.admin.featureLabels.continuousMonitoring}
                  </span>
                </div>

                <div className="flex items-baseline gap-2" dir="ltr">
                  <span className="font-mono tabular-nums text-3xl font-bold text-[#edf3ff]">
                    {proPriceFormatted}
                  </span>
                  <span className="text-sm text-[#91a2bd]">{st.pricing.proCadence}</span>
                </div>

                <p className="text-sm text-[#91a2bd] leading-relaxed">{st.pricing.proDesc}</p>
              </div>

              <div className="border-t border-[#223149] pt-5 space-y-3">
                <div className="flex items-start gap-2.5 text-sm font-medium text-[#edf3ff]">
                  <ShieldCheck className="w-4 h-4 text-[#35d5e8] shrink-0 mt-0.5" />
                  <span>
                    {st.pricing.proWalletLimitLine.replace('{limit}', String(proWalletLimit))}
                  </span>
                </div>
                {st.pricing.proFeatures.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-[#d7e2f2]">
                    <Check className="w-4 h-4 text-[#35d5e8] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#223149] space-y-3">
              <button
                type="button"
                onClick={() => void handleSubscribe()}
                disabled={startingCheckout || (!isProActive && Boolean(userProfile) && !billingConfigured)}
                className="w-full h-11 px-5 rounded-md bg-[#35d5e8] text-[#080d18] text-sm font-semibold hover:bg-[#5ce0f0] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {startingCheckout ? (
                  <span>{st.pricing.proCtaRedirecting}</span>
                ) : isProActive ? (
                  <span>{st.pricing.proCtaCurrent}</span>
                ) : !userProfile ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>{st.pricing.proCtaSignInToSubscribe}</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>{st.pricing.proCtaSubscribe}</span>
                  </>
                )}
              </button>

              <div className="text-[11px] text-[#91a2bd] leading-relaxed space-y-1">
                <p>{st.pricing.paymentMethodsNote}</p>
                <p>{st.pricing.autoRenewDisclosure}</p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
