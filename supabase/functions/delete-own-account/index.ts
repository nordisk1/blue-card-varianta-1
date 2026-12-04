import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Access-Control-Allow-Origin": origin,
      "Content-Type": "application/json",
    },
  });
}

async function stripeGet<T>(url: string, key: string): Promise<T> {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
  const body = await response.json();
  if (!response.ok) throw new Error(`Stripe request failed (${response.status}).`);
  return body as T;
}

type StripeSubscription = {
  id: string;
  status: string;
  current_period_end: number;
  metadata?: Record<string, string>;
};

type StripeList<T> = {
  data: T[];
  has_more: boolean;
};

type StorageClient = {
  from(bucket: string): {
    list(path: string, options: { limit: number; offset: number }): Promise<{
      data: Array<{ name: string; id: string | null }> | null;
      error: { message: string } | null;
    }>;
    remove(paths: string[]): Promise<{ error: { message: string } | null }>;
  };
};

function blocksDeletion(subscription: StripeSubscription): boolean {
  if (!Number.isFinite(subscription.current_period_end)) return true;
  return (subscription.status !== "canceled" &&
    subscription.status !== "incomplete_expired") ||
    subscription.current_period_end * 1000 > Date.now();
}

async function listStripeItems<T>(
  baseUrl: string,
  key: string,
  initialParams: Record<string, string>,
): Promise<T[]> {
  const items: T[] = [];
  let startingAfter: string | null = null;
  for (;;) {
    const params = new URLSearchParams({ ...initialParams, limit: "100" });
    if (startingAfter) params.set("starting_after", startingAfter);
    const page = await stripeGet<StripeList<T>>(`${baseUrl}?${params.toString()}`, key);
    items.push(...page.data);
    if (!page.has_more || page.data.length === 0) return items;
    const last = page.data[page.data.length - 1] as T & { id: string };
    startingAfter = last.id;
  }
}

async function collectUserFiles(
  storage: StorageClient,
  bucket: string,
  prefix: string,
  paths: string[],
): Promise<void> {
  let offset = 0;
  for (;;) {
    const { data, error } = await storage.from(bucket).list(prefix, { limit: 100, offset });
    if (error) throw new Error(`${bucket}: ${error.message}`);
    for (const entry of data ?? []) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id === null) {
        await collectUserFiles(storage, bucket, path, paths);
      } else {
        paths.push(path);
      }
    }
    if (!data || data.length < 100) return;
    offset += data.length;
  }
}

