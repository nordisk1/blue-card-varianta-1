import { useState, type FormEvent } from 'react';
import { KeyRound, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

type Mode = 'signin' | 'reset';
type Status = 'idle' | 'submitting' | 'error' | 'sent';

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function AdminLogin() {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  const switchMode = (next: Mode) => {
    setMode(next);
    setStatus('idle');
    setMessage('');
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setStatus('error');
        setMessage('Email sau parolă incorectă.');
        return;
      }
      setStatus('idle');
    } catch {
      setStatus('error');
      setMessage('Conectarea nu a reușit. Verifică internetul și încearcă din nou.');
    }
  };

  const handleReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin-secret-dashboard`,
      });
      if (error) {
        setStatus('error');
        setMessage('Linkul nu a putut fi trimis. Încearcă din nou în câteva momente.');
        return;
      }
      setStatus('sent');
    } catch {
      setStatus('error');
      setMessage('Linkul nu a putut fi trimis. Încearcă din nou în câteva momente.');
    }
  };

  const submitting = status === 'submitting';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
        <KeyRound className="h-6 w-6 text-brand-700" />
      </div>
      <h1 className="mt-4 text-2xl font-bold leading-[1.2] text-slate-900">Panou administrator</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Conectează-te cu emailul și parola contului tău de administrator Blue Card.
      </p>

      {mode === 'signin' ? (
        <form onSubmit={handleSignIn} noValidate className="mt-6 space-y-5">
          <label className="block text-sm font-semibold text-slate-800">
            Email administrator
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="nordiskgrup@gmail.com"
              required
            />
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Parolă
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              required
            />
          </label>

          {status === 'error' && <FormError message={message} />}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
            {submitting ? 'Se conectează...' : 'Conectează-te'}
          </button>

          <button
            type="button"
            onClick={() => switchMode('reset')}
            className="w-full text-center text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            Ai uitat parola?
          </button>
        </form>
      ) : status === 'sent' ? (
        <div className="mt-6 space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <span>Dacă adresa există, vei primi un email cu linkul pentru parola nouă.</span>
          </div>
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full text-center text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            Înapoi la conectare
          </button>
        </div>
      ) : (
        <form onSubmit={handleReset} noValidate className="mt-6 space-y-5">
          <p className="text-sm leading-relaxed text-slate-600">
            Introdu adresa de email a contului și îți trimitem un link pentru a seta o parolă nouă.
          </p>
          <label className="block text-sm font-semibold text-slate-800">
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="nordiskgrup@gmail.com"
              required
            />
          </label>

          {status === 'error' && <FormError message={message} />}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mail className="h-5 w-5" />}
            {submitting ? 'Se trimite...' : 'Trimite linkul'}
          </button>

          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full text-center text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            Înapoi la conectare
          </button>
        </form>
      )}
    </div>
  );
}
