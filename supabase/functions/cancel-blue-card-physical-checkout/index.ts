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
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return jsonResponse({ error: "Autentificarea este necesară." }, 401, allowedOrigin);
    const body = await req.json();
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
      return jsonResponse({ error: "Comanda cardului fizic nu este validă." }, 400, allowedOrigin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!supabaseUrl || !serviceRoleKey || !stripeSecretKey) {
      console.error("Physical Blue Card cancellation configuration is incomplete.");
      return jsonResponse({ error: "Anularea comenzii nu este configurată." }, 503, allowedOrigin);
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const user = userData.user;
    if (userError || !user) return jsonResponse({ error: "Sesiunea nu este validă." }, 401, allowedOrigin);

    const { data: order, error: orderError } = await supabase
      .from("blue_card_physical_orders")
      .select("id, user_id, stripe_checkout_session_id, status")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (orderError) {
      console.error("Physical Blue Card cancellation lookup failed", orderError.message);
      return jsonResponse({ error: "Comanda nu a putut fi verificată." }, 500, allowedOrigin);
    }
    if (!order) return jsonResponse({ error: "Comanda nu a fost găsită." }, 404, allowedOrigin);
    if (order.status === "cancelled") return jsonResponse({ cancelled: true }, 200, allowedOrigin);
    if (order.status !== "pending_payment" || !order.stripe_checkout_session_id) {
      return jsonResponse({ error: "Comanda nu mai poate fi anulată din această pagină." }, 409, allowedOrigin);
    }

    const sessionResponse = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(order.stripe_checkout_session_id)}`,
      { headers: { Authorization: `Bearer ${stripeSecretKey}` } },
    );
    const session = await sessionResponse.json();
    if (!sessionResponse.ok) {
      console.error("Physical Blue Card Stripe session lookup failed", sessionResponse.status);
      return jsonResponse({ error: "Sesiunea de plată nu a putut fi verificată." }, 502, allowedOrigin);
    }
    if (session.status === "complete" && session.payment_status === "paid") {
      return jsonResponse({ error: "Plata a fost deja confirmată. Reîncarcă pagina pentru actualizarea comenzii." }, 409, allowedOrigin);
    }
    if (session.status === "open") {
      const expireResponse = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(order.stripe_checkout_session_id)}/expire`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${stripeSecretKey}` },
        },
      );
      if (!expireResponse.ok) {
        console.error("Physical Blue Card Stripe session expiration failed", expireResponse.status);
        return jsonResponse({ error: "Sesiunea Stripe nu a putut fi închisă. Încearcă din nou." }, 502, allowedOrigin);
      }
    } else if (session.status !== "expired") {
      return jsonResponse({ error: "Sesiunea Stripe nu se află într-o stare anulabilă." }, 409, allowedOrigin);
    }

    const { error: updateError } = await supabase
      .from("blue_card_physical_orders")
      .update({ status: "cancelled" })
      .eq("id", order.id)
      .eq("user_id", user.id)
      .eq("status", "pending_payment");
    if (updateError) {
      console.error("Physical Blue Card order cancellation failed", updateError.message);
      return jsonResponse({ error: "Comanda nu a putut fi anulată în platformă." }, 500, allowedOrigin);
    }
    return jsonResponse({ cancelled: true }, 200, allowedOrigin);
  } catch (error) {
    console.error("Unexpected physical Blue Card cancellation error", error instanceof Error ? error.message : error);
    return jsonResponse({ error: "A apărut o eroare la anularea comenzii." }, 500, allowedOrigin);
  }
});
