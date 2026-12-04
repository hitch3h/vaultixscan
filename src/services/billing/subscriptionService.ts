import Stripe from 'stripe';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  paymentTransactions,
  subscriptionPlans,
  subscriptions,
  users,
  watchedAddresses,
  webhookEvents,
  type PlanFeaturesConfig,
} from '../../db/schema.ts';

let stripeInstance: Stripe | null = null;

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || '';
  return key.startsWith('sk_test_') || key.startsWith('sk_live_') || key.startsWith('rk_');
}

export function isStripeWebhookConfigured(): boolean {
  const sec = process.env.STRIPE_WEBHOOK_SECRET?.trim() || '';
  return sec.startsWith('whsec_');
}

function getStripe(): Stripe {
  if (!isStripeConfigured()) {
    throw new Error(
      'Payment gateway is not configured on the server (missing STRIPE_SECRET_KEY).'
    );
  }
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
  }
  return stripeInstance;
}

export async function seedDefaultPlansIfEmpty(): Promise<void> {
  const defaultPlans: Array<{
    code: string;
    name: string;
    description: string;
    priceUsdCents: number;
    currency: string;
    billingInterval: string;
    maxWatchedWallets: number;
    monitorIntervalSeconds: number;
    features: PlanFeaturesConfig;
    stripePriceId: string | null;
    isActive: boolean;
  }> = [
    {
      code: 'free',
      name: 'VAULTIX FREE',
      description:
        'Essential multi-chain address forensics, malicious dApp detection, token approvals inspection, and risk reports for everyone.',
      priceUsdCents: 0,
      currency: 'usd',
      billingInterval: 'forever',
      maxWatchedWallets: 0,
      monitorIntervalSeconds: 0,
      features: {
        addressScan: true,
        dappCheck: true,
        approvalsScan: true,
        threatRegistry: true,
        continuousMonitoring: false,
        instantAlerts: false,
        alertHistory: false,
      },
      stripePriceId: null,
      isActive: true,
    },
    {
      code: 'pro',
      name: 'VAULTIX PRO',
      description:
        '24/7 server-side continuous wallet monitoring, instant security and transaction alerts, alert event history, and risk status tracking.',
      priceUsdCents: 199,
      currency: 'usd',
      billingInterval: 'month',
      maxWatchedWallets: 10,
      monitorIntervalSeconds: 45,
      features: {
        addressScan: true,
        dappCheck: true,
        approvalsScan: true,
        threatRegistry: true,
        continuousMonitoring: true,
        instantAlerts: true,
        alertHistory: true,
      },
      stripePriceId: process.env.STRIPE_PRO_PRICE_ID?.trim() || null,
      isActive: true,
    },
  ];

  for (const plan of defaultPlans) {
    await db
      .insert(subscriptionPlans)
      .values(plan)
      .onConflictDoNothing({ target: subscriptionPlans.code });
  }
}

export async function getPublicPlans() {
  await seedDefaultPlansIfEmpty();
  const rows = await db.select().from(subscriptionPlans);
  const sorted = rows.sort((a, b) => a.priceUsdCents - b.priceUsdCents);
  return {
    plans: sorted,
    billingConfigured: isStripeConfigured(),
    webhookConfigured: isStripeWebhookConfigured(),
    provider: 'stripe' as const,
  };
}

export async function getProMonitorIntervalSeconds(): Promise<number> {
  try {
    const [pro] = await db
      .select({ monitorIntervalSeconds: subscriptionPlans.monitorIntervalSeconds })
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.code, 'pro'))
      .limit(1);
    const val = pro?.monitorIntervalSeconds ?? 45;
    return Math.max(20, Math.min(3600, val));
  } catch {
    return 45;
  }
}

export async function ensureUserSubscriptionRow(userId: number) {
  const [existing] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(subscriptions)
    .values({
      userId,
      planCode: 'free',
      status: 'active',
      provider: 'stripe',
      priceUsdCents: 0,
      cancelAtPeriodEnd: false,
    })
    .onConflictDoNothing({ target: subscriptions.userId })
    .returning();

  if (created) return created;
  const [refetched] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);
  return refetched;
}

