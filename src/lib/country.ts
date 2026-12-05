import type { supportedLanguages } from '@/i18n';

export const countries = {
  RO: { name: 'România', language: 'ro', flag: '🇷🇴' },
  EN: { name: 'United Kingdom', language: 'en', flag: '🇬🇧' },
  FR: { name: 'France', language: 'fr', flag: '🇫🇷' },
  DE: { name: 'Deutschland', language: 'de', flag: '🇩🇪' },
  ES: { name: 'España', language: 'es', flag: '🇪🇸' },
} as const;

export type CountryCode = keyof typeof countries;
export const countryCodes = Object.keys(countries) as CountryCode[];
export type SupportedLanguage = typeof supportedLanguages[number];

export function inferCountry(language: string): CountryCode {
  const base = language.toLowerCase().split('-')[0];
  return (Object.entries(countries).find(([, country]) => country.language === base)?.[0] as CountryCode) ?? 'RO';
}

export function getViewingCountry(profileCountry?: string | null, language = 'ro'): CountryCode {
  if (profileCountry && countryCodes.includes(profileCountry as CountryCode)) return profileCountry as CountryCode;
  try {
    const stored = localStorage.getItem('bluecard.country');
    if (stored && countryCodes.includes(stored as CountryCode)) return stored as CountryCode;
  } catch {
    // Storage is optional.
  }
  return inferCountry(language);
}

export function setViewingCountry(country: CountryCode) {
  try { localStorage.setItem('bluecard.country', country); } catch { /* optional */ }
  window.dispatchEvent(new CustomEvent('bluecard:country-changed', { detail: country }));
}
