import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
import { AuthProvider } from '@/lib/auth-context';
import SitePreferences from '@/components/common/SitePreferences';
import PrivacyGate from '@/components/legal/PrivacyGate';
import {
  AUTH_REQUIRED_EVENT,
  type AuthRequiredDetail,
} from '@/lib/auth-required';
import './index.css';
import './i18n';

const AuthRequiredModal = lazy(() => import('@/components/auth/AuthRequiredModal'));

function LazyAuthRequiredModal() {
  const [request, setRequest] = useState<AuthRequiredDetail | null>(null);

  useEffect(() => {
    const handleRequest = (event: Event) => {
      setRequest((event as CustomEvent<AuthRequiredDetail>).detail);
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, handleRequest);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handleRequest);
  }, []);

  if (!request) return null;
  return (
    <Suspense fallback={null}>
      <AuthRequiredModal initialRequest={request} />
    </Suspense>
  );
}

// Root rendering with Helmet, Auth and Site Preferences
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <AuthProvider>
        <PrivacyGate>
          <App />
          <LazyAuthRequiredModal />
        </PrivacyGate>
        <SitePreferences />
      </AuthProvider>
    </HelmetProvider>
  </StrictMode>
);

// Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('Service worker-ul Blue Card nu a putut fi înregistrat.', error);
    });
  });
}
