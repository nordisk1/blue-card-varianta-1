import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import PrivacyAgreement, { PRIVACY_POLICY_VERSION } from './PrivacyAgreement';

export default function PrivacyGate({ children }: { children: ReactNode }) {
  const { user, loading, isPasswordRecovery, signOut } = useAuth();
  const [status, setStatus] = useState<'loading' | 'required' | 'accepted' | 'error'>('loading');
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [promotionAccepted, setPromotionAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setStatus('loading');
      setCheckedUserId(null);
      setAcknowledged(false);
      setPromotionAccepted(false);
      return;
    }
    let cancelled = false;
    setStatus('loading');
    void supabase.from('privacy_acknowledgements')
      .select('privacy_notice_version, profile_promotion_version')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error: lookupError }) => {
        if (cancelled) return;
        setCheckedUserId(userId);
        if (lookupError) {
          console.error('Verificarea informării privind datele a eșuat:', lookupError.message);
          setStatus('error');
        } else {
          setStatus(
            data?.privacy_notice_version === PRIVACY_POLICY_VERSION &&
            data?.profile_promotion_version === PRIVACY_POLICY_VERSION
              ? 'accepted'
              : 'required',
          );
        }
      });
    return () => { cancelled = true; };
  }, [userId]);

  const accept = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!acknowledged || !promotionAccepted) {
      setError('Confirmă ambele opțiuni pentru a continua.');
      return;
    }
    setSubmitting(true);
    setError('');
    const { error: saveError } = await supabase.rpc('accept_current_privacy_policy');
    setSubmitting(false);
    if (saveError) {
      console.error('Confirmarea informării privind datele a eșuat:', saveError.message);
      setError('Confirmarea nu a putut fi salvată. Încearcă din nou.');
      return;
    }
    setStatus('accepted');
  };

  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  if (
    !loading &&
    (!user || currentPath === '/confidentialitate' || (isPasswordRecovery && currentPath === '/cont'))
  ) return children;
  if (loading || status === 'loading' || checkedUserId !== user?.id) {
    return <p className="p-8 text-center text-sm text-slate-600">Se verifică informarea privind datele...</p>;
  }
  if (status === 'accepted') return children;

  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-2xl font-bold text-slate-900">Informarea privind datele și profilul public</h1>
      {status === 'error' ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          Nu am putut verifica informarea. Reîncarcă pagina sau contactează nordiskgrup@gmail.com.
        </p>
      ) : (
        <form onSubmit={accept} className="mt-5 space-y-4">
          <PrivacyAgreement acknowledged={acknowledged} promotionAccepted={promotionAccepted}
            onAcknowledgedChange={setAcknowledged} onPromotionChange={setPromotionAccepted} disabled={submitting} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={submitting} className="rounded-full bg-brand-700 px-5 py-3 font-semibold text-white disabled:opacity-60">
            {submitting ? 'Se salvează...' : 'Confirmă și continuă'}
          </button>
        </form>
      )}
      <button type="button" onClick={() => void signOut()} className="mt-5 block text-sm font-semibold text-brand-700 underline">
        Deconectează-te
      </button>
    </main>
  );
}
