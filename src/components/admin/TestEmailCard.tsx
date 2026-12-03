import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type SendStatus = 'idle' | 'sending' | 'success' | 'error';

interface SendResult {
  ok?: boolean;
  to?: string;
  error?: string;
}

export default function TestEmailCard() {
  const [status, setStatus] = useState<SendStatus>('idle');
  const [message, setMessage] = useState('');

  const sendTest = async () => {
    setStatus('sending');
    setMessage('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('no_session');

      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      headers.set('Authorization', 'Bearer ' + token);
      headers.set(
        'apikey',
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '',
      );

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-test-email`, {
        method: 'POST',
        headers,
      });
      const result: SendResult | null = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) {
        setStatus('error');
        setMessage(result?.error ?? 'Emailul de test nu a putut fi trimis.');
        return;
      }
      setStatus('success');
      setMessage(`Emailul de test a fost trimis la ${result.to}. Verifică și folderul de spam.`);
    } catch {
      setStatus('error');
      setMessage('Emailul de test nu a putut fi trimis. Verifică conexiunea și încearcă din nou.');
    }
  };

  const sending = status === 'sending';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-xl">
          <h2 className="text-lg font-bold text-slate-900">Test notificări email</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Trimite un email de test la adresa ta pentru a verifica dacă notificările pentru cererile noi ajung corect.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void sendTest()}
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          {sending ? 'Se trimite...' : 'Trimite email de test'}
        </button>
      </div>

      {status === 'success' && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {status === 'error' && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}
    </section>
  );
}