export interface UserEntitlementsResult {
  effectivePlanCode: 'free' | 'pro';
  isProActive: boolean;
  subscription: typeof subscriptions.$inferSelect;
  plan: typeof subscriptionPlans.$inferSelect;
  limits: {
    maxWatchedWallets: number;
    usedWatchedWallets: number;
    monitorIntervalSeconds: number;
  };
  billingConfigured: boolean;
  paymentHistory: Array<typeof paymentTransactions.$inferSelect>;
}

export async function getUserEntitlements(userId: number): Promise<UserEntitlementsResult> {
  await seedDefaultPlansIfEmpty();
  let sub = await ensureUserSubscriptionRow(userId);
  const plans = await db.select().from(subscriptionPlans);
  const freePlan = plans.find((p) => p.code === 'free')!;
  const proPlan = plans.find((p) => p.code === 'pro')!;

  const now = Date.now();
  const periodEndMs = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : null;

  // Enforce automatic expiration if subscription period ended without renewal
  if (sub.planCode === 'pro' && periodEndMs !== null && periodEndMs <= now) {
    const nextStatus = sub.cancelAtPeriodEnd ? 'canceled' : 'expired';
    const [expiredSub] = await db
      .update(subscriptions)
      .set({
        planCode: 'free',
        status: nextStatus,
        cancelAtPeriodEnd: false,
        priceUsdCents: 0,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.id, sub.id))
      .returning();
    if (expiredSub) sub = expiredSub;
  }

  const isProActive =
    sub.planCode === 'pro' &&
    sub.status === 'active' &&
    (sub.currentPeriodEnd === null || new Date(sub.currentPeriodEnd).getTime() > now);

  const effectivePlanCode: 'free' | 'pro' = isProActive ? 'pro' : 'free';
  const activePlan = effectivePlanCode === 'pro' ? proPlan : freePlan;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(watchedAddresses)
    .where(eq(watchedAddresses.userId, userId));

  const usedWatchedWallets = countRow?.count ?? 0;

  // Respect custom admin override if set, otherwise active plan's limit
  const maxWatchedWallets =
    sub.customMaxWatchedWallets !== null && sub.customMaxWatchedWallets !== undefined
      ? Math.max(0, sub.customMaxWatchedWallets)
      : isProActive && activePlan.features.continuousMonitoring
      ? Math.max(0, activePlan.maxWatchedWallets)
      : Math.max(0, freePlan.maxWatchedWallets);

  const paymentHistory = await db
    .select()
    .from(paymentTransactions)
    .where(eq(paymentTransactions.userId, userId))
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(50);

  return {
    effectivePlanCode,
    isProActive,
    subscription: sub,
    plan: activePlan,
    limits: {
      maxWatchedWallets,
      usedWatchedWallets,
      monitorIntervalSeconds: isProActive ? proPlan.monitorIntervalSeconds : 0,
    },
    billingConfigured: isStripeConfigured(),
    paymentHistory,
  };
}

export async function isUserProMonitoringAllowed(userId: number | null): Promise<boolean> {
  if (!userId) return false;
  const ent = await getUserEntitlements(userId);
  return ent.isProActive && ent.plan.features.continuousMonitoring;
}

async function getOrCreateStripeCustomerId(user: {
  id: number;
  uid: string;
  email: string;
  stripeCustomerId: string | null;
}): Promise<string> {
  const stripe = getStripe();
  if (user.stripeCustomerId) {
    return user.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    email: user.email,
    metadata: {
      userId: String(user.id),
      firebaseUid: user.uid,
    },
  });

  await db
    .update(users)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  await db
    .update(subscriptions)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(subscriptions.userId, user.id));

  return customer.id;
}

