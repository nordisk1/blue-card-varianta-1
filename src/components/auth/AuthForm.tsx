import { useState, type FormEvent } from 'react';
import {
  Loader2,
  Mail,
  Lock,
  ArrowLeft,
  UserPlus,
  LogIn,
  Building2,
  User,
  GraduationCap,
  Truck,
  CheckCircle2,
  KeyRound,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { counties } from '@/data/counties';
import type { AccountCategory, CompanyType } from '@/types/profile';
import FormError from '@/components/admin/FormError';
import CompanyDetailsFields from '@/components/profile/CompanyDetailsFields';
import ProfileVisibilityNotice from '@/components/profile/ProfileVisibilityNotice';
import PrivacyAgreement, { PRIVACY_POLICY_VERSION } from '@/components/legal/PrivacyAgreement';
import { parseServices, validateCompanyDetails, type CompanyDetailsValues } from '@/components/profile/company-details';

type Mode = 'signin' | 'signup' | 'reset';

type Status = 'idle' | 'submitting' | 'error' | 'success';

interface AuthFormProps {
  initialMode?: Mode;
}

type OAuthProvider = 'google' | 'facebook' | 'linkedin_oidc';

export type SelectedAccountType = 'individual' | 'construction_company' | 'course_provider' | 'materials_supplier';

const POST_AUTH_REDIRECT_KEY = 'blue_card_post_auth_redirect';

function safeInternalRedirect(target: string | null | undefined) {
  return target && target.startsWith('/') && !target.startsWith('//') && !target.includes('\\') ? target : '/cont';
}

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15 text-sm';

export default function AuthForm({ initialMode }: AuthFormProps = {}) {
  const getInitialMode = (): Mode => {
    if (initialMode) return initialMode;
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('mode');
      if (param === 'signin' || param === 'login' || param === 'conectare') return 'signin';
      if (param === 'reset') return 'reset';
      if (param === 'signup' || param === 'inregistrare') return 'signup';
    }
    return 'signup';
  };

  const [mode, setMode] = useState<Mode>(getInitialMode);

  // Account Type Selection: Persoană Fizică | Firmă Construcții | Furnizor Cursuri | Furnizor Materiale
  const [selectedType, setSelectedType] = useState<SelectedAccountType>(() => {
    if (typeof window !== 'undefined') {
      const requestedType = new URLSearchParams(window.location.search).get('type');
      if (
        requestedType === 'individual' ||
        requestedType === 'construction_company' ||
        requestedType === 'course_provider' ||
        requestedType === 'materials_supplier'
      ) {
        return requestedType;
      }
    }
    return 'individual';
  });

  // Remember me on this device
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('blue_card_remember_me') !== 'false';
    }
    return true;
  });

  // Credentials
  const [email, setEmail] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('blue_card_remember_email') || '';
    }
    return '';
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [promotionAccepted, setPromotionAccepted] = useState(false);

  // Personal / Company Profile details
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [county, setCounty] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');

  // Individual specific fields
  const [age, setAge] = useState('');
  const [profession, setProfession] = useState('');

  // Company / Course Provider specific fields
  const [cui, setCui] = useState('');
  const [address, setAddress] = useState('');
  const [administrator, setAdministrator] = useState('');
  const [companyDetails, setCompanyDetails] = useState<CompanyDetailsValues>({
    website: '',
    email: '',
    foundedYear: '',
    services: '',
  });

  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [pasteLink, setPasteLink] = useState('');
  const [pasteLoading, setPasteLoading] = useState(false);
  const [pasteError, setPasteError] = useState('');
  const [showManualActivator, setShowManualActivator] = useState(false);

  const isCompany = selectedType !== 'individual';
  const category: AccountCategory = isCompany ? 'company' : 'individual';
  const companyType: CompanyType | null = isCompany ? (selectedType as CompanyType) : null;

  const switchMode = (next: Mode) => {
    setMode(next);
    setStatus('idle');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', next);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const validateSignUp = (): string | null => {
    if (!privacyAcknowledged || !promotionAccepted) {
      return 'Confirmă informarea privind datele și promovarea profilului.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Introdu o adresă de email validă.';
    }
    if (password.length < 8) {
      return 'Parola trebuie să aibă cel puțin 8 caractere.';
    }
    if (password !== confirmPassword) {
      return 'Parolele nu coincid.';
    }
    if (fullName.trim().length < 2) {
      return isCompany ? 'Introdu denumirea completă a firmei / centrului de cursuri.' : 'Introdu numele tău complet.';
    }
    if (!/^[+0-9\s()-]{6,30}$/.test(phone.trim())) {
      return 'Introdu un număr de telefon valid.';
    }
    if (!county) {
      return 'Selectează județul.';
    }

    if (isCompany) {
      if (cui.trim().length < 2) return 'Introdu Codul Unic de Înregistrare (CUI).';
      if (address.trim().length < 4) return 'Introdu adresa sediului.';
      if (administrator.trim().length < 2) return 'Introdu numele administratorului / reprezentantului.';
      const detailsError = validateCompanyDetails(companyDetails);
      if (detailsError) return detailsError;
    } else {
      const ageNum = parseInt(age, 10);
      if (isNaN(ageNum) || ageNum < 18) {
        return 'Trebuie să ai cel puțin 18 ani pentru a crea un cont.';
      }
      if (profession.trim().length < 2) {
        return 'Introdu meseria sau calificarea ta (ex: Zidar, Instalator, Dulgher etc.).';
      }
    }

    return null;
  };

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateSignUp();
    if (validationError) {
      setStatus('error');
      setMessage(validationError);
      return;
    }

    setStatus('submitting');
    setMessage('');

    const profilePayload = {
      account_category: category,
      company_type: companyType,
      full_name: fullName.trim(),
      phone: phone.trim(),
      county,
      city: city.trim() || null,
      age: !isCompany && age ? parseInt(age, 10) : null,
      profession: !isCompany ? profession.trim() : null,
      cui: isCompany ? cui.trim() : null,
      address: isCompany ? address.trim() : null,
      administrator: isCompany ? administrator.trim() : null,
      bio: bio.trim() || null,
      website: isCompany && companyDetails.website.trim() ? companyDetails.website.trim() : null,
      email: isCompany && companyDetails.email.trim() ? companyDetails.email.trim() : null,
      founded_year: isCompany && companyDetails.foundedYear.trim() ? parseInt(companyDetails.foundedYear, 10) : null,
      services: isCompany && companyDetails.services.trim() ? parseServices(companyDetails.services) : null,
      profile_completed: true,
      account_status: isCompany ? 'pending_payment' : 'active',
    };

    // 1. Create auth user with full profile metadata
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/cont`,
        data: {
          ...profilePayload,
          privacy_policy_version: PRIVACY_POLICY_VERSION,
          profile_promotion_version: PRIVACY_POLICY_VERSION,
        },
      },
    });

    if (signUpError) {
      setStatus('error');
      if (signUpError.message.toLowerCase().includes('already')) {
        setMessage('Există deja un cont cu acest email. Te poți conecta direct.');
      } else {
        setMessage(signUpError.message || 'Contul nu a putut fi creat. Încearcă din nou.');
      }
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const redirectTarget = safeInternalRedirect(
      searchParams.get('redirect') ?? (isCompany ? '/solicita?plan=company' : '/cont'),
    );
    if (redirectTarget !== '/cont') {
      try {
        localStorage.setItem(POST_AUTH_REDIRECT_KEY, redirectTarget);
      } catch {
        // Continue with the normal account flow when storage is unavailable.
      }
    }

    // 2. Cache pending profile data for auto-restoration
    try {
      localStorage.setItem(
        'blue_card_pending_profile',
        JSON.stringify({
          email: email.trim(),
          payload: {
            ...profilePayload,
            user_id: signUpData?.user?.id,
          },
        })
      );
    } catch {
      // storage blocked
    }

    // 3. Cache email for auto-fill on login
    try {
      localStorage.setItem('blue_card_remember_email', email.trim());
    } catch {
      // storage blocked
    }

    // 4. If session is available immediately, save directly to profiles table!
    if (signUpData?.session && signUpData.user) {
      const { error: profileError } = await supabase.from('profiles').upsert({
        ...profilePayload,
        user_id: signUpData.user.id,
      });
      if (profileError) {
        setStatus('error');
        setMessage(`Contul a fost creat, dar profilul nu a putut fi salvat: ${profileError.message}`);
        return;
      }
      try {
        localStorage.removeItem(POST_AUTH_REDIRECT_KEY);
      } catch {
        // Ignore blocked storage.
      }
      window.location.href = redirectTarget;
      return;
    }

    setStatus('success');
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');

    if (rememberMe) {
      try {
        localStorage.setItem('blue_card_remember_email', email.trim());
        localStorage.setItem('blue_card_remember_me', 'true');
      } catch {
        // storage blocked
      }
    } else {
      try {
        localStorage.removeItem('blue_card_remember_email');
        localStorage.setItem('blue_card_remember_me', 'false');
      } catch {
        // storage blocked
      }
    }

    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setStatus('error');
      setMessage('Email sau parolă incorectă.');
      return;
    }
    setStatus('idle');
    const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    let pendingRedirect: string | null = null;
    try {
      pendingRedirect = localStorage.getItem(POST_AUTH_REDIRECT_KEY);
      localStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    } catch {
      // Continue with the redirect in the current URL if storage is unavailable.
    }
    const safeTarget = safeInternalRedirect(searchParams?.get('redirect') ?? pendingRedirect);
        window.location.href = safeTarget;
  };

  const handleOAuthSignIn = async (provider: OAuthProvider) => {
    if (!privacyAcknowledged || !promotionAccepted) {
      setStatus('error');
      setMessage('Bifează ambele confirmări privind datele personale și promovarea profilului înainte de conectarea socială.');
      return;
    }

    setStatus('submitting');
    setMessage('');

    const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const redirectTarget = safeInternalRedirect(searchParams?.get('redirect') ?? '/cont');

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/cont?redirect=${encodeURIComponent(redirectTarget)}`,
        queryParams: provider === 'google' ? {
          access_type: 'offline',
          prompt: 'consent',
        } : {},
      },
    });

    if (error) {
      setStatus('error');
      setMessage(`Eroare la conectarea cu ${provider === 'linkedin_oidc' ? 'LinkedIn' : provider.charAt(0).toUpperCase() + provider.slice(1)}: ${error.message}`);
    }
  };

  const handleReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/cont`,
    });
    if (error) {
      setStatus('error');
      setMessage('Linkul nu a putut fi trimis. Încearcă din nou în câteva momente.');
      return;
    }
    setStatus('success');
  };

  const handleActivateFromLink = async () => {
    if (!pasteLink.trim()) return;
    setPasteLoading(true);
    setPasteError('');
    try {
      const trimmed = pasteLink.trim();

      if (trimmed.includes('#')) {
        const hash = trimmed.split('#')[1];
        const hashParams = new URLSearchParams(hash);
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
          window.location.href = '/cont';
          return;
        }
      }

      let urlObj: URL | null = null;
      try {
        urlObj = new URL(trimmed.startsWith('http') ? trimmed : `http://dummy.com/${trimmed}`);
      } catch {
        // continue
      }

      if (urlObj) {
        const code = urlObj.searchParams.get('code');
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          window.location.href = '/cont';
          return;
        }

        const token = urlObj.searchParams.get('token') || urlObj.searchParams.get('token_hash');
        const typeParam = urlObj.searchParams.get('type') as 'signup' | 'recovery' | null;
        if (token) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: typeParam ?? 'signup',
          });
          if (error) throw error;
          window.location.href = '/cont';
          return;
        }
      }

      throw new Error(
        'Nu am putut extrage tokenul. Copiază tot linkul din email sau din bara de adrese a browserului.'
      );
    } catch (err: unknown) {
      setPasteError(err instanceof Error ? err.message : 'Eroare la activarea contului.');
    } finally {
      setPasteLoading(false);
    }
  };

  const submitting = status === 'submitting';

  return (
    <div className={`mx-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 ${mode === 'signup' ? 'max-w-3xl' : 'max-w-md'}`}>
      {/* Top Header Tabs */}
      {mode !== 'reset' && (
        <div className="mb-8 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-xs sm:text-sm font-bold transition-all ${
              mode === 'signup'
                ? 'bg-brand-700 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Creează cont & profil
          </button>
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-xs sm:text-sm font-bold transition-all ${
              mode === 'signin'
                ? 'bg-brand-700 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="h-4 w-4" />
            Intră în cont
          </button>
        </div>
      )}

      {/* SIGN IN MODE */}
      {mode === 'signin' && (
        <>
          <h1 className="text-2xl font-bold leading-[1.2] text-slate-900">Intră în contul tău</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Conectează-te pentru a-ți gestiona profilul profesional, portofoliul și activitatea pe platformă.
          </p>

          <form onSubmit={handleSignIn} noValidate className="mt-6 space-y-5">
            <div>
              <p className="mb-3 text-sm font-semibold text-slate-800">
                Confirmă înainte de conectarea cu Google, Facebook sau LinkedIn:
              </p>
              <PrivacyAgreement
                acknowledged={privacyAcknowledged}
                promotionAccepted={promotionAccepted}
                onAcknowledgedChange={setPrivacyAcknowledged}
                onPromotionChange={setPromotionAccepted}
                disabled={submitting}
              />
            </div>
            <div className="grid grid-cols-3 gap-3 mb-6">
              <button
                type="button"
                onClick={() => void handleOAuthSignIn('google')}
                disabled={submitting || !privacyAcknowledged || !promotionAccepted}
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                title="Conectare cu Google"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => void handleOAuthSignIn('facebook')}
                disabled={submitting || !privacyAcknowledged || !promotionAccepted}
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                title="Conectare cu Facebook"
              >
                <svg className="h-5 w-5 fill-[#1877F2]" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => void handleOAuthSignIn('linkedin_oidc')}
                disabled={submitting || !privacyAcknowledged || !promotionAccepted}
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                title="Conectare cu LinkedIn"
              >
                <svg className="h-5 w-5 fill-[#0A66C2]" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.454c.98 0 1.775-.773 1.775-1.729V1.729C24 .774 23.205 0 22.225 0z" />
                </svg>
              </button>
            </div>

            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-500">Sau conectare cu email</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Email
                <div className="relative mt-2">
                  <Mail className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClass} pl-11`}
                    placeholder="nume@exemplu.ro"
                    required
                  />
                </div>
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="block text-sm font-semibold text-slate-800">Parolă</span>
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-800 hover:underline"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Am uitat parola
                </button>
              </div>
              <div className="relative mt-2">
                <Lock className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pl-11`}
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {/* Remember me on device option */}
            <div className="flex items-center justify-between py-1">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-700/20"
                />
                <span>Ține-mă minte pe acest dispozitiv</span>
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Intrare directă
              </span>
            </div>

            {status === 'error' && <FormError message={message} />}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
              {submitting ? 'Se conectează...' : 'Intră în cont'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('reset')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700"
            >
              <KeyRound className="h-4 w-4 text-brand-700" />
              Am uitat parola • Resetare cont
            </button>
          </form>

          <div className="mt-8 border-t border-slate-200 pt-6 text-center">
            <p className="text-sm text-slate-600">
              Nu ai încă un cont?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-bold text-brand-700 underline transition-colors hover:text-brand-800"
              >
                Creează cont de persoană fizică sau firmă
              </button>
            </p>
          </div>
        </>
      )}

      {/* SIGN UP ACTIVATION VIEW (AFTER SUBMISSION) */}
      {mode === 'signup' && status === 'success' && (
        <div className="space-y-6 text-center py-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700 shadow-sm">
            <MailCheck className="h-8 w-8" />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Contul și profilul au fost înregistrate!
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              Verifică-ți adresa de email pentru confirmarea contului
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 leading-relaxed">
              Ți-am trimis un email securizat cu linkul de activare a profilului la adresa:
            </p>
            <div className="mt-3 inline-block rounded-xl border border-brand-200 bg-brand-50/70 px-4 py-2 font-mono text-sm font-bold text-brand-900 shadow-xs">
              {email}
            </div>
          </div>

          {/* Step-by-step guidance */}
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left space-y-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Următorii pași pentru activare:
            </h2>
            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-700">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white">
                1
              </span>
              <p>
                Deschide căsuța poștală <strong>{email}</strong> și caută emailul primit de la <strong>Blue Card / Supabase</strong> (verifică și dosarul <em>Spam / Junk</em> dacă nu apare în Inbox).
              </p>
            </div>
            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-700">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white">
                2
              </span>
              <p>
                Apasă pe butonul sau linkul de confirmare din email pentru a-ți activa profilul.
              </p>
            </div>
            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-700">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                3
              </span>
              <p>
                După confirmarea emailului, conectează-te cu emailul și parola. Pentru contul de firmă vei continua
                la checkout-ul Stripe de 5 lei/lună, iar contul va fi activat după confirmarea plății.
              </p>
            </div>
          </div>

          {/* Localhost resolver card */}
          <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-left text-xs leading-relaxed text-amber-950">
            <p className="font-bold text-amber-900">
              Apare eroarea „localhost a refuzat conexiunea” la clic pe linkul din email?
            </p>
            <p className="mt-1 text-slate-600">
              Copiază linkul primit în email sau adresa apărută în bara browserului și lipește-o aici pentru activare directă:
            </p>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={pasteLink}
                onChange={(e) => setPasteLink(e.target.value)}
                placeholder="Lipește linkul de confirmare din email aici..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
              <button
                type="button"
                onClick={handleActivateFromLink}
                disabled={pasteLoading || !pasteLink.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
              >
                {pasteLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Activează profilul acum
              </button>
            </div>
            {pasteError && <p className="mt-2 font-semibold text-red-600">{pasteError}</p>}
          </div>

          {/* Action buttons */}
          <div className="mx-auto max-w-md space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-brand-800 hover:shadow-lg"
            >
              <LogIn className="h-4 w-4" />
              Am activat profilul • Intră în cont cu email și parolă
            </button>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
            >
              Modifică datele de înregistrare sau adresa de email
            </button>
          </div>
        </div>
      )}

      {/* SIGN UP & PROFILE CREATION MODE (THE ALL-IN-ONE FORM) */}
      {mode === 'signup' && status !== 'success' && (
        <>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                Creează cont & profil profesional
              </h1>
              <p className="text-sm text-slate-600">
                Alege tipul contului și completează datele pentru activare.
              </p>
            </div>
          </div>

          <form onSubmit={handleSignUp} noValidate className="mt-8 space-y-8">
            <div hidden className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6 mb-8">
              <h2 className="text-sm font-bold text-slate-900 mb-4">Autentificare pentru conturi sociale existente:</h2>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => void handleOAuthSignIn('google')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => void handleOAuthSignIn('facebook')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <svg className="h-5 w-5 fill-[#1877F2]" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={() => void handleOAuthSignIn('linkedin_oidc')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <svg className="h-5 w-5 fill-[#0A66C2]" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.454c.98 0 1.775-.773 1.775-1.729V1.729C24 .774 23.205 0 22.225 0z" />
                  </svg>
                  LinkedIn
                </button>
              </div>
            </div>

            <div className="relative mb-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-4 text-slate-500 font-bold tracking-wider">Creează cont nou cu email</span>
              </div>
            </div>

            {/* 1. Account Category Selection Cards */}
            <div>
              <label className="block text-sm font-bold text-slate-900">
                1. Alege tipul contului tău:
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {/* Persoana Fizica */}
                <button
                  type="button"
                  onClick={() => setSelectedType('individual')}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                    selectedType === 'individual'
                      ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <User className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-bold text-slate-900">Persoană fizică</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Meseriaș, dulgher, instalator, zidar sau profesionist independent.
                  </p>
                </button>

                {/* Firma de Constructii */}
                <button
                  type="button"
                  onClick={() => setSelectedType('construction_company')}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                    selectedType === 'construction_company'
                      ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-bold text-slate-900">Firmă de construcții</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Societate comercială, antreprenor general sau subantreprenor.
                  </p>
                </button>

                {/* Furnizor de Cursuri */}
                <button
                  type="button"
                  onClick={() => setSelectedType('course_provider')}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                    selectedType === 'course_provider'
                      ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-bold text-slate-900">Furnizor de cursuri</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Centru de formare profesională, școală de meserii sau cursuri acreditate.
                  </p>
                </button>

                {/* Furnizor de Materiale */}
                <button
                  type="button"
                  onClick={() => setSelectedType('materials_supplier')}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all sm:col-span-2 lg:col-span-3 ${
                    selectedType === 'materials_supplier'
                      ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <Truck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Furnizor de materiale</p>
                      <p className="text-xs text-slate-500">
                        Depozit de construcții, distribuitor sau producător de materiale și echipamente.
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Authentication credentials */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6">
              <h2 className="text-sm font-bold text-slate-900">2. Date de acces în cont (Autentificare):</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Email de conectare *
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="adresa@exemplu.ro"
                      className={`mt-1.5 ${inputClass}`}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Parolă cont (minim 8 caractere) *
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`mt-1.5 ${inputClass}`}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Confirmă parola *
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`mt-1.5 ${inputClass}`}
                      required
                    />
                  </label>
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 border border-slate-200">
                  <span>Ai deja un cont pe platformă pentru acest email?</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="font-bold text-brand-700 hover:text-brand-800 hover:underline"
                    >
                      Intră în cont
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="inline-flex items-center gap-1 font-bold text-amber-700 hover:text-amber-800 hover:underline"
                    >
                      <KeyRound className="h-3 w-3" />
                      Am uitat parola
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Personal or Company Identification Details */}
            <div className="space-y-5">
              <h2 className="text-sm font-bold text-slate-900">
                3. Date {isCompany ? 'de identificare firmă / entitate' : 'personale și profesionale'}:
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-800">
                  {selectedType === 'individual'
                    ? 'Nume și prenume *'
                    : selectedType === 'course_provider'
                    ? 'Denumire centru / firmă de cursuri *'
                    : 'Denumire firmă (SC ... SRL) *'}
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      selectedType === 'individual'
                        ? 'Ion Popescu'
                        : selectedType === 'course_provider'
                        ? 'Centrul de Formare Profesională Constructorul'
                        : 'SC Construct Grup SRL'
                    }
                    className={`mt-1.5 ${inputClass}`}
                    required
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-800">
                  Telefon de contact *
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="07xx xxx xxx"
                    className={`mt-1.5 ${inputClass}`}
                    required
                  />
                </label>
              </div>

              {/* Location */}
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Județ *
                  <select
                    value={county}
                    onChange={(e) => setCounty(e.target.value)}
                    className={`mt-1.5 ${inputClass}`}
                    required
                  >
                    <option value="">Alege județul</option>
                    {counties.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-800">
                  Localitate (oraș / comună)
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="București, Cluj-Napoca, etc."
                    className={`mt-1.5 ${inputClass}`}
                  />
                </label>
              </div>

              {/* Individual Fields */}
              {selectedType === 'individual' && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    Meserie / Calificare *
                    <input
                      type="text"
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      placeholder="Ex: Zidar, Fierar-betonist, Dulgher, Instalator..."
                      className={`mt-1.5 ${inputClass}`}
                      required
                    />
                  </label>

                  <label className="block text-xs font-semibold text-slate-800">
                    Vârstă (ani împliniți, min. 18) *
                    <input
                      type="number"
                      min="18"
                      max="100"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="35"
                      className={`mt-1.5 ${inputClass}`}
                      required
                    />
                  </label>
                </div>
              )}

              {/* Company / Course Provider Fields */}
              {isCompany && (
                <>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-slate-800">
                      CUI (Cod Unic de Înregistrare) *
                      <input
                        type="text"
                        value={cui}
                        onChange={(e) => setCui(e.target.value)}
                        placeholder="RO12345678"
                        className={`mt-1.5 ${inputClass}`}
                        required
                      />
                    </label>

                    <label className="block text-xs font-semibold text-slate-800">
                      Nume administrator / reprezentant legal *
                      <input
                        type="text"
                        value={administrator}
                        onChange={(e) => setAdministrator(e.target.value)}
                        placeholder="Nume Prenume"
                        className={`mt-1.5 ${inputClass}`}
                        required
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-semibold text-slate-800">
                    Adresă sediu social *
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Str. Constructorilor nr. 10, sediu central"
                      className={`mt-1.5 ${inputClass}`}
                      required
                    />
                  </label>

                  {/* Extra Company / Course details */}
                  <div className="pt-2">
                    <p className="mb-3 text-xs font-bold text-slate-900">
                      {selectedType === 'course_provider'
                        ? 'Cursuri, acreditări și detalii prezentare:'
                        : 'Servicii, prezentare și website:'}
                    </p>
                    <CompanyDetailsFields
                      values={companyDetails}
                      onChange={setCompanyDetails}
                      disabled={submitting}
                    />
                  </div>
                </>
              )}

              {/* Bio / Description */}
              <label className="block text-xs font-semibold text-slate-800">
                {isCompany ? 'Prezentare scurtă activitate' : 'Despre mine și experiența mea (opțional)'}
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={
                    isCompany
                      ? 'Prezintă pe scurt activitatea firmei, echipa sau cursurile de calificare oferite...'
                      : 'Descrie experiența ta în construcții, proiectele executate și disponibilitatea...'
                  }
                  className={`mt-1.5 ${inputClass}`}
                />
              </label>
            </div>

            <ProfileVisibilityNotice />
            <PrivacyAgreement acknowledged={privacyAcknowledged} promotionAccepted={promotionAccepted}
              onAcknowledgedChange={setPrivacyAcknowledged} onPromotionChange={setPromotionAccepted} disabled={submitting} />
            {status === 'error' && <FormError message={message} />}

            {/* Submit button */}
            <button
              type="submit"
              disabled={submitting || !privacyAcknowledged || !promotionAccepted}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-8 py-4 text-base font-bold text-white shadow-lg transition-all hover:bg-brand-800 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
              {submitting
                ? 'Se înregistrează contul și profilul...'
                : selectedType === 'individual'
                ? 'Creează cont persoană fizică'
                : 'Confirmă și continuă la plata de 5 lei/lună'}
            </button>
          </form>

          {/* Footer switcher */}
          <div className="mt-8 border-t border-slate-200 pt-6 text-center">
            <p className="text-sm text-slate-600">
              Ai deja un cont creat?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-bold text-brand-700 underline transition-colors hover:text-brand-800"
              >
                Intră în contul tău
              </button>
              <span className="mx-2 text-slate-300">|</span>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="inline-flex items-center gap-1 font-bold text-amber-700 underline transition-colors hover:text-amber-800"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Am uitat parola
              </button>
            </p>

            <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowManualActivator(!showManualActivator)}
                  className="text-xs font-semibold text-slate-500 underline hover:text-brand-700"
                >
                  {showManualActivator
                    ? 'Ascunde activarea manuală'
                    : 'Ai primit deja linkul pe email cu localhost? Activează direct'}
                </button>

                {showManualActivator && (
                  <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-xs">
                    <p className="font-bold text-slate-800">
                      Lipește linkul sau adresa din email / browser:
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={pasteLink}
                        onChange={(e) => setPasteLink(e.target.value)}
                        placeholder="Ex: http://localhost:3000/#access_token=..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={handleActivateFromLink}
                        disabled={pasteLoading || !pasteLink.trim()}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
                      >
                        {pasteLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        Activează
                      </button>
                    </div>
                    {pasteError && <p className="mt-1.5 font-semibold text-red-600">{pasteError}</p>}
                </div>
                )}
              </div>
          </div>
        </>
      )}

      {/* PASSWORD RESET MODE */}
      {mode === 'reset' && (
        <>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold leading-tight text-slate-900">
                Am uitat parola
              </h1>
              <p className="text-xs text-slate-500">
                Resetare securizată pentru orice tip de cont
              </p>
            </div>
          </div>

          {status === 'success' ? (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
                <div>
                  <p className="font-bold">Emailul de resetare a fost trimis!</p>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                    Dacă adresa <strong>{email}</strong> este înregistrată pe platformă (persoană fizică, firmă de construcții sau furnizor de cursuri/materiale), vei primi un link securizat pentru setarea unei parole noi. Verifică și folderul Spam / Junk.
                  </p>
                </div>
              </div>

              {/* Direct paste link activator */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <p className="font-bold text-slate-800">
                  Linkul din email dă eroare cu localhost?
                </p>
                <p className="mt-1 text-slate-600">
                  Copiază adresa din email și lipește-o mai jos pentru a trece direct la setarea noii parole:
                </p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={pasteLink}
                    onChange={(e) => setPasteLink(e.target.value)}
                    placeholder="Lipește linkul complet din email..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleActivateFromLink}
                    disabled={pasteLoading || !pasteLink.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
                  >
                    {pasteLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Continuă
                  </button>
                </div>
                {pasteError && <p className="mt-1.5 font-semibold text-red-600">{pasteError}</p>}
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="w-full rounded-full bg-brand-700 py-3 text-center text-sm font-semibold text-white transition hover:bg-brand-800"
                >
                  Înapoi la conectare
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Trimite din nou pe altă adresă de email
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReset} noValidate className="mt-6 space-y-5">
              <p className="text-sm leading-relaxed text-slate-600">
                Valabil pentru oricare tip de cont: <strong>Persoană fizică</strong>, <strong>Firmă de construcții</strong>, <strong>Furnizor de cursuri</strong> sau <strong>Furnizor de materiale</strong>. Introdu emailul contului și îți trimitem linkul de resetare.
              </p>
              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Adresă email cont
                  <div className="relative mt-2">
                    <Mail className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`${inputClass} pl-11`}
                      placeholder="nume@exemplu.ro"
                      required
                    />
                  </div>
                </label>
              </div>
              {status === 'error' && <FormError message={message} />}
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />}
                {submitting ? 'Se trimite linkul...' : 'Trimite link de resetare parolă'}
              </button>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pt-2">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Înapoi la conectare
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="text-xs sm:text-sm font-medium text-slate-600 hover:text-brand-700 hover:underline"
                >
                  Vrei să-ți creezi un cont nou?
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
