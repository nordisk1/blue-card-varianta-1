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

  let orderId: string | null = null;
  let serviceClient: ReturnType<typeof createClient> | null = null;
  try {
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return jsonResponse({ error: "Autentificarea este necesară." }, 401, allowedOrigin);
    const body = await req.json();
    const deliveryAddress = typeof body.deliveryAddress === "string" ? body.deliveryAddress.trim() : "";
    const requestedType = body.orderType;
    const lostCardDeclared = body.lostCardDeclared === true;
    if (deliveryAddress.length < 8 || deliveryAddress.length > 500) {
      return jsonResponse({ error: "Introdu o adresă completă de livrare." }, 400, allowedOrigin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const priceId = Deno.env.get("STRIPE_BLUE_CARD_PHYSICAL_PRICE_ID");
    if (!supabaseUrl || !serviceRoleKey || !stripeSecretKey || !priceId) {
      console.error("Physical Blue Card checkout configuration is incomplete.");
      return jsonResponse({ error: "Plata cardului fizic nu este configurată încă." }, 503, allowedOrigin);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    serviceClient = supabase;
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const user = userData.user;
    if (userError || !user?.email) return jsonResponse({ error: "Sesiunea nu este validă." }, 401, allowedOrigin);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_category, blue_card_active")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) {
      console.error("Physical card eligibility lookup failed", profileError.message);
      return jsonResponse({ error: "Eligibilitatea pentru cardul fizic nu a putut fi verificată." }, 500, allowedOrigin);
    }
    if (!profile || !profile.blue_card_active) {
      return jsonResponse({ error: "Cardul fizic este disponibil numai membrilor Blue Card activi." }, 403, allowedOrigin);
    }

    const [{ data: orders, error: ordersError }, { data: pendingOrders, error: pendingError }] =
      await Promise.all([
        supabase.from("blue_card_physical_orders").select("order_type, status")
          .eq("user_id", user.id).in("status", ["paid", "fulfilled"]),
        supabase.from("blue_card_physical_orders").select("id")
          .eq("user_id", user.id).eq("status", "pending_payment").limit(1),
      ]);
    if (ordersError || pendingError) {
      console.error("Physical card order lookup failed", ordersError?.message ?? pendingError?.message);
      return jsonResponse({ error: "Comenzile cardului fizic nu au putut fi verificate." }, 500, allowedOrigin);
    }
    if (pendingOrders?.length) {
      return jsonResponse({ error: "Ai deja o comandă cu plata în așteptare." }, 409, allowedOrigin);
    }

    const hasPreviousCard = (orders ?? []).length > 0;
    const orderType = hasPreviousCard ? "replacement" : "initial";
    if (requestedType !== orderType || (orderType === "replacement" && !lostCardDeclared)) {
      return jsonResponse({
        error: orderType === "replacement"
          ? "Declară pierderea cardului pentru a solicita un înlocuitor."
          : "Nu este necesară o înlocuire pentru primul card.",
      }, 400, allowedOrigin);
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
      price.unit_amount !== 8000 ||
      price.recurring
    ) {
      console.error("Physical Blue Card Stripe Price must be active, one-time, and 80 RON.");
      return jsonResponse({ error: "Prețul cardului fizic este configurat incorect." }, 503, allowedOrigin);
    }

    const { data: order, error: insertError } = await supabase
      .from("blue_card_physical_orders")
      .insert({
        user_id: user.id,
        order_type: orderType,
        delivery_address: deliveryAddress,
        lost_card_declared: lostCardDeclared,
      })
      .select("id")
      .single();
    if (insertError || !order) {
      console.error("Physical Blue Card order insert failed", insertError?.message);
      if (insertError?.code === "23505") {
        return jsonResponse({ error: "Ai deja o comandă cu plata în așteptare." }, 409, allowedOrigin);
      }
      return jsonResponse({ error: "Comanda cardului fizic nu a putut fi pregătită." }, 500, allowedOrigin);
    }
    orderId = order.id;

    const form = new URLSearchParams({
      mode: "payment",
      "payment_method_types[0]": "card",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      client_reference_id: user.id,
      customer_email: user.email,
      success_url: `${siteOrigin}/blue-card?physical=success`,
      cancel_url: `${siteOrigin}/blue-card?physical=cancelled&order=${orderId}`,
      "metadata[plan]": "blue_card_physical",
      "metadata[supabase_user_id]": user.id,
      "metadata[order_id]": orderId,
      "metadata[order_type]": orderType,
    });

    const checkoutResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `******`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `blue-card-physical-${orderId}`,
      },
      body: form,
    });
    const checkout = await checkoutResponse.json();
    if (!checkoutResponse.ok || typeof checkout.url !== "string") {
      console.error("Physical Blue Card Checkout creation failed", checkout.error?.type ?? checkoutResponse.status);
      await supabase.from("blue_card_physical_orders").update({ status: "cancelled" }).eq("id", orderId);
      return jsonResponse({ error: "Sesiunea de plată nu a putut fi creată. Încearcă din nou." }, 502, allowedOrigin);
    }

    const { error: sessionUpdateError } = await supabase
      .from("blue_card_physical_orders")
      .update({ stripe_checkout_session_id: checkout.id })
      .eq("id", orderId);
    if (sessionUpdateError) {
      console.error("Physical Blue Card Checkout session could not be saved", sessionUpdateError.message);
      const { error: cancelError } = await supabase
        .from("blue_card_physical_orders")
        .update({ status: "cancelled" })
        .eq("id", orderId)
        .eq("status", "pending_payment");
      if (cancelError) console.error("Physical Blue Card orphan order cleanup failed", cancelError.message);
      return jsonResponse({ error: "Comanda a fost creată, dar plata nu a putut fi asociată. Contactează suportul." }, 500, allowedOrigin);
    }
    return jsonResponse({ url: checkout.url }, 200, allowedOrigin);
  } catch (error) {
    console.error("Unexpected physical Blue Card checkout error", error instanceof Error ? error.message : error);
    if (serviceClient && orderId) {
      const { error: cleanupError } = await serviceClient
        .from("blue_card_physical_orders")
        .update({ status: "cancelled" })
        .eq("id", orderId)
        .eq("status", "pending_payment");
      if (cleanupError) console.error("Physical Blue Card failed-checkout cleanup failed", cleanupError.message);
    }
    return jsonResponse({ error: "A apărut o eroare la pregătirea plății cardului fizic." }, 500, allowedOrigin);
  }
});
