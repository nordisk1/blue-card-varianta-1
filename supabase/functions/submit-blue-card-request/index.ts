import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const NOTIFY_EMAIL = "nordiskgrup@gmail.com";
const ACCOUNT_TYPES = ["simple", "member", "unionist", "company"];
const ACCOUNT_LABELS: Record<string, string> = {
  simple: "Simplu",
  member: "Membru",
  unionist: "Sindicalist",
  company: "Firmă",
};

interface RequestBody {
  fullName: string;
  email: string;
  phone: string;
  county: string;
  accountType: string;
  ageConfirmed: boolean;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function parseBody(raw: unknown): RequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.fullName !== "string" || r.fullName.trim().length < 2 || r.fullName.length > 120) return null;
  if (typeof r.email !== "string" || r.email.trim().length < 5 || r.email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) return null;
  if (typeof r.phone !== "string" || !/^[+0-9\s()-]{6,30}$/.test(r.phone.trim())) return null;
  if (typeof r.county !== "string" || r.county.trim().length < 2 || r.county.length > 60) return null;
  if (typeof r.accountType !== "string" || !ACCOUNT_TYPES.includes(r.accountType)) return null;
  if (r.ageConfirmed !== true) return null;
  return {
    fullName: r.fullName.trim(),
    email: r.email.trim(),
    phone: r.phone.trim(),
    county: r.county.trim(),
    accountType: r.accountType,
    ageConfirmed: true,
  };
}

async function sendNotification(body: RequestBody) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");

  const rows = [
    ["Nume complet", body.fullName],
    ["Email", body.email],
    ["Telefon", body.phone],
    ["Județ", body.county],
    ["Tip de cont", ACCOUNT_LABELS[body.accountType] ?? body.accountType],
  ]
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;color:#64748b;">${label}</td><td style="padding:8px 12px;color:#0f172a;font-weight:600;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;">
      <h2 style="color:#0f172a;">Cerere nouă Blue Card</h2>
      <p style="color:#475569;">Un utilizator nou s-a înscris pe site.</p>
      <table style="border-collapse:collapse;width:100%;border:1px solid #e2e8f0;border-radius:8px;">${rows}</table>
    </div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Blue Card <onboarding@resend.dev>",
      to: [NOTIFY_EMAIL],
      reply_to: body.email,
      subject: `Cerere nouă Blue Card: ${body.fullName}`,
      html,
    }),
  });

  if (!response.ok) {
    throw new Error(`Email provider responded with ${response.status}`);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const parsed = parseBody(await req.json().catch(() => null));
    if (!parsed) {
      return jsonResponse({ error: "Datele trimise nu sunt valide." }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { error: insertError } = await supabase.from("blue_card_requests").insert({
      full_name: parsed.fullName,
      email: parsed.email,
      phone: parsed.phone,
      county: parsed.county,
      account_type: parsed.accountType,
      age_confirmed: parsed.ageConfirmed,
    });
    if (insertError) {
      console.error("Insert failed", insertError.message);
      return jsonResponse({ error: "Cererea nu a putut fi salvată." }, 500);
    }

    try {
      await sendNotification(parsed);
    } catch (notifyError) {
      console.error("Notification failed", notifyError instanceof Error ? notifyError.message : notifyError);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error("Unexpected error", err instanceof Error ? err.message : err);
    return jsonResponse({ error: "A apărut o eroare neașteptată." }, 500);
  }
});
