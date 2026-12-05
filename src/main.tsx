import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
import { AuthProvider } from '@/lib/auth-context';
import SitePreferences from '@/components/common/SitePreferences';
import AuthRequiredModal from '@/components/auth/AuthRequiredModal';
import PrivacyGate from '@/components/legal/PrivacyGate';
import './index.css';
import './i18n';

// Root rendering with Helmet, Auth and Site Preferences
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <AuthProvider>
        <PrivacyGate>
          <App />
          <AuthRequiredModal />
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