export async function createCheckoutSessionForUser(
  user: {
    id: number;
    uid: string;
    email: string;
    stripeCustomerId: string | null;
  },
  originUrl: string
): Promise<{ url: string; sessionId: string }> {
  const stripe = getStripe();
  await seedDefaultPlansIfEmpty();
  await ensureUserSubscriptionRow(user.id);

  const [proPlan] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.code, 'pro'))
    .limit(1);

  if (!proPlan || !proPlan.isActive) {
    throw new Error('VAULTIX PRO plan is currently unavailable.');
  }

  const customerId = await getOrCreateStripeCustomerId(user);
  const cleanOrigin = originUrl.replace(/\/$/, '');

  const configuredPriceId =
    process.env.STRIPE_PRO_PRICE_ID?.trim() || proPlan.stripePriceId?.trim() || null;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = configuredPriceId
    ? [{ price: configuredPriceId, quantity: 1 }]
    : [
        {
          price_data: {
            currency: proPlan.currency || 'usd',
            unit_amount: proPlan.priceUsdCents || 199,
            recurring: { interval: 'month' },
            product_data: {
              name: proPlan.name || 'VAULTIX PRO',
              description:
                '24/7 Continuous Wallet Monitoring, Instant Threat Alerts, and Full Event History',
            },
          },
          quantity: 1,
        },
      ];

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: lineItems,
    allow_promotion_codes: true,
    billing_address_collection: 'auto',
    client_reference_id: String(user.id),
    metadata: {
      userId: String(user.id),
      planCode: 'pro',
    },
    subscription_data: {
      metadata: {
        userId: String(user.id),
        planCode: 'pro',
      },
    },
    success_url: `${cleanOrigin}/?billing=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${cleanOrigin}/?billing=canceled`,
  });

  if (!session.url) {
    throw new Error('Stripe did not return a checkout URL.');
  }

  return { url: session.url, sessionId: session.id };
}

function extractPeriodBounds(stripeSub: Stripe.Subscription): {
  periodStart: Date | null;
  periodEnd: Date | null;
} {
  // Stripe API 2024/2025+ stores current_period_start/end either on subscription or subscription items
  const subAny = stripeSub as unknown as {
    current_period_start?: number;
    current_period_end?: number;
    items?: { data?: Array<{ current_period_start?: number; current_period_end?: number }> };
  };
  const startSec =
    subAny.current_period_start ?? subAny.items?.data?.[0]?.current_period_start ?? null;
  const endSec = subAny.current_period_end ?? subAny.items?.data?.[0]?.current_period_end ?? null;
  return {
    periodStart: startSec ? new Date(startSec * 1000) : null,
    periodEnd: endSec ? new Date(endSec * 1000) : null,
  };
}

function mapStripeStatus(
  status: Stripe.Subscription.Status
): 'active' | 'past_due' | 'canceled' | 'incomplete' | 'expired' {
  switch (status) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
      return 'canceled';
    case 'incomplete_expired':
      return 'expired';
    default:
      return 'incomplete';
  }
}

async function syncStripeSubscriptionRecord(
  userId: number,
  stripeSub: Stripe.Subscription,
  proPriceCents: number
) {
  const mappedStatus = mapStripeStatus(stripeSub.status);
  const { periodStart, periodEnd } = extractPeriodBounds(stripeSub);
  const planCode = mappedStatus === 'active' ? 'pro' : mappedStatus === 'past_due' ? 'pro' : 'free';
  const customerId =
    typeof stripeSub.customer === 'string' ? stripeSub.customer : stripeSub.customer.id;

  const existing = await ensureUserSubscriptionRow(userId);
  const [updated] = await db
    .update(subscriptions)
    .set({
      planCode,
      status: mappedStatus,
      provider: 'stripe',
      stripeCustomerId: customerId,
      stripeSubscriptionId: stripeSub.id,
      priceUsdCents: planCode === 'pro' ? proPriceCents : 0,
      cancelAtPeriodEnd: Boolean(stripeSub.cancel_at_period_end),
      startedAt: existing.startedAt || new Date(stripeSub.start_date * 1000),
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      canceledAt: stripeSub.canceled_at
        ? new Date(stripeSub.canceled_at * 1000)
        : stripeSub.cancel_at_period_end
        ? existing.canceledAt || new Date()
        : null,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.userId, userId))
    .returning();

  return updated;
}

async function recordPaymentTransactionIdempotent(params: {
  userId: number;
  subscriptionId: number | null;
  externalPaymentId: string;
  stripeEventId?: string | null;
  amountCents: number;
  currency: string;
  status: 'paid' | 'failed' | 'pending' | 'refunded';
  paymentMethodSummary?: string | null;
  receiptUrl?: string | null;
  failureReason?: string | null;
  metadata?: Record<string, unknown>;
}) {
  await db
    .insert(paymentTransactions)
    .values({
      userId: params.userId,
      subscriptionId: params.subscriptionId,
      provider: 'stripe',
      externalPaymentId: params.externalPaymentId,
      stripeEventId: params.stripeEventId ?? null,
      planCode: 'pro',
      amountCents: params.amountCents,
      currency: params.currency || 'usd',
      status: params.status,
      paymentMethodSummary: params.paymentMethodSummary ?? null,
      receiptUrl: params.receiptUrl ?? null,
      failureReason: params.failureReason ?? null,
      metadata: params.metadata ?? null,
    })
    .onConflictDoNothing({ target: paymentTransactions.externalPaymentId });
}

