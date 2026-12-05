import { ChevronDown, Globe2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { supportedLanguages } from '@/i18n';

const languages: Array<{ code: typeof supportedLanguages[number]; label: string; short: string }> = [
  { code: 'ro', label: 'Română', short: 'RO' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export default function LanguageSelector() {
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
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#F0F2F5] px-3 text-sm font-semibold text-[#050505] transition hover:bg-[#E4E6EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
      >
        <Globe2 className="h-4 w-4 text-[#1877F2]" />
        <span className="hidden sm:inline">{current.label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-[80] mt-2 w-44 rounded-lg bg-white p-1.5 text-[#050505] shadow-md ring-1 ring-black/5">
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              role="menuitem"
              onClick={() => {
                void i18n.changeLanguage(language.code);
                const url = new URL(window.location.href);
                if (language.code === 'ro') url.searchParams.delete('lang');
                else url.searchParams.set('lang', language.code);
                window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#F2F2F2] ${
                current.code === language.code ? 'bg-blue-50 text-[#1877F2]' : ''
              }`}
            >
              {language.label}
              <span className="text-xs text-[#65676B]">{language.short}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
