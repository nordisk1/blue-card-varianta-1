import { createClient } from "npm:@supabase/supabase-js@2";

const SIGNATURE_TOLERANCE_SECONDS = 300;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function verifyStripeSignature(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(",").map((part) => part.split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || signatures.length === 0 || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > SIGNATURE_TOLERANCE_SECONDS) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signedPayload = `${timestamp}.${payload}`;
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedPayload)),
  );
  const expected = toHex(digest);
  return signatures.some((signature) => constantTimeEqual(signature, expected));
}

function idOf(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") {
    return value.id;
  }
  return null;
}

async function fetchStripeSubscription(subscriptionId: string, secretKey: string) {
  const response = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!response.ok) throw new Error(`Stripe subscription lookup failed (${response.status}).`);
  return await response.json();
}

async function cancelStripeSubscription(subscriptionId: string, secretKey: string) {
  const response = await fetch(
    `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
    { method: "DELETE", headers: { Authorization: `Bearer ${secretKey}` } },
  );
  if (!response.ok) throw new Error(`Stripe subscription cancellation failed (${response.status}).`);
}

async function saveSubscription(
  supabase: ReturnType<typeof createClient>,
  subscription: Record<string, unknown>,
  stripeSecretKey: string,
) {
  const metadata = subscription.metadata as Record<string, unknown> | undefined;
  const userId = metadata?.supabase_user_id;
  const subscriptionId = subscription.id;
  const status = subscription.status;
  const customerId = idOf(subscription.customer);
  const plan = metadata?.plan;
  if (
    plan !== "company" &&
    plan !== "company_marketplace" &&
    plan !== "marketplace_access" &&
    plan !== "unionist"
  ) return;
  if (typeof userId !== "string" || typeof subscriptionId !== "string" || typeof status !== "string") {
    throw new Error("Stripe subscription is missing required identifiers.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id, account_category, account_status, profile_completed, profession")
    .eq("user_id", userId)
    .maybeSingle();
  if (profileError) throw new Error(`Profile lookup failed: ${profileError.message}`);
  if (
    !profile ||
    (plan === "company" && profile.account_category !== "company") ||
    (plan === "company_marketplace" && profile.account_category !== "company") ||
    (plan === "unionist" && !profile.profile_completed)
  ) {
    throw new Error("Stripe subscription does not belong to an eligible profile.");
  }

  if (plan === "unionist") {
    const { data: verification, error: verificationError } = await supabase
      .from("blue_card_verification_applications")
      .select("review_status, profession")
      .eq("user_id", userId)
      .maybeSingle();
    if (verificationError) throw new Error(`Blue Card approval lookup failed: ${verificationError.message}`);
    if (
      verification?.review_status !== "approved" ||
      !verification.profession ||
      (profile.profession && verification.profession !== profile.profession)
    ) {
      throw new Error("Sindicat subscription requires an approved Blue Card verification.");
    }
  }

  const { data: currentSubscription, error: currentSubscriptionError } = await supabase
    .from("company_subscriptions")
    .select("stripe_subscription_id, status, plan")
    .eq("user_id", userId)
    .eq("plan", plan)
    .maybeSingle();
  if (currentSubscriptionError) {
    throw new Error(`Current subscription lookup failed: ${currentSubscriptionError.message}`);
  }

  if (currentSubscription?.stripe_subscription_id && currentSubscription.stripe_subscription_id !== subscriptionId) {
    if (status !== "active") return;
    await cancelStripeSubscription(currentSubscription.stripe_subscription_id, stripeSecretKey);
  }

  if (plan === "unionist" && status === "active") {
    const { data: marketplaceSubscriptions, error: marketplaceLookupError } = await supabase
      .from("company_subscriptions")
      .select("stripe_subscription_id")
      .eq("user_id", userId)
      .in("plan", ["company", "marketplace_access", "company_marketplace"])
      .in("status", ["active", "trialing", "past_due", "unpaid"]);
    if (marketplaceLookupError) throw new Error(`Marketplace subscription lookup failed: ${marketplaceLookupError.message}`);
    for (const existing of marketplaceSubscriptions ?? []) {
      if (existing.stripe_subscription_id && existing.stripe_subscription_id !== subscriptionId) {
        await cancelStripeSubscription(existing.stripe_subscription_id, stripeSecretKey);
      }
    }
  }
  const periodEnd = typeof subscription.current_period_end === "number"
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;
  const periodStart = typeof subscription.current_period_start === "number"
    ? new Date(subscription.current_period_start * 1000).toISOString()
    : null;

  const { error: subscriptionError } = await supabase
    .from("company_subscriptions")
    .upsert({
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      plan,
      status,
      current_period_start: periodStart,
      current_period_end: periodEnd,
      cancel_at_period_end: subscription.cancel_at_period_end === true,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,plan" });
  if (subscriptionError) throw new Error(`Subscription save failed: ${subscriptionError.message}`);

  const { data: subscriptions, error: subscriptionsError } = await supabase
    .from("company_subscriptions")
    .select("plan, status, current_period_end")
    .eq("user_id", userId);
  if (subscriptionsError) throw new Error(`Subscription entitlement lookup failed: ${subscriptionsError.message}`);

  const hasActiveMarketplace = (subscriptions ?? []).some((item) =>
    ["active", "trialing"].includes(item.status) &&
    (!item.current_period_end || new Date(item.current_period_end).getTime() > Date.now()) &&
    ["marketplace_access", "company_marketplace", "unionist"].includes(item.plan),
  );
  const hasActiveCompany = (subscriptions ?? []).some((item) =>
    ["active", "trialing"].includes(item.status) &&
    (!item.current_period_end || new Date(item.current_period_end).getTime() > Date.now()) &&
    ["company", "company_marketplace", "unionist"].includes(item.plan),
  );
  const companyPlans = (subscriptions ?? []).filter((item) =>
    ["company", "company_marketplace", "unionist"].includes(item.plan),
  );
  const companyStatus = hasActiveCompany
    ? "active"
    : companyPlans.some((item) => ["past_due", "unpaid"].includes(item.status))
      ? "past_due"
      : companyPlans.some((item) => ["incomplete", "incomplete_expired"].includes(item.status))
        ? "pending_payment"
        : "canceled";
  const profileUpdate: Record<string, unknown> = { marketplace_access: hasActiveMarketplace };
  if (profile.account_category === "company") {
    profileUpdate.account_status = companyStatus;
  }
  const { error: activationError } = await supabase
    .from("profiles")
    .update(profileUpdate)
    .eq("user_id", userId)
    .eq("account_category", profile.account_category);
  if (activationError) throw new Error(`Marketplace access update failed: ${activationError.message}`);
}

async function saveBlueCardSubscription(
  supabase: ReturnType<typeof createClient>,
  subscription: Record<string, unknown>,
  stripeSecretKey: string,
) {
  const metadata = subscription.metadata as Record<string, unknown> | undefined;
  const userId = metadata?.supabase_user_id;
  const subscriptionId = subscription.id;
  const status = subscription.status;
  const customerId = idOf(subscription.customer);
  const plan = metadata?.plan;
  if (plan !== "blue_card" && plan !== "unionist") return;
  if (typeof userId !== "string" || typeof subscriptionId !== "string" || typeof status !== "string") {
    throw new Error("Blue Card Stripe subscription is missing required identifiers.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id, account_category, profession")
    .eq("user_id", userId)
    .maybeSingle();
  if (profileError) throw new Error(`Blue Card profile lookup failed: ${profileError.message}`);
  if (!profile) {
    throw new Error("Blue Card subscription must belong to an existing profile.");
  }
  const { data: verification, error: verificationError } = await supabase
    .from("blue_card_verification_applications")
    .select("review_status, profession")
    .eq("user_id", userId)
    .maybeSingle();
  if (verificationError) throw new Error(`Blue Card approval lookup failed: ${verificationError.message}`);
  if (
    verification?.review_status !== "approved" ||
    !verification.profession ||
    (profile.profession && verification.profession !== profile.profession)
  ) {
    throw new Error("Blue Card subscription requires an approved verification.");
  }

  const { data: currentSubscription, error: currentError } = await supabase
    .from("blue_card_subscriptions")
    .select("stripe_subscription_id, status, plan")
    .eq("user_id", userId)
    .maybeSingle();
  if (currentError) throw new Error(`Blue Card subscription lookup failed: ${currentError.message}`);

  if (currentSubscription?.stripe_subscription_id && currentSubscription.stripe_subscription_id !== subscriptionId) {
    if (status !== "active") return;
    if (currentSubscription.plan === "unionist" && plan === "blue_card") {
      await cancelStripeSubscription(subscriptionId, stripeSecretKey);
      return;
    }
    if (["active", "trialing", "past_due", "unpaid"].includes(currentSubscription.status)) {
      await cancelStripeSubscription(currentSubscription.stripe_subscription_id, stripeSecretKey);
    }
  }

  const periodStart = typeof subscription.current_period_start === "number"
    ? new Date(subscription.current_period_start * 1000).toISOString()
    : null;
  const periodEnd = typeof subscription.current_period_end === "number"
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;
  const { error: saveError } = await supabase
    .from("blue_card_subscriptions")
    .upsert({
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      plan,
      status,
      current_period_start: periodStart,
      current_period_end: periodEnd,
      cancel_at_period_end: subscription.cancel_at_period_end === true,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
  if (saveError) throw new Error(`Blue Card subscription save failed: ${saveError.message}`);

  const isActive = status === "active";
  const { data: companySubscriptions, error: companySubscriptionsError } = await supabase
    .from("company_subscriptions")
    .select("plan, status, current_period_end")
    .eq("user_id", userId);
  if (companySubscriptionsError) throw new Error(`Marketplace entitlement lookup failed: ${companySubscriptionsError.message}`);
  const hasMarketplacePlan = (companySubscriptions ?? []).some((item) =>
    ["active", "trialing"].includes(item.status) &&
    (!item.current_period_end || new Date(item.current_period_end).getTime() > Date.now()) &&
    ["marketplace_access", "company_marketplace", "unionist"].includes(item.plan),
  );
  const { error: profileUpdateError } = await supabase
    .from("profiles")
    .update({
      blue_card_active: isActive,
      marketplace_access: hasMarketplacePlan,
    })
    .eq("user_id", userId);
  if (profileUpdateError) throw new Error(`Blue Card entitlement update failed: ${profileUpdateError.message}`);

  if (isActive) {
    const { error: membershipError } = await supabase
      .from("blue_card_members")
      .upsert({ user_id: userId }, { onConflict: "user_id" });
    if (membershipError) throw new Error(`Blue Card membership activation failed: ${membershipError.message}`);
  } else {
    const { error: membershipError } = await supabase
      .from("blue_card_members")
      .delete()
      .eq("user_id", userId);
    if (membershipError) throw new Error(`Blue Card membership revocation failed: ${membershipError.message}`);
  }
}

async function savePhysicalBlueCardOrder(
  supabase: ReturnType<typeof createClient>,
  checkout: Record<string, unknown>,
) {
  const metadata = checkout.metadata as Record<string, unknown> | undefined;
  if (metadata?.plan !== "blue_card_physical") return;
  const orderId = metadata.order_id;
  const userId = metadata.supabase_user_id;
  const orderType = metadata.order_type;
  const checkoutId = checkout.id;
  const paymentIntentId = idOf(checkout.payment_intent);
  if (
    typeof orderId !== "string" ||
    typeof userId !== "string" ||
    (orderType !== "initial" && orderType !== "replacement") ||
    typeof checkoutId !== "string" ||
    checkout.client_reference_id !== userId
  ) {
    throw new Error("Physical Blue Card checkout is missing valid order metadata.");
  }
  if (checkout.payment_status !== "paid") return;
  if (checkout.currency !== "ron" || checkout.amount_total !== 8000) {
    throw new Error("Physical Blue Card checkout amount does not match the configured 80 RON price.");
  }

  const { data: order, error: orderError } = await supabase
    .from("blue_card_physical_orders")
    .select("id, user_id, order_type, stripe_checkout_session_id, status")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError) throw new Error(`Physical Blue Card order lookup failed: ${orderError.message}`);
  if (
    !order ||
    order.user_id !== userId ||
    order.order_type !== orderType ||
    order.stripe_checkout_session_id !== checkoutId
  ) {
    throw new Error("Physical Blue Card payment does not match an existing order.");
  }
  if (order.status === "paid" || order.status === "fulfilled") return;
  if (order.status !== "pending_payment") {
    throw new Error("Physical Blue Card order is not awaiting payment.");
  }

  const { error: updateError } = await supabase
    .from("blue_card_physical_orders")
    .update({
      stripe_checkout_session_id: checkoutId,
      stripe_payment_intent_id: paymentIntentId,
      status: "paid",
      paid_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("user_id", userId)
    .eq("status", "pending_payment");
  if (updateError) throw new Error(`Physical Blue Card order activation failed: ${updateError.message}`);
}

async function cancelExpiredPhysicalBlueCardOrder(
  supabase: ReturnType<typeof createClient>,
  checkout: Record<string, unknown>,
) {
  const metadata = checkout.metadata as Record<string, unknown> | undefined;
  if (metadata?.plan !== "blue_card_physical") return;
  const orderId = metadata.order_id;
  const userId = metadata.supabase_user_id;
  if (
    typeof orderId !== "string" ||
    typeof userId !== "string" ||
    typeof checkout.id !== "string"
  ) {
    throw new Error("Expired physical Blue Card checkout is missing order metadata.");
  }
  const { error } = await supabase
    .from("blue_card_physical_orders")
    .update({ status: "cancelled" })
    .eq("id", orderId)
    .eq("user_id", userId)
    .eq("stripe_checkout_session_id", checkout.id)
    .eq("status", "pending_payment");
  if (error) throw new Error(`Expired physical Blue Card order update failed: ${error.message}`);
}

// Credits the buyer's referrer when a subscription becomes active. The RPC is
// idempotent per Stripe subscription, so calling it on every active event is
// safe. Failures here must NOT break payment processing: we log and continue.
async function awardReferralPoints(
  supabase: ReturnType<typeof createClient>,
  buyerUserId: string,
  plan: string,
  stripeSubscriptionId: string,
) {
  if (!buyerUserId || !plan || !stripeSubscriptionId) return;
  const { error } = await supabase.rpc("award_referral_points", {
    p_buyer_user_id: buyerUserId,
    p_plan: plan,
    p_stripe_subscription_id: stripeSubscriptionId,
  });
  if (error) {
    console.error(`Affiliate referral award failed for plan ${plan}: ${error.message}`);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const signature = req.headers.get("stripe-signature");
    if (!webhookSecret || !stripeSecretKey || !supabaseUrl || !serviceRoleKey || !signature) {
      console.error("Stripe webhook configuration or signature is missing.");
      return jsonResponse({ error: "Webhook configuration is incomplete." }, 503);
    }

    const rawBody = await req.text();
    if (!(await verifyStripeSignature(rawBody, signature, webhookSecret))) {
      return jsonResponse({ error: "Invalid Stripe signature." }, 400);
    }

    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: { object?: Record<string, unknown> };
    };
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (event.type === "checkout.session.completed") {
      const checkout = event.data?.object;
      if (checkout?.mode === "payment") {
        await savePhysicalBlueCardOrder(supabase, checkout);
      } else if (checkout?.mode === "subscription") {
        const subscriptionId = idOf(checkout.subscription);
        const checkoutMetadata = checkout.metadata as Record<string, unknown> | undefined;
        if (
          checkoutMetadata?.plan !== "company" &&
          checkoutMetadata?.plan !== "company_marketplace" &&
          checkoutMetadata?.plan !== "marketplace_access" &&
          checkoutMetadata?.plan !== "blue_card" &&
          checkoutMetadata?.plan !== "unionist"
        ) {
          return jsonResponse({ received: true });
        }
        const checkoutUserId = checkoutMetadata.supabase_user_id;
        if (!subscriptionId || typeof checkoutUserId !== "string") {
          return jsonResponse({ error: "Checkout session is missing subscription metadata." }, 400);
        }
        const subscription = await fetchStripeSubscription(subscriptionId, stripeSecretKey);
        const subscriptionMetadata = subscription.metadata as Record<string, unknown> | undefined;
        const subscriptionUserId = subscriptionMetadata?.supabase_user_id;
        if (
          subscriptionUserId !== checkoutUserId ||
          subscriptionMetadata?.plan !== checkoutMetadata.plan
        ) {
          return jsonResponse({ error: "Subscription metadata does not match the checkout session." }, 400);
        }
        if (checkoutMetadata.plan === "blue_card") {
          await saveBlueCardSubscription(supabase, subscription, stripeSecretKey);
        } else if (checkoutMetadata.plan === "unionist") {
          await saveSubscription(supabase, subscription, stripeSecretKey);
          await saveBlueCardSubscription(supabase, subscription, stripeSecretKey);
        } else {
          await saveSubscription(supabase, subscription, stripeSecretKey);
        }
        // Award the buyer's referrer once the subscription is active.
        if (subscription.status === "active") {
          await awardReferralPoints(supabase, checkoutUserId, String(checkoutMetadata.plan), subscription.id);
        }
      }
    } else if (event.type === "checkout.session.expired") {
      const checkout = event.data?.object;
      if (checkout) await cancelExpiredPhysicalBlueCardOrder(supabase, checkout);
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = event.data?.object;
      const subscriptionId = idOf(subscription?.id);
      if (subscriptionId) {
        const subscription = await fetchStripeSubscription(subscriptionId, stripeSecretKey);
        const metadata = subscription.metadata as Record<string, unknown> | undefined;
        if (metadata?.plan === "blue_card") {
          await saveBlueCardSubscription(supabase, subscription, stripeSecretKey);
        } else if (metadata?.plan === "unionist") {
          await saveSubscription(supabase, subscription, stripeSecretKey);
          await saveBlueCardSubscription(supabase, subscription, stripeSecretKey);
        } else {
          await saveSubscription(supabase, subscription, stripeSecretKey);
        }
        // Award the buyer's referrer once the subscription is active.
        const subscriptionUserId = typeof metadata?.supabase_user_id === "string" ? metadata.supabase_user_id : null;
        const subscriptionPlan = typeof metadata?.plan === "string" ? metadata.plan : null;
        if (subscription.status === "active" && subscriptionUserId && subscriptionPlan) {
          await awardReferralPoints(supabase, subscriptionUserId, subscriptionPlan, subscription.id);
        }
      }
    }

    return jsonResponse({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed", error instanceof Error ? error.message : error);
    return jsonResponse({ error: "Webhook event could not be processed." }, 500);
  }
});