export async function verifyCheckoutSessionForUser(userId: number, sessionId: string) {
  const stripe = getStripe();
  if (!sessionId || !sessionId.startsWith('cs_')) {
    throw new Error('Invalid Stripe checkout session identifier.');
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['subscription', 'invoice', 'subscription.default_payment_method'],
  });

  const ownerRef = session.client_reference_id || session.metadata?.userId;
  if (ownerRef !== String(userId)) {
    throw new Error('Checkout session does not belong to the authenticated user.');
  }

  if (session.payment_status !== 'paid') {
    throw new Error(
      `Payment not completed yet (status: ${session.payment_status}). PRO features remain inactive until Stripe confirms payment.`
    );
  }

  const subObj =
    typeof session.subscription === 'string'
      ? await stripe.subscriptions.retrieve(session.subscription, {
          expand: ['default_payment_method'],
        })
      : session.subscription;

  if (!subObj) {
    throw new Error('No Stripe subscription attached to this checkout session.');
  }

  const [proPlan] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.code, 'pro'))
    .limit(1);

  const synced = await syncStripeSubscriptionRecord(
    userId,
    subObj,
    proPlan?.priceUsdCents ?? 199
  );

  // Extract payment method summary & invoice receipt safely
  let methodSummary = 'Card';
  const pm = subObj.default_payment_method;
  if (pm && typeof pm !== 'string' && pm.card) {
    methodSummary = `${pm.card.brand.toUpperCase()} •••• ${pm.card.last4}`;
  }

  const inv =
    typeof session.invoice === 'string'
      ? await stripe.invoices.retrieve(session.invoice).catch(() => null)
      : session.invoice;

  const extId = inv?.id || session.id;
  await recordPaymentTransactionIdempotent({
    userId,
    subscriptionId: synced.id,
    externalPaymentId: extId,
    amountCents: session.amount_total ?? proPlan?.priceUsdCents ?? 199,
    currency: session.currency || 'usd',
    status: 'paid',
    paymentMethodSummary: methodSummary,
    receiptUrl: inv?.hosted_invoice_url ?? null,
    metadata: { checkoutSessionId: session.id, source: 'session_verify' },
  });

  return getUserEntitlements(userId);
}

