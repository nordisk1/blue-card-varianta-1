import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const RECENT_ACTION_MS = 60 * 1000;
const EMAIL_THROTTLE_MS = 60 * 60 * 1000;

const VERBS: Record<string, string> = {
  post_like: "a apreciat postarea",
  post_comment: "a comentat la postarea",
  product_like: "a apreciat anunțul",
  product_comment: "a comentat la anunțul",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Metoda nu este permisă." }, 405);
    }

    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) {
      return jsonResponse({ error: "Trebuie să fii autentificat." }, 401);
    }

    const payload = await req.json().catch(() => null);
    const targetKind = payload?.targetKind;
    const event = payload?.event;
    const targetId = payload?.targetId;
    if (
      (targetKind !== "post" && targetKind !== "product") ||
      (event !== "like" && event !== "comment") ||
      typeof targetId !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(targetId)
    ) {
      return jsonResponse({ error: "Cerere invalidă." }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const actor = userData?.user;
    if (userError || !actor) {
      return jsonResponse({ error: "Sesiunea nu este validă." }, 401);
    }

    const kind = `${targetKind}_${event}`;
    const targetColumn = targetKind === "post" ? "post_id" : "product_id";
    const recentSince = new Date(Date.now() - RECENT_ACTION_MS).toISOString();

    const { data: notification, error: notificationError } = await supabase
      .from("notifications")
      .select("id, recipient_id, email_sent_at")
      .eq("actor_id", actor.id)
      .eq("kind", kind)
      .eq(targetColumn, targetId)
      .gte("created_at", recentSince)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (notificationError) {
      console.error("Notification lookup failed", notificationError.message);
      return jsonResponse({ error: "Notificarea nu a putut fi verificată." }, 500);
    }
    if (!notification || notification.email_sent_at) {
      return jsonResponse({ ok: true, sent: false });
    }

    const throttleSince = new Date(Date.now() - EMAIL_THROTTLE_MS).toISOString();
    const { data: recentEmail, error: recentError } = await supabase
      .from("notifications")
      .select("id")
      .eq("recipient_id", notification.recipient_id)
      .eq("kind", kind)
      .eq(targetColumn, targetId)
      .gte("email_sent_at", throttleSince)
      .limit(1)
      .maybeSingle();
    if (recentError) {
      console.error("Throttle lookup failed", recentError.message);
      return jsonResponse({ error: "Notificarea nu a putut fi verificată." }, 500);
    }
    if (recentEmail) {
      return jsonResponse({ ok: true, sent: false });
    }

    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) {
      return jsonResponse({ ok: true, sent: false, reason: "email_not_configured" });
    }

    const { data: recipientData, error: recipientError } = await supabase.auth.admin.getUserById(
      notification.recipient_id,
    );
    const recipientEmail = recipientData?.user?.email;
    if (recipientError || !recipientEmail) {
      console.error("Recipient lookup failed", recipientError?.message ?? "missing email");
      return jsonResponse({ error: "Destinatarul nu a putut fi găsit." }, 500);
    }

    const titleTable = targetKind === "post" ? "feed_posts" : "marketplace_products";
    const { data: target } = await supabase
      .from(titleTable)
      .select("title")
      .eq("id", targetId)
      .maybeSingle();
    const { data: actorProfile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", actor.id)
      .maybeSingle();

    const actorName = actorProfile?.full_name ?? "Un membru Blue Card";
    const targetTitle = target?.title ?? "publicația ta";
    const verb = VERBS[kind];
    const sentence = `${actorName} ${verb} „${targetTitle}”.`;

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;">
        <h2 style="color:#0f172a;">Ai o nouă notificare</h2>
        <p style="color:#475569;">${escapeHtml(sentence)}</p>
        <p style="color:#475569;">Intră în aplicație, la feed, pentru a vedea detaliile.</p>
      </div>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Blue Card <onboarding@resend.dev>",
        to: [recipientEmail],
        subject: `Notificare Blue Card: ${sentence}`,
        html,
      }),
    });
    if (!response.ok) {
      console.error("Resend responded", response.status);
      return jsonResponse({ error: "Emailul nu a putut fi trimis." }, 502);
    }

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ email_sent_at: new Date().toISOString() })
      .eq("id", notification.id);
    if (updateError) {
      console.error("Marking email sent failed", updateError.message);
    }

    return jsonResponse({ ok: true, sent: true });
  } catch (err) {
    console.error("Unexpected error", err instanceof Error ? err.message : err);
    return jsonResponse({ error: "A apărut o eroare neașteptată." }, 500);
  }
});
