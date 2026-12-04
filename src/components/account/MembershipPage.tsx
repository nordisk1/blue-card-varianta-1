import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Loader2, LockKeyhole } from 'lucide-react';
import { accountPlans, type AccountType } from '@/data/accountPlans';
import BrandLogo from '@/components/layout/BrandLogo';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import { withReferralCode } from '@/lib/referral';
import { edgeFunctionErrorMessage } from '@/lib/edge-errors';

type ProfileStatus =
  | 'checking'
  | 'missing'
  | 'error'
  | 'wrong_account'
  | 'pending_payment'
  | 'active'
  | 'past_due'
  | 'canceled';

type PagePlanId = AccountType | 'company-marketplace' | 'marketplace';
const payablePlans: PagePlanId[] = ['member', 'unionist', 'company', 'company-marketplace', 'marketplace'];

function getPlan(): PagePlanId {
  const requested = new URLSearchParams(window.location.search).get('plan');
  return payablePlans.includes(requested as PagePlanId) ? (requested as PagePlanId) : 'member';
}

function signupType(plan: PagePlanId) {
  return plan === 'company' || plan === 'company-marketplace' ? 'construction_company' : 'individual';
}

function checkoutPath(plan: PagePlanId) {
  return `/solicita?plan=${encodeURIComponent(plan)}`;
}