async function resolveUserIdFromStripeRefs(params: {
  metadataUserId?: string | null;
  customerId?: string | null;
  subscriptionId?: string | null;
}): Promise<number | null> {
  if (params.metadataUserId && Number.isFinite(Number(params.metadataUserId))) {
    return Number(params.metadataUserId);
  }
  if (params.subscriptionId) {
    const [subRow] = await db
      .select({ userId: subscriptions.userId })
      .from(subscriptions)
      .where(eq(subscriptions.stripeSubscriptionId, params.subscriptionId))
      .limit(1);
    if (subRow) return subRow.userId;
  }
  if (params.customerId) {
    const [userRow] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.stripeCustomerId, params.customerId))
      .limit(1);
    if (userRow) return userRow.id;
  }
  return null;
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not configured.');
  }

  const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

  // Strict replay / duplicate event guard
  const [alreadyProcessed] = await db
    .select({ id: webhookEvents.id })
    .from(webhookEvents)
    .where(eq(webhookEvents.eventId, event.id))
    .limit(1);

  if (alreadyProcessed) {
    return { received: true, duplicate: true, eventType: event.type };
  }

  const [proPlan] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.code, 'pro'))
    .limit(1);
  const proCents = proPlan?.priceUsdCents ?? 199;

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === 'subscription' && session.payment_status === 'paid' && session.subscription) {
        const subId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription.id;
        const custId =
          typeof session.customer === 'string' ? session.customer : session.customer?.id || null;
        const userId = await resolveUserIdFromStripeRefs({
          metadataUserId: session.client_reference_id || session.metadata?.userId,
          customerId: custId,
          subscriptionId: subId,
        });
        if (userId) {
          const stripeSub = await stripe.subscriptions.retrieve(subId, {
            expand: ['default_payment_method'],
          });
          const synced = await syncStripeSubscriptionRecord(userId, stripeSub, proCents);
          const pm = stripeSub.default_payment_method;
          const methodSummary =
            pm && typeof pm !== 'string' && pm.card
              ? `${pm.card.brand.toUpperCase()} •••• ${pm.card.last4}`
              : 'Card';
          await recordPaymentTransactionIdempotent({
            userId,
            subscriptionId: synced.id,
            externalPaymentId:
              typeof session.invoice === 'string' ? session.invoice : session.id,
            stripeEventId: event.id,
            amountCents: session.amount_total ?? proCents,
            currency: session.currency || 'usd',
            status: 'paid',
            paymentMethodSummary: methodSummary,
            metadata: { checkoutSessionId: session.id, source: 'webhook' },
          });
        }
      }
      break;
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice & { subscription?: string | { id: string } };
      const subId =
        typeof invoice.subscription === 'string'
          ? invoice.subscription
          : invoice.subscription?.id || null;
      const custId =
        typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id || null;
      const userId = await resolveUserIdFromStripeRefs({
        customerId: custId,
        subscriptionId: subId,
      });
      if (userId && subId) {
        const stripeSub = await stripe.subscriptions.retrieve(subId);
        const synced = await syncStripeSubscriptionRecord(userId, stripeSub, proCents);
        await recordPaymentTransactionIdempotent({
          userId,
          subscriptionId: synced.id,
          externalPaymentId: invoice.id,
          stripeEventId: event.id,
          amountCents: invoice.amount_paid ?? proCents,
          currency: invoice.currency || 'usd',
          status: 'paid',
          paymentMethodSummary: 'Card Auto-Renewal',
          receiptUrl: invoice.hosted_invoice_url ?? null,
          metadata: { billingReason: invoice.billing_reason, source: 'webhook_invoice' },
        });
      }
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice & { subscription?: string | { id: string } };
      const subId =
        typeof invoice.subscription === 'string'
          ? invoice.subscription
          : invoice.subscription?.id || null;
      const custId =
        typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id || null;
      const userId = await resolveUserIdFromStripeRefs({
        customerId: custId,
        subscriptionId: subId,
      });
      if (userId) {
        const subRow = await ensureUserSubscriptionRow(userId);
        await db
          .update(subscriptions)
          .set({ status: 'past_due', updatedAt: new Date() })
          .where(eq(subscriptions.userId, userId));

        await recordPaymentTransactionIdempotent({
          userId,
          subscriptionId: subRow.id,
          externalPaymentId: `${invoice.id}_failed_${event.id}`,
          stripeEventId: event.id,
          amountCents: invoice.amount_due ?? proCents,
          currency: invoice.currency || 'usd',
          status: 'failed',
          failureReason: 'Invoice charge failed or declined by issuing bank.',
          receiptUrl: invoice.hosted_invoice_url ?? null,
        });
      }
      break;
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const stripeSub = event.data.object as Stripe.Subscription;
      const custId =
        typeof stripeSub.customer === 'string' ? stripeSub.customer : stripeSub.customer.id;
      const userId = await resolveUserIdFromStripeRefs({
        metadataUserId: stripeSub.metadata?.userId,
        customerId: custId,
        subscriptionId: stripeSub.id,
      });
      if (userId) {
        await syncStripeSubscriptionRecord(userId, stripeSub, proCents);
      }
      break;
    }

    default:
      break;
  }

  await db
    .insert(webhookEvents)
    .values({
      provider: 'stripe',
      eventId: event.id,
      eventType: event.type,
    })
    .onConflictDoNothing({ target: webhookEvents.eventId });

  return { received: true, duplicate: false, eventType: event.type };
}

export async function cancelUserSubscription(userId: number) {
  const ent = await getUserEntitlements(userId);
  const sub = ent.subscription;
  if (!sub.stripeSubscriptionId) {
    throw new Error('No active paid Stripe subscription found to cancel.');
  }

  const stripe = getStripe();
  const updatedStripeSub = await stripe.subscriptions.update(sub.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });

  await syncStripeSubscriptionRecord(userId, updatedStripeSub, ent.plan.priceUsdCents || 199);
  return getUserEntitlements(userId);
}

export async function reactivateUserSubscription(userId: number) {
  const ent = await getUserEntitlements(userId);
  const sub = ent.subscription;
  if (!sub.stripeSubscriptionId) {
    throw new Error('No Stripe subscription available to reactivate.');
  }

  const stripe = getStripe();
  const updatedStripeSub = await stripe.subscriptions.update(sub.stripeSubscriptionId, {
    cancel_at_period_end: false,
  });

  await syncStripeSubscriptionRecord(userId, updatedStripeSub, ent.plan.priceUsdCents || 199);
  return getUserEntitlements(userId);
}

