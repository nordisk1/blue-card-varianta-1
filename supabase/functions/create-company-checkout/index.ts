import { createClient } from "npm:@supabase/supabase-js@2";

function jsonResponse(body: unknown, status = 200, origin = "*") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  const siteUrl = Deno.env.get("SITE_URL");
  const siteOrigin = siteUrl ? new URL(siteUrl).origin : "";
  const requestOrigin = req.headers.get("Origin") ?? "";
  const allowedOrigin = siteOrigin && requestOrigin === siteOrigin ? siteOrigin : "null";

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    } });
  }
  if (req.method !== "POST") return jsonResponse({ error: "Metoda nu este permisă." }, 405, allowedOrigin);
  if (!siteOrigin || requestOrigin !== siteOrigin) {
    return jsonResponse({ error: "Originea cererii nu este permisă." }, 403, allowedOrigin);
  }

  try {
    let requestBody: { plan?: unknown; referral_code?: unknown };
    try {
      requestBody = await req.json();
    } catch {
      return jsonResponse({ error: "Corpul cererii nu este valid." }, 400, allowedOrigin);
    }
    const checkoutPlan = requestBody?.plan ?? "company";
    const referralCode =
      typeof requestBody?.referral_code === "string" ? requestBody.referral_code.trim() : null;
    if (
      checkoutPlan !== "company" &&
      checkoutPlan !== "company_marketplace" &&
      checkoutPlan !== "marketplace_access" &&
      checkoutPlan !== "unionist"
    ) {
      return jsonResponse({ error: "Planul solicitat nu este valid." }, 400, allowedOrigin);
    }

    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return jsonResponse({ error: "Autentificarea este necesară." }, 401, allowedOrigin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const configuredPriceId = checkoutPlan === "unionist"
      ? Deno.env.get("STRIPE_UNIONIST_PRICE_ID")
      : checkoutPlan === "company_marketplace" || checkoutPlan === "marketplace_access"
        ? Deno.env.get("STRIPE_COMPANY_MARKETPLACE_PRICE_ID")
        : null;
    if (
      !supabaseUrl ||
      !serviceRoleKey ||
      !stripeSecretKey ||
      (checkoutPlan !== "company" && !configuredPriceId)
    ) {
      console.error("Company checkout configuration is incomplete.");
      return jsonResponse({ error: "Plata nu este configurată încă. Te rugăm să revii mai târziu." }, 503, allowedOrigin);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const user = userData.user;
    if (userError || !user) return jsonResponse({ error: "Sesiunea nu este validă." }, 401, allowedOrigin);
    if (!user.email) return jsonResponse({ error: "Contul trebuie să aibă o adresă de email validă." }, 400, allowedOrigin);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_category, account_status, profile_completed, marketplace_access, profession")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) {
      console.error("Company profile lookup failed", profileError.message);
      return jsonResponse({ error: "Profilul nu a putut fi verificat." }, 500, allowedOrigin);
    }
    if (!profile || !profile.profile_completed) {
      return jsonResponse({ error: "Este necesar un profil complet pentru acest abonament." }, 403, allowedOrigin);
    }
    if (
      checkoutPlan !== "marketplace_access" &&
      checkoutPlan !== "unionist" &&
      profile.account_category !== "company"
    ) {
      return jsonResponse({ error: "Acest abonament de firmă este disponibil numai conturilor de firmă." }, 403, allowedOrigin);
    }
    if (
      (checkoutPlan === "marketplace_access" || checkoutPlan === "company_marketplace") &&
      profile.account_status !== "active"
    ) {
      return jsonResponse({ error: "Contul trebuie să fie activ înainte de activarea publicării în Marketplace." }, 409, allowedOrigin);
    }
    if (checkoutPlan === "unionist") {
      const { data: verification, error: verificationError } = await supabase
        .from("blue_card_verification_applications")
        .select("review_status, profession")
        .eq("user_id", user.id)
        .maybeSingle();
      if (verificationError) {
        console.error("Union plan eligibility lookup failed", verificationError.message);
        return jsonResponse({ error: "Verificarea Blue Card nu a putut fi confirmată." }, 500, allowedOrigin);
      }
      if (
        verification?.review_status !== "approved" ||
        !verification.profession ||
        (profile.profession && verification.profession !== profile.profession)
      ) {
        return jsonResponse({ error: "Completează verificarea Blue Card și așteaptă aprobarea administratorului." }, 403, allowedOrigin);
      }
    }
    if (checkoutPlan === "company" && profile.account_status === "active") {
      return jsonResponse({ error: "Contul firmei este deja activ." }, 409, allowedOrigin);
    }
    if (checkoutPlan === "company_marketplace" && profile.account_status !== "active") {
      return jsonResponse({ error: "Activează mai întâi contul de firmă." }, 409, allowedOrigin);
    }
    if (
      (checkoutPlan === "company_marketplace" || checkoutPlan === "marketplace_access") &&
      profile.marketplace_access
    ) {
      return jsonResponse({ error: "Accesul de publicare în Marketplace este deja activ." }, 409, allowedOrigin);
    }

    if (checkoutPlan !== "company") {
      const priceResponse = await fetch(
        `https://api.stripe.com/v1/prices/${encodeURIComponent(configuredPriceId!)}`,
        { headers: { Authorization: `Bearer ${stripeSecretKey}` } },
      );
      const price = await priceResponse.json();
      if (
        !priceResponse.ok ||
        price.active !== true ||
        price.currency !== "ron" ||
        price.unit_amount !== (checkoutPlan === "unionist" ? 15000 : 2000) ||
        price.recurring?.interval !== "month" ||
        price.recurring?.interval_count !== 1
      ) {
        console.error(`Configured ${checkoutPlan} Stripe Price has an invalid amount or billing interval.`);
        return jsonResponse({ error: "Prețul acestui abonament este configurat incorect." }, 503, allowedOrigin);
      }
    }

    // Persist referral attribution (?ref=COD) before creating the Stripe session.
    // First-touch wins inside the RPC; invalid/self codes are ignored.
    if (referralCode) {
      const { error: attributionError } = await supabase.rpc("record_referral_attribution", {
        p_user_id: user.id,
        p_referral_code: referralCode,
      });
      if (attributionError) {
        console.warn("Referral attribution failed:", attributionError.message);
      }
    }

    const form = new URLSearchParams({
      mode: "subscription",
      "line_items[0][quantity]": "1",
      "client_reference_id": user.id,
      "customer_email": user.email ?? "",
      "success_url": `${siteOrigin}/cont?payment=success`,
      "cancel_url": `${siteOrigin}/solicita?plan=${checkoutPlan === "unionist" ? "unionist" : checkoutPlan === "company_marketplace" ? "company-marketplace" : checkoutPlan === "marketplace_access" ? "marketplace" : "company"}&payment=cancelled`,
      "metadata[supabase_user_id]": user.id,
      "metadata[plan]": checkoutPlan,
      "subscription_data[metadata][supabase_user_id]": user.id,
      "subscription_data[metadata][plan]": checkoutPlan,
    });
    if (checkoutPlan === "company") {
      form.set("line_items[0][price_data][currency]", "ron");
      form.set("line_items[0][price_data][unit_amount]", "500");
      form.set("line_items[0][price_data][recurring][interval]", "month");
      form.set("line_items[0][price_data][product_data][name]", "Cont firmă Blue Card");
    } else {
      form.set("line_items[0][price]", configuredPriceId!);
    }

    const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: form,
    });
    const checkout = await stripeResponse.json();
    if (!stripeResponse.ok || typeof checkout.url !== "string") {
      console.error("Stripe Checkout session creation failed", checkout.error?.type ?? stripeResponse.status);
      return jsonResponse({ error: "Sesiunea de plată nu a putut fi creată. Încearcă din nou." }, 502, allowedOrigin);
    }

    return jsonResponse({ url: checkout.url }, 200, allowedOrigin);
  } catch (error) {
    console.error("Unexpected company checkout error", error instanceof Error ? error.message : error);
    return jsonResponse({ error: "A apărut o eroare la pregătirea plății." }, 500, allowedOrigin);
  }
});
