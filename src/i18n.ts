import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import ro from '@/locales/ro/common.json';

export const supportedLanguages = ['ro', 'en', 'fr', 'de', 'es'] as const;

type SupportedLanguage = typeof supportedLanguages[number];

const localeLoaders: Record<Exclude<SupportedLanguage, 'ro'>, () => Promise<{ default: object }>> = {
  en: () => import('@/locales/en/common.json'),
  fr: () => import('@/locales/fr/common.json'),
  de: () => import('@/locales/de/common.json'),
  es: () => import('@/locales/es/common.json'),
};

export async function loadLanguage(language: SupportedLanguage) {
  if (language === 'ro' || i18n.hasResourceBundle(language, 'common')) return;
  const locale = await localeLoaders[language]();
  i18n.addResourceBundle(language, 'common', locale.default, true, true);
}

const initialization = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ro: { common: ro },
    },
    supportedLngs: [...supportedLanguages],
    fallbackLng: 'ro',
    load: 'languageOnly',
    defaultNS: 'common',
    ns: ['common'],
    interpolation: { escapeValue: false },
    detection: {
      order: ['querystring', 'localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: 'bluecard.language',
    },
  });

void initialization.then(async () => {
  const language = supportedLanguages.includes(i18n.resolvedLanguage as SupportedLanguage)
    ? i18n.resolvedLanguage as SupportedLanguage
    : 'ro';
  if (language !== 'ro') {
    await loadLanguage(language);
    await i18n.changeLanguage(language);
  }
});

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});
document.documentElement.lang = i18n.resolvedLanguage ?? 'ro';

export default i18n;