Deno.serve(async (request: Request) => {
  const siteUrl = Deno.env.get("SITE_URL");
  const siteOrigin = siteUrl ? new URL(siteUrl).origin : "";
  const requestOrigin = request.headers.get("Origin") ?? "";
  const allowedOrigin = siteOrigin && requestOrigin === siteOrigin ? siteOrigin : "null";

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...corsHeaders, "Access-Control-Allow-Origin": allowedOrigin } });
  }
  if (request.method !== "POST") return respond({ error: "Metoda nu este permisă." }, 405, allowedOrigin);
  if (!siteOrigin || requestOrigin !== siteOrigin) return respond({ error: "Originea cererii nu este permisă." }, 403, allowedOrigin);

  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!token || !supabaseUrl || !serviceRoleKey || !stripeSecretKey) {
    return respond({ error: "Ștergerea contului nu este configurată complet." }, 503, allowedOrigin);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const user = userData.user;
  if (userError || !user) return respond({ error: "Sesiunea nu este validă." }, 401, allowedOrigin);

  try {
    const [companyResult, blueCardResult] = await Promise.all([
      supabase.from("company_subscriptions")
        .select("stripe_customer_id, stripe_subscription_id, status, current_period_end")
        .eq("user_id", user.id),
      supabase.from("blue_card_subscriptions")
        .select("stripe_customer_id, stripe_subscription_id, status, current_period_end")
        .eq("user_id", user.id),
    ]);
    if (companyResult.error || blueCardResult.error) {
      console.error("Could not verify subscription records for account deletion.");
      return respond({ error: "Nu am putut verifica abonamentele. Contul nu a fost șters." }, 503, allowedOrigin);
    }
    const localSubscriptions = [...(companyResult.data ?? []), ...(blueCardResult.data ?? [])];
    const customerIds = new Set(
      localSubscriptions.map((subscription) => subscription.stripe_customer_id).filter((id): id is string => Boolean(id)),
    );
    const knownSubscriptionIds = new Set(
      localSubscriptions.map((subscription) => subscription.stripe_subscription_id).filter((id): id is string => Boolean(id)),
    );
    if (user.email) {
      const customers = await listStripeItems<{ id: string }>(
        "https://api.stripe.com/v1/customers",
        stripeSecretKey,
        { email: user.email },
      );
      for (const customer of customers) customerIds.add(customer.id);
    }

    const openSessions = await listStripeItems<{
      id: string;
      mode: string;
      client_reference_id: string | null;
      metadata?: Record<string, string>;
    }>("https://api.stripe.com/v1/checkout/sessions", stripeSecretKey, {
      status: "open",
      "created[gte]": String(Math.floor(Date.now() / 1000) - 48 * 60 * 60),
    });
    if (openSessions.some((session) =>
      session.mode === "subscription" &&
      (session.client_reference_id === user.id || session.metadata?.supabase_user_id === user.id),
    )) {
      return respond({
        deleted: false,
        message: "Există o plată de abonament în curs. Finalizeaz-o sau contactează firma pentru oprire; după expirarea perioadei plătite poți șterge contul.",
      }, 200, allowedOrigin);
    }

    const stripeSubscriptions: StripeSubscription[] = [];
    for (const subscriptionId of knownSubscriptionIds) {
      stripeSubscriptions.push(await stripeGet<StripeSubscription>(
        `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
        stripeSecretKey,
      ));
    }
    for (const customerId of customerIds) {
      const subscriptions = await listStripeItems<StripeSubscription>(
        "https://api.stripe.com/v1/subscriptions",
        stripeSecretKey,
        { customer: customerId, status: "all" },
      );
      stripeSubscriptions.push(...subscriptions.filter((subscription) =>
        subscription.metadata?.supabase_user_id === user.id,
      ));
    }

    const uniqueSubscriptions = [...new Map(stripeSubscriptions.map((item) => [item.id, item])).values()];
    if (uniqueSubscriptions.some(blocksDeletion) || localSubscriptions.some((subscription) =>
      !subscription.stripe_subscription_id &&
      ["active", "trialing", "past_due", "unpaid", "incomplete"].includes(subscription.status),
    )) {
      return respond({
        deleted: false,
        message: "Abonamentul sau perioada plătită nu a expirat. Contactează firma pentru oprirea reînnoirii, apoi șterge contul după expirarea perioadei plătite.",
      }, 200, allowedOrigin);
    }

    const { error: articleError } = await supabase.from("magazine_articles")
      .update({ user_id: null, author_name: "Autor Blue Card", author_role: null })
      .eq("user_id", user.id);
    if (articleError) throw new Error(`Articolele publicate nu au putut fi anonimizate: ${articleError.message}`);

    if (user.email) {
      const { error: requestError } = await supabase.from("blue_card_requests")
        .delete()
        .eq("email", user.email);
      if (requestError) throw new Error(`Solicitările Blue Card nu au putut fi șterse: ${requestError.message}`);
    }

    const { error: deleteUserError } = await supabase.auth.admin.deleteUser(user.id);
    if (deleteUserError) throw new Error(`Contul nu a putut fi șters: ${deleteUserError.message}`);

    const buckets = [
      "profile-avatars",
      "portfolio-photos",
      "feed-photos",
      "marketplace-photos",
      "blue-card-verification",
      "magazine-media",
    ];
    const cleanupErrors: string[] = [];
    for (const bucket of buckets) {
      try {
        const paths: string[] = [];
        await collectUserFiles(supabase.storage, bucket, user.id, paths);
        for (let offset = 0; offset < paths.length; offset += 100) {
          const { error } = await supabase.storage.from(bucket).remove(paths.slice(offset, offset + 100));
          if (error) throw new Error(error.message);
        }
      } catch (error) {
        cleanupErrors.push(`${bucket}: ${error instanceof Error ? error.message : "eroare necunoscută"}`);
      }
    }
    if (cleanupErrors.length) {
      console.error("Account deleted; storage cleanup needs follow-up.", cleanupErrors);
    }
    return respond({
      deleted: true,
      cleanupWarning: cleanupErrors.length
        ? "Contul a fost șters, dar unele fișiere necesită verificare manuală. Contactează operatorul."
        : null,
    }, 200, allowedOrigin);
  } catch (error) {
    console.error("Account deletion failed.", error instanceof Error ? error.message : error);
    return respond({ error: "Ștergerea nu a putut fi finalizată în siguranță. Contul nu a fost confirmat ca șters." }, 500, allowedOrigin);
  }
});
