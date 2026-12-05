import { ChevronDown, Languages } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const languages = [
  { code: 'ro', label: 'Română', short: 'RO' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'es', label: 'Español', short: 'ES' },
] as const;

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const current = languages.find((language) => language.code === i18n.resolvedLanguage) ?? languages[0];

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('nav.language')}
        aria-expanded={open}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-fb-bg px-3 text-sm font-semibold text-fb-text-main transition hover:bg-fb-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-fb-blue"
      >
        <Languages className="h-4 w-4 text-fb-blue" />
        <span className="hidden sm:inline">{current.short}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-[80] mt-2 w-44 rounded-lg border border-slate-100 bg-white p-1.5 shadow-xl">
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              onClick={() => {
                void i18n.changeLanguage(language.code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-fb-hover ${
                current.code === language.code ? 'bg-blue-50 text-fb-blue' : 'text-fb-text-main'
              }`}
            >
              {language.label}
              <span className="text-xs text-fb-text-sec">{language.short}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
