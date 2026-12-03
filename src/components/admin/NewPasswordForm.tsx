import { useState, type FormEvent } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

interface NewPasswordFormProps {
  onDone: () => void;
  onCancel?: () => void;
  title?: string;
  subtitle?: string;
}

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function NewPasswordForm({
  onDone,
  onCancel,
  title = 'Setează o parolă nouă',
  subtitle = 'Alege o parolă nouă de cel puțin 8 caractere pe care o vei folosi pentru contul tău.',
}: NewPasswordFormProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      setError('Parola trebuie să aibă cel puțin 8 caractere.');
      return;
    }
    if (password !== confirm) {
      setError('Parolele nu coincid.');
      return;
    }

    setSubmitting(true);
    setError('');
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (updateError) {
      setError('Parola nu a putut fi salvată. Încearcă din nou sau cere un link nou.');
      return;
    }
    onDone();
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
        <KeyRound className="h-6 w-6 text-brand-700" />
      </div>
      <h1 className="mt-4 text-2xl font-bold leading-[1.2] text-slate-900">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <label className="block text-sm font-semibold text-slate-800">
          Parolă nouă
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            required
          />
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Confirmă parola
          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
            required
          />
        </label>

        {error && <FormError message={error} />}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
          {submitting ? 'Se salvează...' : 'Salvează noua parolă'}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full text-center text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900"
          >
            Anulează
          </button>
        )}
      </form>
    </div>
  );
}