export async function createBillingPortalForUser(
  user: {
    id: number;
    stripeCustomerId: string | null;
  },
  returnUrl: string
): Promise<{ url: string }> {
  const stripe = getStripe();
  const ent = await getUserEntitlements(user.id);
  const customerId = user.stripeCustomerId || ent.subscription.stripeCustomerId;
  if (!customerId) {
    throw new Error('No billing customer profile exists yet. Subscribe to PRO first.');
  }

  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
  return { url: portal.url };
}

// ---------------------------------------------------------------------------
// Admin Plan, Limits & User Override Controls
// ---------------------------------------------------------------------------

export async function adminUpdatePlan(
  code: string,
  updates: {
    maxWatchedWallets?: number;
    monitorIntervalSeconds?: number;
    priceUsdCents?: number;
    stripePriceId?: string | null;
    description?: string;
    isActive?: boolean;
    features?: Partial<PlanFeaturesConfig>;
  }
) {
  await seedDefaultPlansIfEmpty();
  const [existing] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.code, code))
    .limit(1);

  if (!existing) throw new Error(`Plan '${code}' not found.`);

  const nextFeatures: PlanFeaturesConfig = {
    ...existing.features,
    ...(updates.features || {}),
  };

  const [updated] = await db
    .update(subscriptionPlans)
    .set({
      maxWatchedWallets:
        updates.maxWatchedWallets !== undefined
          ? Math.max(0, Math.min(1000, Math.floor(updates.maxWatchedWallets)))
          : existing.maxWatchedWallets,
      monitorIntervalSeconds:
        updates.monitorIntervalSeconds !== undefined
          ? Math.max(0, Math.min(3600, Math.floor(updates.monitorIntervalSeconds)))
          : existing.monitorIntervalSeconds,
      priceUsdCents:
        updates.priceUsdCents !== undefined
          ? Math.max(0, Math.floor(updates.priceUsdCents))
          : existing.priceUsdCents,
      stripePriceId:
        updates.stripePriceId !== undefined
          ? updates.stripePriceId?.trim() || null
          : existing.stripePriceId,
      description: updates.description !== undefined ? updates.description : existing.description,
      isActive: updates.isActive !== undefined ? updates.isActive : existing.isActive,
      features: nextFeatures,
      updatedAt: new Date(),
    })
    .where(eq(subscriptionPlans.code, code))
    .returning();

  return updated;
}

export async function adminListUsersOverview() {
  const [allUsers, allSubs, walletCounts] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)).limit(100),
    db.select().from(subscriptions),
    db
      .select({
        userId: watchedAddresses.userId,
        count: sql<number>`count(*)::int`,
      })
      .from(watchedAddresses)
      .groupBy(watchedAddresses.userId),
  ]);

  const subByUser = new Map(allSubs.map((s) => [s.userId, s]));
  const countByUser = new Map(walletCounts.map((c) => [c.userId, c.count]));

  return allUsers.map((u) => {
    const s = subByUser.get(u.id);
    return {
      id: u.id,
      email: u.email,
      role: u.role,
      preferredLanguage: u.preferredLanguage,
      createdAt: u.createdAt,
      planCode: s?.planCode ?? 'free',
      subscriptionStatus: s?.status ?? 'active',
      currentPeriodEnd: s?.currentPeriodEnd ?? null,
      cancelAtPeriodEnd: s?.cancelAtPeriodEnd ?? false,
      customMaxWatchedWallets: s?.customMaxWatchedWallets ?? null,
      watchedCount: countByUser.get(u.id) ?? 0,
    };
  });
}

export async function adminSetUserWalletLimit(
  targetUserId: number,
  customMaxWatchedWallets: number | null
) {
  await ensureUserSubscriptionRow(targetUserId);
  const sanitized =
    customMaxWatchedWallets === null
      ? null
      : Math.max(0, Math.min(1000, Math.floor(customMaxWatchedWallets)));

  const [updated] = await db
    .update(subscriptions)
    .set({
      customMaxWatchedWallets: sanitized,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.userId, targetUserId))
    .returning();

  return updated;
}
