import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Award, CheckCircle2, CreditCard, Loader2, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';
import FormError from '@/components/admin/FormError';
import { counties } from '@/data/counties';
import { BLUE_CARD_TRADES } from '@/data/blueCardQuiz';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import { withReferralCode } from '@/lib/referral';
import BlueCardVerificationForm from '@/components/blue-card/BlueCardVerificationForm';
import PhysicalBlueCardOrder from '@/components/blue-card/PhysicalBlueCardOrder';
import ProfileVisibilityNotice from '@/components/profile/ProfileVisibilityNotice';
import PrivacyAgreement, { PRIVACY_POLICY_VERSION } from '@/components/legal/PrivacyAgreement';

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function BlueCardPage() {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [county, setCounty] = useState('');
  const [city, setCity] = useState('');
  const [age, setAge] = useState('');
  const [profession, setProfession] = useState('');
  const [bio, setBio] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [promotionAccepted, setPromotionAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!profile || profile.account_category !== 'individual') return;
    setFullName((value) => value || profile.full_name);
    setEmail((value) => value || user?.email || '');
    setPhone((value) => value || profile.phone);
    setCounty((value) => value || profile.county);
    setCity((value) => value || profile.city || '');
    setAge((value) => value || profile.age?.toString() || '');
    setProfession((value) => value || (BLUE_CARD_TRADES.includes(profile.profession as (typeof BLUE_CARD_TRADES)[number]) ? profile.profession ?? '' : ''));
    setBio((value) => value || profile.bio || '');
  }, [profile, user?.email]);

  const startCheckout = useCallback(async (accessToken?: string) => {
    if ((!user && !accessToken) || startingCheckout) return;
    setStartingCheckout(true);
    setError('');
    const { data, error: checkoutError } = await supabase.functions.invoke('create-blue-card-checkout', {
      body: withReferralCode({}),
      ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
    });
    if (checkoutError) {
      setError(checkoutError.message || 'Nu am putut iniția plata. Încearcă din nou.');
      setStartingCheckout(false);
      return;
    }
    if (!data || typeof data.url !== 'string' || !data.url.startsWith('https://checkout.stripe.com/')) {
      setError('Stripe nu a returnat un link de plată valid.');
      setStartingCheckout(false);
      return;
    }
    window.location.assign(data.url);
  }, [startingCheckout, user]);

  const submitApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!acceptedTerms) {
      setError('Confirmă că ai citit și accepți termenii și condițiile.');
      return;
    }
    if (!user && (!privacyAcknowledged || !promotionAccepted)) {
      setError('Confirmă informarea privind datele și promovarea profilului.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Introdu numele complet.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Introdu o adresă de email validă.');
      return;
    }
    if (!/^[+0-9\s()-]{6,30}$/.test(phone.trim())) {
      setError('Introdu un număr de telefon valid.');
      return;
    }
    if (!county) {
      setError('Alege județul.');
      return;
    }
    const ageValue = Number(age);
    if (!Number.isInteger(ageValue) || ageValue < 18 || ageValue > 100) {
      setError('Blue Card este disponibil persoanelor cu vârsta de cel puțin 18 ani.');
      return;
    }
    if (!BLUE_CARD_TRADES.includes(profession as (typeof BLUE_CARD_TRADES)[number])) {
      setError('Alege meseria pentru care dorești să susții chestionarul de verificare.');
      return;
    }
    if (!user && password.length < 8) {
      setError('Alege o parolă de cel puțin 8 caractere.');
      return;
    }
    if (!user && password !== confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }

    setSubmitting(true);
    const profilePayload = {
      account_category: 'individual',
      company_type: null,
      full_name: fullName.trim(),
      phone: phone.trim(),
      county,
      city: city.trim() || null,
      age: ageValue,
      profession: profession.trim(),
      cui: null,
      address: null,
      administrator: null,
      bio: bio.trim() || null,
      website: null,
      email: null,
      founded_year: null,
      services: null,
      profile_completed: true,
    };

    if (user) {
      const { data: existingProfile, error: profileLookupError } = await supabase
        .from('profiles')
        .select('account_category')
        .eq('user_id', user.id)
        .maybeSingle();
      if (profileLookupError) {
        setSubmitting(false);
        setError('Tipul contului nu a putut fi verificat. Încearcă din nou.');
        return;
      }
      if (existingProfile) {
        setSubmitting(false);
        setError('Profilul contului existent nu a fost încărcat. Reîncarcă pagina pentru a continua fără modificarea tipului de cont.');
        return;
      }
      if (user.user_metadata?.account_category === 'company') {
        setSubmitting(false);
        setError('Finalizează mai întâi profilul firmei, apoi poți solicita Blue Card fără să schimbi tipul contului.');
        return;
      }
      const { error: saveError } = await supabase
        .from('profiles')
        .upsert({ ...profilePayload, user_id: user.id }, { onConflict: 'user_id' });
      if (saveError) {
        setSubmitting(false);
        setError('Datele profilului nu au putut fi salvate. Încearcă din nou.');
        return;
      }
      setSubmitting(false);
      await refreshProfile();
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/cont?redirect=${encodeURIComponent('/blue-card')}`,
        data: {
          ...profilePayload,
          privacy_policy_version: PRIVACY_POLICY_VERSION,
          profile_promotion_version: PRIVACY_POLICY_VERSION,
        },
      },
    });

    if (signUpError) {
      setSubmitting(false);
      setError(signUpError.message.toLowerCase().includes('already')
        ? 'Există deja un cont cu acest email. Intră în cont pentru a continua.'
        : 'Contul nu a putut fi creat. Verifică datele și încearcă din nou.');
      return;
    }

    if (!data.user) {
      setSubmitting(false);
      setError('Contul nu a putut fi creat. Încearcă din nou.');
      return;
    }
    if (data.user.identities?.length === 0) {
      setSubmitting(false);
      setError('Există deja un cont cu acest email. Intră în cont pentru a continua.');
      return;
    }

    try {
      localStorage.setItem(
        'blue_card_pending_profile',
        JSON.stringify({
          email: email.trim(),
          payload: { ...profilePayload, user_id: data.user.id },
        }),
      );
    } catch {
      setSubmitting(false);
      setError('Datele nu au putut fi pregătite în acest browser. Activează stocarea locală și încearcă din nou.');
      return;
    }

    if (data.session) {
      const { error: saveError } = await supabase
        .from('profiles')
        .upsert({ ...profilePayload, user_id: data.user.id }, { onConflict: 'user_id' });
      if (saveError) {
        setSubmitting(false);
        setError('Contul a fost creat, dar profilul nu a putut fi salvat. Conectează-te pentru a relua solicitarea.');
        return;
      }
      setSubmitting(false);
      await refreshProfile();
      return;
    }

    setSubmitting(false);
    setNotice(`Am trimis un link de confirmare la ${email.trim()}. Confirmă adresa și autentifică-te pentru a continua verificarea Blue Card.`);
  };

  const searchParams = new URLSearchParams(window.location.search);
  const paymentResult = searchParams.get('payment');
  const requestedCheckoutPlan = searchParams.get('plan') === 'unionist' ? 'unionist' : 'blue_card';

  useEffect(() => {
    if (paymentResult !== 'success' || !user || profile?.blue_card_active) return;
    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      void refreshProfile();
      if (attempts >= 20) window.clearInterval(interval);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [paymentResult, profile?.blue_card_active, refreshProfile, user]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800">
            <ArrowLeft className="h-4 w-4" />
            Înapoi la site
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
        <section className="h-fit rounded-3xl bg-gradient-to-br from-brand-900 to-brand-700 p-7 text-white shadow-xl sm:p-9">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-brand-100">
            <Award className="h-4 w-4" />
            Card digital pentru profesioniști
          </span>
          <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">Solicită Blue Card</h1>
          <p className="mt-4 leading-relaxed text-brand-100">
            Blue Card este profilul profesional verificabil al persoanei din domeniul construcțiilor.
            Completează datele tale fără să ai deja un cont pe platformă.
          </p>
          <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-100">Abonament</p>
            <p className="mt-2 text-3xl font-bold">
              {requestedCheckoutPlan === 'unionist' ? '150 lei' : '100 lei'}
              <span className="text-base font-medium text-brand-100"> / lună</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-brand-100">
              Blue Card este disponibil oricărui tip de cont după chestionar și aprobarea verificării de către administrator.
              {requestedCheckoutPlan === 'unionist' && ' Planul de 150 lei include și Marketplace și Sindicatul Virtual.'}
            </p>
          </div>
          <ul className="mt-7 space-y-4 text-sm leading-relaxed text-brand-50">
            <li className="flex gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-gold-300" /> Orice tip de cont poate solicita verificarea Blue Card pentru o persoană profesionistă.</li>
            <li className="flex gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-gold-300" /> Verificare cu chestionar, referințe, diplomă și lucrări.</li>
            <li className="flex gap-3"><UserRound className="h-5 w-5 shrink-0 text-gold-300" /> Profil profesional public cu datele și calificările tale.</li>
            <li className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-gold-300" /> Postările și produsele membrilor sunt distribuite aleatoriu, până la 50% din feedul agregat.</li>
          </ul>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <h2 className="text-2xl font-bold text-slate-900">Datele solicitantului</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Completează formularul. Dacă nu ai cont, vei alege emailul și parola profilului tău.
          </p>
          {!user && (
            <p className="mt-3 text-sm text-slate-600">
              Ai deja cont, inclusiv de firmă?{' '}
              <a href="/cont?mode=signin&redirect=%2Fblue-card" className="font-semibold text-brand-700 underline">
                Autentifică-te pentru a păstra profilul existent.
              </a>
            </p>
          )}

          {paymentResult === 'success' && (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-900">
              Plata a fost trimisă spre confirmare. Activarea Blue Card se face numai după confirmarea webhook-ului Stripe.
            </div>
          )}
          {paymentResult === 'cancelled' && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Plata a fost anulată; Blue Card nu a fost activat.
            </div>
          )}
          {notice && (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-900">
              {notice}
            </div>
          )}

          {user && profile?.blue_card_active && requestedCheckoutPlan !== 'unionist' ? (
            <>
              <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <p className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="h-5 w-5" /> Blue Card activ
                </p>
                <p className="mt-2 text-sm text-emerald-800">Abonamentul tău este activ. Gestionează-ți profilul din cont.</p>
                <a href="/cont" className="mt-4 inline-flex rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
                  Deschide contul
                </a>
              </div>
              {new URLSearchParams(window.location.search).get('physical') === 'success' && (
                <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
                  Plata cardului fizic a fost confirmată. Starea comenzii va fi actualizată după notificarea Stripe.
                </p>
              )}
              {new URLSearchParams(window.location.search).get('physical') === 'cancelled' && (
                <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Plata cardului fizic a fost anulată.</p>
              )}
              <PhysicalBlueCardOrder />
            </>
          ) : paymentResult === 'success' && user ? (
            <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <p className="flex items-center gap-2 font-bold text-amber-900">
                <Loader2 className="h-5 w-5 animate-spin" /> Confirmăm plata
              </p>
              <p className="mt-2 text-sm leading-relaxed text-amber-800">
                Stripe a confirmat revenirea din checkout. Așteptăm notificarea securizată care activează Blue Card;
                nu este nevoie să trimiți din nou formularul.
              </p>
            </div>
          ) : user && profile ? (
            <BlueCardVerificationForm
              profession={profile.profession || ''}
              onStartCheckout={() => {
                if (requestedCheckoutPlan === 'unionist') {
                  window.location.assign('/solicita?plan=unionist');
                } else {
                  void startCheckout();
                }
              }}
              startingCheckout={startingCheckout}
              checkoutPlan={requestedCheckoutPlan}
            />
          ) : (
            <form onSubmit={submitApplication} noValidate className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-800">
                  Nume complet
                  <input value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClass} autoComplete="name" required />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Telefon
                  <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} autoComplete="tel" required />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-800">
                  Email de autentificare
                  <input type="email" value={user?.email ?? email} onChange={(event) => setEmail(event.target.value)} className={inputClass} autoComplete="email" required disabled={Boolean(user)} />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Meserie sau calificare
                  <select value={profession} onChange={(event) => setProfession(event.target.value)} className={inputClass} required>
                    <option value="">Alege meseria</option>
                    {BLUE_CARD_TRADES.map((trade) => <option key={trade} value={trade}>{trade}</option>)}
                  </select>
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-sm font-semibold text-slate-800">
                  Județ
                  <select value={county} onChange={(event) => setCounty(event.target.value)} className={inputClass} required>
                    <option value="">Alege județul</option>
                    {counties.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Localitate
                  <input value={city} onChange={(event) => setCity(event.target.value)} className={inputClass} autoComplete="address-level2" />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Vârstă
                  <input type="number" min="18" max="100" value={age} onChange={(event) => setAge(event.target.value)} className={inputClass} required />
                </label>
              </div>
              <label className="block text-sm font-semibold text-slate-800">
                Despre tine și experiența ta (opțional)
                <textarea value={bio} onChange={(event) => setBio(event.target.value)} className={inputClass} rows={3} maxLength={2000} />
              </label>

              {!user && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Alege parola
                    <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} autoComplete="new-password" minLength={8} required />
                  </label>
                  <label className="block text-sm font-semibold text-slate-800">
                    Confirmă parola
                    <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} autoComplete="new-password" minLength={8} required />
                  </label>
                </div>
              )}

              <ProfileVisibilityNotice />
              {!user && (
                <PrivacyAgreement acknowledged={privacyAcknowledged} promotionAccepted={promotionAccepted}
                  onAcknowledgedChange={setPrivacyAcknowledged} onPromotionChange={setPromotionAccepted} disabled={submitting} />
              )}
              <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
                <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-700/20" />
                <span>Accept <a href="/termeni-si-conditii" className="font-semibold text-brand-700 underline">termenii și condițiile</a> și abonamentul recurent de 100 lei/lună.</span>
              </label>

              {error && <FormError message={error} />}

              <button
                type="submit"
                disabled={submitting || authLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />}
                {submitting ? 'Se creează profilul...' : 'Creează profilul și începe verificarea'}
              </button>
              <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <LockKeyhole className="h-3.5 w-3.5" />
                Datele cardului sunt procesate de Stripe, nu sunt stocate pe platformă.
              </p>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
