import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import ro from '@/locales/ro/common.json';
import en from '@/locales/en/common.json';
import fr from '@/locales/fr/common.json';
import de from '@/locales/de/common.json';
import es from '@/locales/es/common.json';

export const supportedLanguages = ['ro', 'en', 'fr', 'de', 'es'] as const;

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ro: { common: ro },
      en: { common: en },
      fr: { common: fr },
      de: { common: de },
      es: { common: es },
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

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});
document.documentElement.lang = i18n.resolvedLanguage ?? 'ro';

export default i18n;
