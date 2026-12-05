import { supabase } from '@/lib/supabase';

export interface TranslationItem {
  key: string;
  text: string;
  from: string;
}

export async function translateContent(
  items: TranslationItem[],
  targetLanguage: string,
): Promise<Map<string, string>> {
  const fallback = new Map(items.map((item) => [item.key, item.text]));
  if (items.length === 0) return fallback;

  try {
    const { data, error } = await supabase.functions.invoke('translate-content', {
      body: { items, targetLanguage },
    });
    if (error || !data?.translations) return fallback;
    return new Map(Object.entries(data.translations as Record<string, string>));
  } catch {
    return fallback;
  }
}
