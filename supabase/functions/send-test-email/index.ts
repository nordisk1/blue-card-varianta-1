import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) {
      return jsonResponse({ error: "Trebuie să fii autentificat." }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.email) {
      return jsonResponse({ error: "Sesiunea nu este validă." }, 401);
    }

    const { data: adminRow, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (adminError) {
      console.error("Admin check failed", adminError.message);
      return jsonResponse({ error: "Verificarea accesului a eșuat." }, 500);
    }
    if (!adminRow) {
      return jsonResponse({ error: "Nu ai acces de administrator." }, 403);
    }

    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) {
      return jsonResponse({ error: "Serviciul de email nu este configurat încă." }, 500);
    }

    const sentAt = new Date().toLocaleString("ro-RO", { timeZone: "Europe/Bucharest" });
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;">
        <h2 style="color:#0f172a;">Test notificare Blue Card</h2>
        <p style="color:#475569;">Dacă primești acest email, notificările pentru cererile noi funcționează corect.</p>
        <p style="color:#475569;">Trimis la: <strong>${sentAt}</strong></p>
      </div>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Blue Card <onboarding@resend.dev>",
        to: [user.email],
        subject: "Test notificare Blue Card",
        html,
      }),
    });

    if (!response.ok) {
      console.error("Resend responded", response.status);
      return jsonResponse({ error: "Emailul nu a putut fi trimis. Verifică cheia Resend." }, 502);
    }

    return jsonResponse({ ok: true, to: user.email });
  } catch (err) {
    console.error("Unexpected error", err instanceof Error ? err.message : err);
    return jsonResponse({ error: "A apărut o eroare neașteptată." }, 500);
  }
});
