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

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

interface ApproveRequestBody {
  requestId?: string;
  userId?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  accountType: "member" | "unionist" | "company" | "simple";
  action: "approve" | "reject";
  notes?: string;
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
      return jsonResponse({ error: "Autentificarea este necesară." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify admin access
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const adminUser = userData?.user;
    if (userError || !adminUser) {
      return jsonResponse({ error: "Sesiunea administratorului nu este validă." }, 401);
    }

    const { data: adminRow } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", adminUser.id)
      .maybeSingle();

    if (!adminRow) {
      return jsonResponse({ error: "Acces interzis: doar administratorii pot aproba cereri." }, 403);
    }

    const body = (await req.json().catch(() => null)) as ApproveRequestBody | null;
    if (!body || !body.applicantEmail || !body.action) {
      return jsonResponse({ error: "Date cerere invalide." }, 400);
    }

    const {
      requestId,
      userId,
      applicantName,
      applicantEmail,
      applicantPhone,
      accountType,
      action,
      notes,
    } = body;

    const isApproved = action === "approve";
    const statusText = isApproved ? "approved" : "rejected";
    const nowIso = new Date().toISOString();
    const siteUrl = Deno.env.get("SITE_URL") || "https://zaharia.ro";

    // 1. If we have a user_id or can find one by email, update blue_card_verification_applications
    let targetUserId = userId;
    if (!targetUserId && applicantEmail) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("email", applicantEmail)
        .maybeSingle();
      if (profile?.user_id) {
        targetUserId = profile.user_id;
      }
    }

    if (targetUserId) {
      // Update or upsert verification application to unlock payment
      const { data: existingApp } = await supabase
        .from("blue_card_verification_applications")
        .select("user_id")
        .eq("user_id", targetUserId)
        .maybeSingle();

      if (existingApp) {
        await supabase
          .from("blue_card_verification_applications")
          .update({
            review_status: statusText,
            review_notes: notes || (isApproved ? "Cerere aprobată de administrator." : null),
            reviewed_by: adminUser.id,
            reviewed_at: nowIso,
            updated_at: nowIso,
          })
          .eq("user_id", targetUserId);
      } else if (isApproved) {
        // Create an approved verification application so payment checkout unlocks immediately
        await supabase
          .from("blue_card_verification_applications")
          .insert({
            user_id: targetUserId,
            profession: accountType === "unionist" ? "Membru Sindicat" : "Profesionist Blue Card",
            quiz_score: 10,
            quiz_answers: Array(10).fill(true),
            has_diploma: false,
            references_data: [],
            work_samples: [],
            review_status: "approved",
            review_notes: notes || "Cerere aprobată manual de administrator.",
            reviewed_by: adminUser.id,
            reviewed_at: nowIso,
            submitted_at: nowIso,
            updated_at: nowIso,
          });
      }
    }

    // 2. Update blue_card_requests if table supports status columns
    if (requestId) {
      try {
        await supabase
          .from("blue_card_requests")
          .update({
            status: statusText,
            payment_unlocked: isApproved,
            reviewed_at: nowIso,
            reviewed_by: adminUser.id,
          })
          .eq("id", requestId);
      } catch (err) {
        console.warn("Could not update blue_card_requests status directly", err);
      }
    }

    // 3. Send email via Resend
    let emailSent = false;
    let emailError: string | null = null;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    const planTitle =
      accountType === "unionist"
        ? "Membru Sindicat Virtual (150 lei/lună)"
        : accountType === "member"
        ? "Membru Blue Card (100 lei/lună)"
        : accountType === "company"
        ? "Cont Firmă (5 lei/lună)"
        : "Cont Blue Card";

    const paymentLink = `${siteUrl}/solicita?plan=${encodeURIComponent(
      accountType === "unionist" ? "unionist" : "member"
    )}`;

    if (resendApiKey && applicantEmail) {
      try {
        const subject = isApproved
          ? `Felicitări! Cererea ta pentru ${planTitle} a fost aprobată`
          : `Actualizare privind cererea ta Blue Card`;

        const html = isApproved
          ? `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h1 style="color: #1e3a8a; margin: 0; font-size: 24px;">Comunitatea Blue Card</h1>
              <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Cerere aprobată cu succes</p>
            </div>
            
            <p style="font-size: 16px; color: #1e293b; line-height: 1.6;">
              Bună ziua, <strong>${escapeHtml(applicantName || "solicitant")}</strong>,
            </p>
            
            <p style="font-size: 15px; color: #334155; line-height: 1.6;">
              Avem plăcerea de a te anunța că cererea ta pentru <strong>${escapeHtml(planTitle)}</strong> a fost verificată și <strong>aprobată de către administrator</strong>!
            </p>
            
            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 24px 0;">
              <h3 style="color: #166534; margin: 0 0 8px 0; font-size: 16px;">Plata este acum deblocată</h3>
              <p style="color: #15803d; margin: 0; font-size: 14px;">
                Poți continua direct către activarea abonamentului prin platforma securizată Stripe.
              </p>
            </div>

            <div style="text-align: center; margin: 32px 0;">
              <a href="${paymentLink}" style="background-color: #1d4ed8; color: #ffffff; padding: 14px 28px; border-radius: 9999px; text-decoration: none; font-weight: bold; font-size: 15px; display: inline-block;">
                Activează abonamentul și finalizează plata &rarr;
              </a>
            </div>

            ${
              notes
                ? `<p style="font-size: 13px; color: #64748b; font-style: italic;">Notă administrator: ${escapeHtml(
                    notes
                  )}</p>`
                : ""
            }

            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
            <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
              Echipa Blue Card · Ai primit acest email deoarece ai trimis o solicitare pe platforma noastră.
            </p>
          </div>
        `
          : `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="color: #b45309;">Actualizare privind cererea ta Blue Card</h2>
            <p>Bună ziua ${escapeHtml(applicantName || "")},</p>
            <p>Cererea ta a fost analizată de administrator și necesită completări sau clarificări suplimentare.</p>
            ${
              notes
                ? `<p><strong>Mesajul administratorului:</strong> ${escapeHtml(notes)}</p>`
                : ""
            }
            <p>Te rugăm să revizuiți datele în cont sau să ne contactați.</p>
          </div>
        `;

        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Blue Card <onboarding@resend.dev>",
            to: [applicantEmail],
            subject,
            html,
          }),
        });

        if (resendRes.ok) {
          emailSent = true;
        } else {
          const resText = await resendRes.text();
          emailError = `Eroare Resend (${resendRes.status}): ${resText}`;
          console.error("Resend error:", resText);
        }
      } catch (err) {
        emailError = err instanceof Error ? err.message : String(err);
        console.error("Email send exception:", err);
      }
    }

    // 4. Prepare SMS & WhatsApp text
    const cleanPhone = (applicantPhone || "").replace(/[^0-9+]/g, "");
    const formattedPhone = cleanPhone.startsWith("0")
      ? `+4${cleanPhone}`
      : cleanPhone.startsWith("40")
      ? `+${cleanPhone}`
      : cleanPhone;

    const smsMessage = isApproved
      ? `Buna ziua, ${applicantName || "solicitant"}! Cererea dvs. Blue Card (${planTitle}) a fost aprobata de administrator. Plata este acum deblocata: ${paymentLink}`
      : `Buna ziua! Cererea dvs. Blue Card necesita completari suplimentare. Detalii: ${notes || "Verificati datele in cont."}`;

    const whatsappUrl = `https://wa.me/${formattedPhone.replace("+", "")}?text=${encodeURIComponent(
      smsMessage
    )}`;
    const smsUri = `sms:${formattedPhone}?body=${encodeURIComponent(smsMessage)}`;

    return jsonResponse({
      ok: true,
      action,
      applicantEmail,
      applicantPhone: formattedPhone,
      emailSent,
      emailError,
      paymentLink,
      smsMessage,
      smsUri,
      whatsappUrl,
      paymentUnlocked: isApproved,
    });
  } catch (err) {
    console.error("Unexpected error in approve-blue-card-request:", err);
    return jsonResponse({ error: "A apărut o eroare neașteptată la aprobarea cererii." }, 500);
  }
});
