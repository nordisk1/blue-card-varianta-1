import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { Download, Settings2, X } from 'lucide-react';
import {
  ACTIVITY_LAST_SEEN_KEY,
  ACTIVITY_NOTIFICATIONS_KEY,
  notifyActivityPreferenceChanged,
} from '@/lib/activity-notifications';

const Analytics = lazy(async () => {
  const module = await import('@vercel/analytics/react');
  return { default: module.Analytics };
});

const COOKIE_CONSENT_KEY = 'bluecard.cookie-consent.v2';
const SHORTCUT_PREFERENCE_KEY = 'bluecard.shortcut-preference.v1';

function loadGoogleTagManager() {
  if (document.getElementById('bluecard-google-tag-manager')) return;

  const tagWindow = window as Window & { dataLayer?: Record<string, unknown>[] };
  tagWindow.dataLayer = tagWindow.dataLayer || [];
  tagWindow.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const script = document.createElement('script');
  script.id = 'bluecard-google-tag-manager';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-KJLZP3XC';
  script.onerror = () => console.error('Google Tag Manager nu a putut fi încărcat.');
  document.head.appendChild(script);
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true);
}

function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export default function SitePreferences() {
  const [ready, setReady] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);
  const [savedAnalyticsConsent, setSavedAnalyticsConsent] = useState(false);
  const [shortcutEnabled, setShortcutEnabled] = useState(false);
  const [activityNotifications, setActivityNotifications] = useState(false);
  const [installHelp, setInstallHelp] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    try {
      const cookieConsent = localStorage.getItem(COOKIE_CONSENT_KEY);
      const shortcutPreference = localStorage.getItem(SHORTCUT_PREFERENCE_KEY);
      const activityPreference = localStorage.getItem(ACTIVITY_NOTIFICATIONS_KEY);
      setAnalyticsConsent(cookieConsent === 'accepted');
      setSavedAnalyticsConsent(cookieConsent === 'accepted');
      setShortcutEnabled(shortcutPreference === 'enabled');
      setActivityNotifications(activityPreference === 'enabled');
      setShowPreferences(cookieConsent === null || shortcutPreference === null);
      setReady(true);
    } catch (error) {
      console.error('Nu s-au putut încărca preferințele site-ului.', error);
      setStorageError('Preferințele nu pot fi salvate în acest browser. Verifică setările de stocare și încearcă din nou.');
      setShowPreferences(true);
      setReady(true);
    }

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setInstallHelp(false);
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (ready && savedAnalyticsConsent) loadGoogleTagManager();
  }, [ready, savedAnalyticsConsent]);

  const requestInstall = async (prompt: InstallPromptEvent) => {
    setInstallPrompt(null);
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setInstallHelp(false);
  };

  const savePreferences = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, analyticsConsent ? 'accepted' : 'rejected');
      localStorage.setItem(SHORTCUT_PREFERENCE_KEY, shortcutEnabled ? 'enabled' : 'disabled');
      localStorage.setItem(ACTIVITY_NOTIFICATIONS_KEY, activityNotifications ? 'enabled' : 'disabled');
      if (activityNotifications && !localStorage.getItem(ACTIVITY_LAST_SEEN_KEY)) {
        localStorage.setItem(ACTIVITY_LAST_SEEN_KEY, new Date().toISOString());
      }
    } catch (error) {
      console.error('Nu s-au putut salva preferințele site-ului.', error);
      setStorageError('Preferințele nu au putut fi salvate. Verifică setările de stocare ale browserului și încearcă din nou.');
      return;
    }

    setStorageError('');
    if (savedAnalyticsConsent && !analyticsConsent) {
      window.location.reload();
      return;
    }
    setSavedAnalyticsConsent(analyticsConsent);
    if (
      activityNotifications &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // In-app notifications remain active if browser permission fails.
      }
    }
    notifyActivityPreferenceChanged();
    setShowPreferences(false);
    if (shortcutEnabled && !isInstalled()) {
      setInstallHelp(true);
      if (installPrompt) void requestInstall(installPrompt);
    } else {
      setInstallHelp(false);
    }
  };

  return (
    <>
      {ready && savedAnalyticsConsent && (
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      )}

      {ready && !showPreferences && (
        <button
          type="button"
          onClick={() => setShowPreferences(true)}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-lg hover:bg-slate-50"
          aria-label="Deschide preferințele de cookie-uri și shortcut"
        >
          <Settings2 className="h-4 w-4" />
          Preferințe
        </button>
      )}

      {ready && showPreferences && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="site-preferences-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <h2 id="site-preferences-title" className="text-xl font-bold text-slate-900">
              Preferințele tale
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Alege dacă accepți cookie-urile opționale de analiză și dacă dorești să adaugi Blue Card pe ecranul
              principal al telefonului. Poți schimba aceste opțiuni oricând din „Preferințe”.
            </p>

            <form onSubmit={savePreferences} className="mt-6 space-y-4">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={analyticsConsent}
                  onChange={(event) => setAnalyticsConsent(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-blue-800"
                />
                <span>
                  <span className="block font-semibold text-slate-900">Accept cookie-urile opționale de analiză</span>
                  <span className="mt-1 block text-sm leading-5 text-slate-600">
                    Acestea ne ajută să înțelegem utilizarea site-ului. Vercel Analytics și Google Tag Manager
                    sunt activate numai după salvarea acestei opțiuni.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={shortcutEnabled}
                  onChange={(event) => setShortcutEnabled(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-blue-800"
                />
                <span>
                  <span className="block font-semibold text-slate-900">Doresc un shortcut Blue Card pe telefon</span>
                  <span className="mt-1 block text-sm leading-5 text-slate-600">
                    Adaugă o pictogramă pe ecranul principal, care deschide direct site-ul.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={activityNotifications}
                  onChange={(event) => setActivityNotifications(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-blue-800"
                />
                <span>
                  <span className="block font-semibold text-slate-900">Activează clopoțelul de activitate</span>
                  <span className="mt-1 block text-sm leading-5 text-slate-600">
                    Vei vedea membri Blue Card noi, întrebări, postări, anunțuri și articole. Pentru notificări de
                    sistem, browserul îți va cere acordul la salvare.
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Funcționează cât aplicația este deschisă. Badge-ul numeric apare numai în browserele compatibile.
                  </span>
                </span>
              </label>

              <p className="text-xs leading-5 text-slate-500">
                Stocarea tehnică necesară funcționării site-ului și autentificării este folosită indiferent de această
                opțiune; nu poate fi dezactivată de aici.
              </p>
              {storageError && <p role="alert" className="text-sm text-red-700">{storageError}</p>}

              <button
                type="submit"
                className="w-full rounded-full bg-blue-800 px-5 py-3 font-semibold text-white hover:bg-blue-900"
              >
                Salvează preferințele
              </button>
            </form>
          </section>
        </div>
      )}

      {ready && installHelp && !showPreferences && !isInstalled() && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcut-help-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="shortcut-help-title" className="text-xl font-bold text-slate-900">
                  Adaugă Blue Card pe ecranul principal
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {isIos()
                    ? 'În Safari, apasă butonul Partajare, apoi „Adăugați la ecranul principal” și confirmă.'
                    : 'Apasă butonul de mai jos pentru instalare. Dacă nu apare, deschide meniul browserului și alege „Instalează aplicația” sau „Adaugă la ecranul de pornire”.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallHelp(false)}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Închide instrucțiunile"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {!isIos() && installPrompt && (
              <button
                type="button"
                onClick={() => void requestInstall(installPrompt)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-800 px-5 py-3 font-semibold text-white hover:bg-blue-900"
              >
                <Download className="h-5 w-5" />
                Instalează Blue Card
              </button>
            )}
            <button
              type="button"
              onClick={() => setInstallHelp(false)}
              className="mt-3 w-full rounded-full border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Am înțeles
            </button>
          </section>
        </div>
      )}
    </>
  );
}
