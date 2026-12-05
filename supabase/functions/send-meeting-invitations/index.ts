import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type Channel = "email" | "sms" | "internal";
type Status = "not_requested" | "pending" | "sent" | "failed" | "not_configured";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]!));
}

async function sendEmail(email: string, message: string): Promise<{ status: Status; error?: string }> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("MEETING_INVITATION_FROM") ?? "Blue Card <onboarding@resend.dev>";
  if (!apiKey) return { status: "not_configured", error: "RESEND_API_KEY lipsește" };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [email],
        subject: "Invitație la întâlnire Blue Card",
        html: `<div style="font-family:Arial,sans-serif;max-width:620px"><h2>Invitație Blue Card</h2><p style="white-space:pre-line;color:#334155">${escapeHtml(message)}</p></div>`,
      }),
    });
    if (!response.ok) return { status: "failed", error: `Resend ${response.status}` };
    return { status: "sent" };
  } catch (error) {
    return { status: "failed", error: error instanceof Error ? error.message : "Email indisponibil" };
  }
}

async function sendSms(phone: string, message: string): Promise<{ status: Status; error?: string }> {
  const url = Deno.env.get("SMS_WEBHOOK_URL");
  const token = Deno.env.get("SMS_WEBHOOK_TOKEN");
  if (!url) return { status: "not_configured", error: "SMS_WEBHOOK_URL lipsește" };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ to: phone, message }),
    });
    if (!response.ok) return { status: "failed", error: `SMS ${response.status}` };
    return { status: "sent" };
  } catch (error) {
    return { status: "failed", error: error instanceof Error ? error.message : "SMS indisponibil" };
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Metodă neacceptată." }, 405);

  try {
    const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Autentificare necesară." }, 401);

    const service = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const authenticated = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: `Bearer ${token}` } } },
    );
    const { data: authData, error: authError } = await service.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Sesiune invalidă." }, 401);

    const admin = authData.user;
    const { data: adminRow, error: adminError } = await service
      .from("admin_users")
      .select("user_id")
      .eq("user_id", admin.id)
      .maybeSingle();
    if (adminError || !adminRow || admin.email?.toLowerCase() !== "nordiskgrup@gmail.com") {
      return json({ error: "Acțiunea este rezervată Super Administratorului." }, 403);
    }

    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const recipientIds = Array.isArray(body.recipientIds)
      ? [...new Set(body.recipientIds.filter((id: unknown): id is string => typeof id === "string"))]
      : [];
    const channels: Channel[] = Array.isArray(body.channels)
      ? [...new Set(body.channels.filter((channel: unknown): channel is Channel =>
          channel === "email" || channel === "sms" || channel === "internal"))]
      : [];

    if (message.length < 10 || message.length > 2000) {
      return json({ error: "Mesajul trebuie să aibă între 10 și 2000 de caractere." }, 400);
    }
    if (recipientIds.length < 1 || recipientIds.length > 500) {
      return json({ error: "Selectează între 1 și 500 de destinatari." }, 400);
    }
    if (channels.length < 1) return json({ error: "Selectează cel puțin un canal." }, 400);

    const { data: targets, error: targetsError } = await authenticated
      .rpc("admin_get_meeting_invite_targets", { p_user_ids: recipientIds });
    if (targetsError || !targets || targets.length !== recipientIds.length) {
      return json({ error: "Unul sau mai mulți destinatari nu mai există." }, 400);
    }
    const targetsById = new Map(targets.map((target) => [target.user_id, target]));

    const { data: campaign, error: campaignError } = await service
      .from("meeting_invitation_campaigns")
      .insert({ created_by: admin.id, message, channels })
      .select("id")
      .single();
    if (campaignError || !campaign) throw campaignError ?? new Error("Campania nu a fost creată.");

    const deliverySeed = recipientIds.map((recipientId) => ({
      campaign_id: campaign.id,
      recipient_id: recipientId,
      email_status: channels.includes("email") ? "pending" : "not_requested",
      sms_status: channels.includes("sms") ? "pending" : "not_requested",
      internal_status: channels.includes("internal") ? "pending" : "not_requested",
    }));
    const { error: deliveryError } = await service
      .from("meeting_invitation_deliveries")
      .insert(deliverySeed);
    if (deliveryError) throw deliveryError;

    const results = [];
    for (const recipientId of recipientIds) {
      const target = targetsById.get(recipientId);
      const update = {
        email_status: "not_requested" as Status,
        sms_status: "not_requested" as Status,
        internal_status: "not_requested" as Status,
        error_message: null as string | null,
      };
      const errors: string[] = [];

      if (channels.includes("email")) {
        const email = target?.email;
        if (!email) {
          update.email_status = "failed";
          errors.push("Email indisponibil");
        } else {
          const result = await sendEmail(email, message);
          update.email_status = result.status;
          if (result.error) errors.push(result.error);
        }
      }
      if (channels.includes("sms")) {
        if (!target?.phone) {
          update.sms_status = "failed";
          errors.push("Telefon indisponibil");
        } else {
          const result = await sendSms(target.phone, message);
          update.sms_status = result.status;
          if (result.error) errors.push(result.error);
        }
      }
      if (channels.includes("internal")) {
        const { error } = await service.from("admin_inbox_messages").insert({
          recipient_id: recipientId,
          campaign_id: campaign.id,
          message,
        });
        update.internal_status = error ? "failed" : "sent";
        if (error) errors.push(`Mesaj intern: ${error.message}`);
      }

      update.error_message = errors.length ? errors.join("; ") : null;
      const { error: updateError } = await service
        .from("meeting_invitation_deliveries")
        .update(update)
        .eq("campaign_id", campaign.id)
        .eq("recipient_id", recipientId);
      if (updateError) errors.push(`Audit: ${updateError.message}`);
      results.push({ recipientId, ...update });
    }

    return json({
      ok: true,
      campaignId: campaign.id,
      recipientCount: recipientIds.length,
      results,
    });
  } catch (error) {
    console.error("Meeting invitations failed", error);
    return json({ error: "Invitațiile nu au putut fi trimise." }, 500);
  }
});
