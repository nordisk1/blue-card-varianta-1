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
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }
  if (req.method !== "POST") return jsonResponse({ error: "Metoda nu este permisă." }, 405, allowedOrigin);
  if (!siteOrigin || requestOrigin !== siteOrigin) {
    return jsonResponse({ error: "Originea cererii nu este permisă." }, 403, allowedOrigin);
  }

  try {
    let referralCode: string | null = null;
    try {
      const parsedBody = await req.json();
      if (parsedBody && typeof parsedBody.referral_code === "string") {
        referralCode = parsedBody.referral_code.trim();
      }
    } catch {
      // No JSON body or invalid JSON; referral attribution is optional.
    }

    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return jsonResponse({ error: "Autentificarea este necesară." }, 401, allowedOrigin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const priceId = Deno.env.get("STRIPE_BLUE_CARD_PRICE_ID");
    if (!supabaseUrl || !serviceRoleKey || !stripeSecretKey || !priceId) {
      console.error("Blue Card checkout configuration is incomplete.");
      return jsonResponse({ error: "Plata Blue Card nu este configurată încă." }, 503, allowedOrigin);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const user = userData.user;
    if (userError || !user) return jsonResponse({ error: "Sesiunea nu este validă." }, 401, allowedOrigin);
    if (!user.email) return jsonResponse({ error: "Contul trebuie să aibă o adresă de email validă." }, 400, allowedOrigin);

    const [{ data: profile, error: profileError }, { data: verification, error: verificationError }] =
      await Promise.all([
        supabase
      .from("profiles")
      .select("account_category, profile_completed, blue_card_active, profession")
      .eq("user_id", user.id)
      .maybeSingle(),
        supabase
          .from("blue_card_verification_applications")
          .select("review_status, profession")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);
    if (profileError || verificationError) {
      console.error("Blue Card eligibility lookup failed", profileError?.message ?? verificationError?.message);
      return jsonResponse({ error: "Profilul nu a putut fi verificat." }, 500, allowedOrigin);
    }
    if (!profile || !profile.profile_completed) {
      return jsonResponse({ error: "Este necesar un profil complet pentru a solicita Blue Card." }, 403, allowedOrigin);
    }
    if (profile.blue_card_active) {
      return jsonResponse({ error: "Blue Card este deja activ pentru acest profil." }, 409, allowedOrigin);
    }
    if (
      verification?.review_status !== "approved" ||
      !verification.profession ||
      (profile.profession && verification.profession !== profile.profession)
    ) {
      return jsonResponse({ error: "Completează verificarea și așteaptă aprobarea administratorului înainte de plată." }, 403, allowedOrigin);
    }

    const priceResponse = await fetch(
      `https://api.stripe.com/v1/prices/${encodeURIComponent(priceId)}`,
      { headers: { Authorization: `Bearer ${stripeSecretKey}` } },
    );
    const price = await priceResponse.json();
    if (
      !priceResponse.ok ||
      price.active !== true ||
      price.currency !== "ron" ||
      price.unit_amount !== 10000 ||
      price.recurring?.interval !== "month" ||
      price.recurring?.interval_count !== 1
    ) {
      console.error("Configured Blue Card Stripe Price must be active, 100 RON, and monthly.");
      return jsonResponse({ error: "Prețul Blue Card este configurat incorect." }, 503, allowedOrigin);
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
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      "client_reference_id": user.id,
      "customer_email": user.email,
      "success_url": `${siteOrigin}/blue-card?payment=success`,
      "cancel_url": `${siteOrigin}/blue-card?payment=cancelled`,
      "metadata[supabase_user_id]": user.id,
      "metadata[plan]": "blue_card",
      "subscription_data[metadata][supabase_user_id]": user.id,
      "subscription_data[metadata][plan]": "blue_card",
    });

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
      console.error("Stripe Blue Card Checkout session creation failed", checkout.error?.type ?? stripeResponse.status);
      return jsonResponse({ error: "Sesiunea de plată nu a putut fi creată. Încearcă din nou." }, 502, allowedOrigin);
    }

    return jsonResponse({ url: checkout.url }, 200, allowedOrigin);
  } catch (error) {
    console.error("Unexpected Blue Card checkout error", error instanceof Error ? error.message : error);
    return jsonResponse({ error: "A apărut o eroare la pregătirea plății Blue Card." }, 500, allowedOrigin);
  }
});