export default function MembershipPage() {
  const { user, profile: authProfile, loading } = useAuth();
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('checking');
  const [verificationApproved, setVerificationApproved] = useState(false);
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [marketplaceAccess, setMarketplaceAccess] = useState(false);
  const [accountCategory, setAccountCategory] = useState<'individual' | 'company' | null>(null);
  const [profileCompleted, setProfileCompleted] = useState(false);
  const autoCheckoutAttempted = useRef(false);
  const planId = getPlan();
  const plan = planId === 'marketplace'
    ? {
        name: 'Publicare în Marketplace',
        price: '20 lei',
        period: '/lună',
        description: 'Publică până la 20 de anunțuri distincte în fiecare perioadă de facturare Stripe, pentru orice tip de cont.',
      }
    : planId === 'company-marketplace'
    ? {
        name: 'Integrare în Marketplace',
        price: '20 lei',
        period: '/lună',
        description: 'Abonamentul total al firmei, inclusiv contul de bază, permite publicarea anunțurilor de prezentare.',
      }
    : accountPlans.find((candidate) => candidate.id === planId)!;
  const returnPath = checkoutPath(planId);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setProfileStatus('missing');
      return;
    }

    let cancelled = false;
    setProfileStatus('checking');
    setMarketplaceAccess(false);
    setAccountCategory(null);
    supabase
      .from('profiles')
      .select('account_category, account_status, profile_completed, marketplace_access')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        const profile = data ?? (authProfile?.user_id === user.id ? authProfile : null);
        if (error && !profile) {
          setProfileStatus('error');
        } else if (!profile) {
          setProfileStatus('missing');
        } else if ((planId === 'company' || planId === 'company-marketplace') && profile.account_category !== 'company') {
          setProfileStatus('wrong_account');
        } else {
          setMarketplaceAccess(profile.marketplace_access === true);
          setAccountCategory(profile.account_category === 'company' ? 'company' : 'individual');
          setProfileCompleted(profile.profile_completed === true);
          setProfileStatus(
            (profile.profile_completed === true || planId === 'marketplace')
              ? profile.account_status as ProfileStatus
              : 'missing',
          );
        }
      }, () => {
        if (!cancelled) setProfileStatus('error');
      });

    supabase
      .from('blue_card_verification_applications')
      .select('review_status')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data?.review_status === 'approved') {
          setVerificationApproved(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, authProfile, loading, planId]);

  const startCheckout = useCallback(async () => {
    if (startingCheckout) return;
    setStartingCheckout(true);
    setCheckoutError('');
    if (planId === 'member') {
      const { data, error } = await supabase.functions.invoke('create-blue-card-checkout', { body: withReferralCode({}) });
      if (error) {
        setCheckoutError(await edgeFunctionErrorMessage(
          error,
          'Plata nu a putut fi inițiată. Verifică dacă cererea ta a fost aprobată de administrator.',
        ));
        setStartingCheckout(false);
        return;
      }
      if (!data || typeof data.url !== 'string' || !data.url.startsWith('https://checkout.stripe.com/')) {
        setCheckoutError('Stripe nu a returnat un link de plată valid.');
        setStartingCheckout(false);
        return;
      }
      window.location.assign(data.url);
      return;
    }
    const checkoutPlan = planId === 'marketplace' || planId === 'company-marketplace'
      ? 'marketplace_access'
      : planId === 'unionist' ? 'unionist' : 'company';
    const { data, error } = await supabase.functions.invoke('create-company-checkout', {
      body: withReferralCode({ plan: checkoutPlan }),
    });
    if (error) {
      setCheckoutError(await edgeFunctionErrorMessage(
        error,
        'Nu am putut iniția plata. Încearcă din nou.',
      ));
      setStartingCheckout(false);
      return;
    }
    if (!data || typeof data.url !== 'string' || !data.url.startsWith('https://checkout.stripe.com/')) {
      setCheckoutError('Stripe nu a returnat un link de plată valid.');
      setStartingCheckout(false);
      return;
    }
    window.location.assign(data.url);
  }, [planId, startingCheckout]);

  useEffect(() => {
    const checkoutRequested = new URLSearchParams(window.location.search).get('checkout') === '1';
    if (
      checkoutRequested &&
      planId === 'marketplace' &&
      profileStatus === 'active' &&
      !marketplaceAccess &&
      !autoCheckoutAttempted.current
    ) {
      autoCheckoutAttempted.current = true;
      void startCheckout();
    }
  }, [planId, profileStatus, marketplaceAccess, startCheckout]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a href="/#conturi" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900">
            <ArrowLeft className="h-4 w-4" />
            Înapoi la planuri
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8 sm:py-16">
        <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            {user ? <CreditCard className="h-6 w-6" /> : <LockKeyhole className="h-6 w-6" />}
          </div>
          <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-brand-700">Solicitare abonament</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight text-slate-900">{plan.name}</h1>
          <p className="mt-3 text-slate-600">{plan.description}</p>
          <p className="mt-5 text-3xl font-bold text-slate-900">
            {plan.price}<span className="ml-1 text-base font-medium text-slate-500">{plan.period}</span>
          </p>

          {!user ? (
            <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-bold text-slate-900">Intră în cont pentru a continua</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Solicitarea și plata sunt disponibile după autentificare. Dacă nu ai cont, completează mai întâi
                formularul de profil.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <a
                  href={`/cont?mode=signin&redirect=${encodeURIComponent(returnPath)}`}
                  className="inline-flex flex-1 items-center justify-center rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  Intră în cont
                </a>
                <a
                  href={`/cont?mode=signup&type=${signupType(planId)}&redirect=${encodeURIComponent(returnPath)}`}
                  className="inline-flex flex-1 items-center justify-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 hover:border-brand-700 hover:text-brand-700"
                >
                  Creează cont și profil
                </a>
              </div>
            </div>
          ) : profileStatus === 'checking' ? (
            <div className="mt-8 flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
              Verificăm profilul contului...
            </div>
          ) : profileStatus === 'missing' || profileStatus === 'error' || profileStatus === 'wrong_account' ? (
            <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-bold text-slate-900">
                {profileStatus === 'error'
                  ? 'Nu am putut verifica profilul'
                  : profileStatus === 'wrong_account'
                    ? 'Acest abonament este doar pentru firme'
                    : 'Completează profilul înainte de solicitare'}
              </h2>
              <p className="mt-2 text-sm text-slate-700">
                {profileStatus === 'error'
                  ? 'Verifică conexiunea, apoi încearcă din nou. Poți continua și la pagina contului.'
                  : profileStatus === 'wrong_account'
                    ? 'Conectează-te cu profilul unei firme sau furnizor.'
                    : 'După completarea profilului vei reveni automat la acest plan.'}
              </p>
              <a
                href={`/cont?edit=profile&redirect=${encodeURIComponent(returnPath)}`}
                className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
              >
                {profileStatus === 'missing' || !profileCompleted ? 'Completează profilul' : 'Reîncearcă'}
              </a>
            </div>
          ) : (planId === 'company-marketplace' || planId === 'marketplace') && profileStatus === 'active' && marketplaceAccess ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5" />
                Publicarea în Marketplace este activă
              </h2>
              <p className="mt-2 text-sm text-emerald-800">
                {accountCategory === 'company'
                  ? 'Anunțurile firmei sunt de prezentare, fără tranzacții prin platformă.'
                  : 'Accesul de publicare a anunțurilor este activ pentru contul tău.'}
              </p>
              <a href="/marketplace?create=1" className="mt-4 inline-flex text-sm font-semibold text-brand-700 underline">
                Publică un anunț
              </a>
            </div>
          ) : planId === 'company' && profileStatus === 'active' ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5" />
                Contul firmei este activ
              </h2>
              <p className="mt-2 text-sm text-emerald-800">Abonamentul lunar de 5 lei este confirmat.</p>
            </div>
          ) : planId === 'unionist' ? (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="font-bold text-slate-900">Planul Sindicat Virtual include toate beneficiile</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Abonament recurent de 150 lei/lună: Blue Card, până la 20 de anunțuri Marketplace pe perioada de
                facturare Stripe și beneficiile Sindicatului Virtual. Este disponibil oricărui tip de cont după
                aprobarea verificării Blue Card. Pentru o firmă, include și menținerea contului activ și anulează
                abonamentele separate de 5, 20 și 100 lei după confirmare.
              </p>
              {new URLSearchParams(window.location.search).get('payment') === 'cancelled' && (
                <p className="mt-3 text-sm text-amber-800">Plata a fost anulată; beneficiile nu au fost activate.</p>
              )}
              {checkoutError && (
                <p className="mt-3 flex items-start gap-2 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {checkoutError}
                </p>
              )}
              <a href="/blue-card?plan=unionist" className="mt-4 inline-flex text-sm font-semibold text-brand-700 underline">
                Completează verificarea Blue Card
              </a>
              <button
                type="button"
                onClick={() => void startCheckout()}
                disabled={startingCheckout || (profileStatus !== 'active' && !profileCompleted)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {startingCheckout ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {startingCheckout ? 'Se deschide Stripe...' : 'Continuă la plata Stripe — 150 lei/lună'}
              </button>
            </div>
          ) : planId === 'marketplace' ? (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="font-bold text-slate-900">Activează publicarea anunțurilor</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Abonament recurent de 20 lei/lună pentru orice cont activ, cu până la 20 de anunțuri distincte în
                fiecare perioadă de facturare Stripe. Firmele publică anunțuri de prezentare;
                tranzacțiile prin platformă rămân supuse regulilor Marketplace aplicabile persoanelor fizice cu Blue Card.
                Plata se procesează securizat prin Stripe.
              </p>
              {accountCategory === 'company' && profileStatus !== 'active' && (
                <p className="mt-3 text-sm text-amber-800">
                  Activează mai întâi contul firmei cu abonamentul recurent de 5 lei/lună.
                  <a href="/solicita?plan=company" className="ml-1 font-semibold underline">Continuă</a>
                </p>
              )}
              {new URLSearchParams(window.location.search).get('payment') === 'cancelled' && (
                <p className="mt-3 text-sm text-amber-800">Plata a fost anulată; accesul nu a fost activat.</p>
              )}
              {checkoutError && (
                <p className="mt-3 flex items-start gap-2 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {checkoutError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void startCheckout()}
                disabled={startingCheckout || profileStatus !== 'active' || marketplaceAccess}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {startingCheckout ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {startingCheckout ? 'Se deschide Stripe...' : 'Continuă la plata Stripe — 20 lei/lună'}
              </button>
            </div>
          ) : planId === 'company' || planId === 'company-marketplace' ? (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="font-bold text-slate-900">
                {planId === 'company-marketplace'
                  ? profileStatus === 'active'
                    ? 'Integrează firma în Marketplace'
                    : 'Activează mai întâi contul firmei'
                  : profileStatus === 'past_due'
                    ? 'Actualizează plata abonamentului'
                    : 'Activează contul firmei'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {planId === 'company-marketplace'
                  ? 'Abonamentul Marketplace de 20 lei/lună este separat de abonamentul firmei de 5 lei/lună; ambele rămân recurente. Pentru firme, anunțurile sunt doar de prezentare, iar vânzările prin platformă sunt rezervate persoanelor fizice.'
                  : 'Plată recurentă de 5 lei/lună, securizată prin Stripe. Contul se activează doar după confirmarea plății.'}
                {' '}Nu introducem datele cardului pe acest site.
              </p>
              {new URLSearchParams(window.location.search).get('payment') === 'cancelled' && (
                <p className="mt-3 text-sm text-amber-800">Plata a fost anulată; contul nu a fost activat.</p>
              )}
              {checkoutError && (
                <p className="mt-3 flex items-start gap-2 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {checkoutError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void startCheckout()}
                disabled={startingCheckout || (planId === 'company-marketplace' && profileStatus !== 'active')}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {startingCheckout ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {startingCheckout
                  ? 'Se deschide Stripe...'
                  : `Confirmă și plătește ${planId === 'company-marketplace' ? '20' : '5'} lei/lună`}
              </button>
              {planId === 'company-marketplace' && profileStatus !== 'active' && (
                <a
                  href="/solicita?plan=company"
                  className="mt-4 block text-center text-sm font-semibold text-brand-700 underline underline-offset-4"
                >
                  Activează mai întâi contul firmei cu planul de bază
                </a>
              )}
            </div>
          ) : planId === 'member' ? (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="font-bold text-slate-900">Abonament Membru Blue Card · 100 lei/lună</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Abonamentul include profil profesional verificat, recenzii și afișare prioritară a postărilor în feed.
                Plata securizată prin Stripe este disponibilă după aprobarea de către administrator.
              </p>
              {checkoutError && (
                <p className="mt-3 flex items-start gap-2 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {checkoutError}
                </p>
              )}
              {verificationApproved ? (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Cererea ta a fost aprobată de administrator! Plata este deblocată.
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  Verificarea necesită aprobarea administratorului înainte de prima plată.
                </div>
              )}
              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={() => void startCheckout()}
                  disabled={startingCheckout || !verificationApproved}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {startingCheckout ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {startingCheckout ? 'Se deschide Stripe...' : 'Continuă la plata Stripe — 100 lei/lună'}
                </button>
                <a
                  href="/blue-card"
                  className="block text-center text-xs font-semibold text-brand-700 underline"
                >
                  {verificationApproved
                    ? 'Vezi dosarul Blue Card aprobat'
                    : 'Completează profilul, chestionarul și referințele telefonice pentru Blue Card'}
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="font-bold text-slate-900">Cont autentificat</h2>
              <p className="mt-2 text-sm text-slate-600">{user.email}</p>
              <p className="mt-4 text-sm leading-relaxed text-slate-700">
                Plata recurentă securizată prin Stripe va fi disponibilă după configurarea funcției backend și a
                produselor de abonament. Nu introducem datele cardului pe acest site.
              </p>
              <button
                type="button"
                disabled
                className="mt-5 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-slate-300 px-5 py-3 text-sm font-semibold text-slate-600"
              >
                <LockKeyhole className="h-4 w-4" />
                Plata Stripe va fi activată ulterior
              </button>
            </div>
          )}

          {planId === 'unionist' && (
            <a href="/sindicat" className="mt-6 block text-center text-sm font-semibold text-brand-700 underline underline-offset-4">
              Citește beneficiile Sindicatului Virtual
            </a>
          )}
        </section>
      </main>
    </div>
  );
}
