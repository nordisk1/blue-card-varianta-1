import { ChevronDown, Globe2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const languages = [
  { code: 'ro', name: 'Română', shortName: 'RO' },
  { code: 'en', name: 'English', shortName: 'EN' },
  { code: 'fr', name: 'Français', shortName: 'FR' },
  { code: 'de', name: 'Deutsch', shortName: 'DE' },
  { code: 'es', name: 'Español', shortName: 'ES' },
] as const;

export default function LanguageSelector() {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentLanguage =
    languages.find((language) => language.code === i18n.resolvedLanguage) ??
    languages[0];

  useEffect(() => {
    const closeDropdown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', closeDropdown);
    return () => document.removeEventListener('mousedown', closeDropdown);
  }, []);

  const selectLanguage = (language: (typeof languages)[number]['code']) => {
    void i18n.changeLanguage(language);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('nav.language')}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#F0F2F5] px-3 py-2 text-sm font-semibold text-[#050505] transition hover:bg-[#E4E6EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
      >
        <Globe2 className="h-4 w-4 text-[#1877F2]" aria-hidden="true" />
        <span className="hidden sm:inline">{currentLanguage.name}</span>
        <span className="sm:hidden">{currentLanguage.shortName}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('nav.language')}
          className="absolute right-0 top-full z-50 mt-2 w-44 rounded-lg bg-white p-1.5 text-[#050505] shadow-sm ring-1 ring-black/5"
        >
          {languages.map((language) => {
            const active = language.code === currentLanguage.code;
            return (
              <button
                key={language.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => selectLanguage(language.code)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#F2F2F2] ${
                  active ? 'bg-blue-50 text-[#1877F2]' : 'text-[#050505]'
                }`}
              >
                <span>{language.name}</span>
                <span className="text-xs text-[#65676B]">{language.shortName}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
