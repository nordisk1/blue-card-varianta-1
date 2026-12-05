import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  Loader2,
  LogOut,
  UserCircle,
  Edit,
  Sparkles,
  KeyRound,
  CheckCircle2,
  Gift,
} from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import AuthForm from '@/components/auth/AuthForm';
import ProfileForm from '@/components/profile/ProfileForm';
import ProfileDashboard from '@/components/profile/ProfileDashboard';
import NewPasswordForm from '@/components/admin/NewPasswordForm';
import AffiliatePanel from '@/components/affiliate/AffiliatePanel';
import BrandLogo from '@/components/layout/BrandLogo';
import AdminInboxPanel from '@/components/account/AdminInboxPanel';

export default function AccountPage() {
  const {
    session,
    user,
    profile,
    loading,
    isPasswordRecovery,
    setIsPasswordRecovery,
    signOut,
    refreshProfile,
  } = useAuth();
  const [showProfileForm, setShowProfileForm] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('edit') === 'profile' || params.get('mode') === 'signup';
    }
    return false;
  });
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showAffiliate, setShowAffiliate] = useState(false);
  const [successBanner, setSuccessBanner] = useState('');

  useEffect(() => {
    if (!user || !profile || loading) return;
    try {
      const target =
        localStorage.getItem('blue_card_post_auth_redirect') ??
        new URLSearchParams(window.location.search).get('redirect');
      if (target && target.startsWith('/') && !target.startsWith('//') && !target.includes('\\')) {
        localStorage.removeItem('blue_card_post_auth_redirect');
        window.location.replace(target);
      }
    } catch {
      // The account remains usable if browser storage is unavailable.
    }
  }, [loading, profile, user]);

  useEffect(() => {
    if (
      new URLSearchParams(window.location.search).get('payment') !== 'success' ||
      profile?.account_category !== 'company' ||
      profile.account_status === 'active'
    ) {
      return;
    }

    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      void refreshProfile();
      if (attempts >= 20) window.clearInterval(interval);
    }, 3000);

    return () => window.clearInterval(interval);
  }, [profile?.account_category, profile?.account_status, refreshProfile]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <Shell>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <AlertCircle className="h-6 w-6 text-amber-700" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Autentificarea necesită configurarea Supabase
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            Pentru a crea un cont sau a te autentifica, adaugă variabilele în fișierul <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-amber-900">.env</code>:
          </p>
          <div className="mt-4 rounded-xl border border-amber-200 bg-white p-3 text-left font-mono text-xs text-slate-800">
            <p className="text-slate-400"># .env</p>
            <p>VITE_SUPABASE_URL=https://&lt;id-proiect&gt;.supabase.co</p>
            <p>VITE_SUPABASE_PUBLISHABLE_KEY=&lt;cheia-publishable&gt;</p>
          </div>
          <div className="mt-6">
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
            >
              Înapoi la pagina principală
            </a>
          </div>
        </div>
      </Shell>
    );
  }

  if (!session || !user) {
    return (
      <Shell wide>
        <AuthForm />
      </Shell>
    );
  }

  // Password Recovery mode activated via email reset link
  if (isPasswordRecovery) {
    return (
      <Shell>
        <div className="mx-auto max-w-md">
          <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-900 shadow-sm">
            <p className="flex items-center gap-2 font-bold text-sm">
              <KeyRound className="h-5 w-5 text-blue-700" />
              Resetare parolă în curs
            </p>
            <p className="mt-1 text-xs text-blue-750">
              Ai accesat linkul de recuperare pentru contul <strong>{user.email}</strong>. Introdu noua ta parolă de acces mai jos.
            </p>
          </div>
          <NewPasswordForm
            title="Setează o parolă nouă"
            subtitle={`Alege o parolă nouă pentru contul ${user.email}.`}
            onDone={() => {
              setIsPasswordRecovery(false);
              setSuccessBanner('Parola contului a fost resetată cu succes!');
              if (typeof window !== 'undefined' && window.history?.replaceState) {
                window.history.replaceState({}, '', '/cont');
              }
            }}
          />
        </div>
      </Shell>
    );
  }

  const isCreatingProfile = showProfileForm || !profile;

  return (
    <Shell wide>
      {successBanner && (
        <div className="mb-6 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner('')}
            className="text-xs text-emerald-700 underline hover:text-emerald-900"
          >
            Închide
          </button>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <UserCircle className="h-8 w-8 text-brand-700" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Cont Blue Card</p>
            <p className="font-semibold text-slate-900">{user.email}</p>
          </div>
        </div>

        {/* View / Edit / Create Profile / Change Password Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {profile && (
            <button
              type="button"
              onClick={() => {
                setShowProfileForm(false);
                setShowChangePassword(false);
                setShowAffiliate(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                !showProfileForm && !showChangePassword && !showAffiliate
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <UserCircle className="h-4 w-4" />
              Profilul meu
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowProfileForm(true);
              setShowChangePassword(false);
              setShowAffiliate(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
              isCreatingProfile && !showChangePassword && !showAffiliate
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {profile ? <Edit className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {profile ? 'Editare profil' : 'Creare profil'}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowChangePassword(true);
              setShowProfileForm(false);
              setShowAffiliate(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
              showChangePassword
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Schimbă parola
          </button>

          {profile && (
            <button
              type="button"
              onClick={() => {
                setShowAffiliate(true);
                setShowProfileForm(false);
                setShowChangePassword(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                showAffiliate
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Gift className="h-4 w-4" />
              Afiliere
            </button>
          )}

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 hover:text-brand-700"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Deconectează-te</span>
          </button>
        </div>
      </div>

      {showAffiliate ? (
        <div className="py-2">
          <AffiliatePanel />
        </div>
      ) : showChangePassword ? (
        <div className="mx-auto max-w-md py-4">
          <NewPasswordForm
            title="Schimbă parola"
            subtitle={`Setează o parolă nouă pentru contul ${user.email}.`}
            onDone={() => {
              setShowChangePassword(false);
              setSuccessBanner('Parola a fost modificată cu succes!');
            }}
            onCancel={() => setShowChangePassword(false)}
          />
        </div>
      ) : profile?.account_category === 'company' && profile.account_status !== 'active' ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
            <AlertCircle className="h-6 w-6 text-amber-700" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            {profile.account_status === 'pending_payment'
              ? 'Activează contul firmei'
              : profile.account_status === 'past_due'
                ? 'Plata abonamentului nu a fost confirmată'
                : 'Abonamentul firmei nu este activ'}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-700">
            Contul firmei devine activ după confirmarea plății abonamentului lunar de 5 lei prin Stripe.
            {new URLSearchParams(window.location.search).get('payment') === 'success'
              ? ' Plata a fost trimisă spre confirmare; actualizează starea în câteva momente.'
              : ' Profilul nu va fi public până la activare.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href="/solicita?plan=company"
              className="inline-flex items-center justify-center rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
            >
              Continuă la plata de 5 lei/lună
            </a>
            <button
              type="button"
              onClick={() => void refreshProfile()}
              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:border-brand-700 hover:text-brand-700"
            >
              Verifică activarea
            </button>
          </div>
        </div>
      ) : isCreatingProfile ? (
        <ProfileForm
          existing={profile}
          onDone={() => {
            setShowProfileForm(false);
            void refreshProfile();
          }}
        />
      ) : (
        <div className="space-y-6">
          <AdminInboxPanel userId={user.id} />
          <ProfileDashboard profile={profile!} onEditProfile={() => setShowProfileForm(true)} />
        </div>
      )}
    </Shell>
  );
}

function Shell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-50 px-5 py-16 font-sans text-slate-900 antialiased">
      <div className="mb-10">
        <BrandLogo />
      </div>
      <div className={`w-full ${wide ? 'max-w-4xl' : 'max-w-md'}`}>{children}</div>
    </div>
  );
}
