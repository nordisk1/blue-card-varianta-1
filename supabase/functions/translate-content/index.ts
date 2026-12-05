import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type Item = { key: string; text: string; from: string };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 200, headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await request.json();
    const target = String(body.targetLanguage ?? "ro");
    const items = (Array.isArray(body.items) ? body.items : [])
      .filter((item: Item) => item && typeof item.key === "string"
        && typeof item.text === "string" && item.text.length > 0
        && item.text.length <= 5000)
      .slice(0, 40) as Item[];
    if (!items.length || !["ro", "en", "fr", "de", "es"].includes(target)) {
      return json({ error: "Invalid translation request" }, 400);
    }

    const service = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const translated = new Map<string, string>();
    const pending: Array<{ item: Item; hash: string }> = [];

    for (const item of items) {
      const sourceHash = `${item.from}:${await hash(item.text)}`;
      const { data } = await service.from("content_translation_cache")
        .select("translated_text")
        .eq("source_hash", sourceHash)
        .eq("target_language", target)
        .maybeSingle();
      if (data?.translated_text) translated.set(item.key, data.translated_text);
      else if (item.from === target) translated.set(item.key, item.text);
      else pending.push({ item, hash: sourceHash });
    }

    const key = Deno.env.get("AZURE_TRANSLATOR_KEY");
    const region = Deno.env.get("AZURE_TRANSLATOR_REGION");
    const endpoint = Deno.env.get("AZURE_TRANSLATOR_ENDPOINT")
      ?? "https://api.cognitive.microsofttranslator.com";
    if (!key || !region) {
      for (const value of pending) translated.set(value.item.key, value.item.text);
      return json({ translations: Object.fromEntries(translated), providerConfigured: false });
    }

    const grouped = new Map<string, typeof pending>();
    for (const value of pending) {
      const group = grouped.get(value.item.from) ?? [];
      group.push(value);
      grouped.set(value.item.from, group);
    }

    for (const [from, group] of grouped) {
      const response = await fetch(
        `${endpoint}/translate?api-version=3.0&from=${encodeURIComponent(from)}&to=${target}`,
        {
          method: "POST",
          headers: {
            "Ocp-Apim-Subscription-Key": key,
            "Ocp-Apim-Subscription-Region": region,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(group.map(({ item }) => ({ Text: item.text }))),
        },
      );
      if (!response.ok) {
        for (const value of group) translated.set(value.item.key, value.item.text);
        continue;
      }
      const payload = await response.json();
      await Promise.all(group.map(async (value, index) => {
        const text = payload[index]?.translations?.[0]?.text ?? value.item.text;
        translated.set(value.item.key, text);
        await service.from("content_translation_cache").upsert({
          source_hash: value.hash,
          target_language: target,
          translated_text: text,
          provider: "azure",
        });
      }));
    }

    return json({ translations: Object.fromEntries(translated), providerConfigured: true });
  } catch (error) {
    console.error("Translation failed", error);
    return json({ error: "Translation unavailable" }, 500);
  }
});
