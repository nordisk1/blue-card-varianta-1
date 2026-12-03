import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Flag, Loader2, X } from 'lucide-react';
import FormError from '@/components/admin/FormError';
import {
  REPORT_REASON_LABELS,
  createReport,
  type ReportReason,
  type ReportTarget,
} from '@/lib/reports';

interface ReportModalProps {
  target: ReportTarget;
  reporterId: string;
  onClose: () => void;
}

const REASONS = Object.keys(REPORT_REASON_LABELS) as ReportReason[];
const MAX_DETAILS_LENGTH = 500;

export default function ReportModal({ target, reporterId, onClose }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<'created' | 'duplicate' | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      setResult(await createReport(target, reporterId, reason, details));
    } catch {
      setError('Raportarea nu a putut fi trimisă. Încearcă din nou.');
    } finally {
      setSubmitting(false);
    }
  };

  const label = target.kind === 'post' ? 'postarea' : 'comentariul';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={(e) => {
        e.stopPropagation();
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Raportează ${label}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
            <Flag className="h-5 w-5 text-red-600" />
            Raportează {label}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Închide"
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {result ? (
          <div className="space-y-5 p-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <p className="text-base leading-relaxed text-slate-700">
              {result === 'duplicate'
                ? `Ai raportat deja ${label}. Echipa va verifica.`
                : 'Mulțumim. Echipa va analiza raportarea în cel mai scurt timp.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-800"
            >
              Închide
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold text-slate-800">Motivul raportării</legend>
              {REASONS.map((option) => (
                <label
                  key={option}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                    reason === option
                      ? 'border-brand-700 bg-brand-50 text-brand-800'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={option}
                    checked={reason === option}
                    onChange={() => setReason(option)}
                    disabled={submitting}
                    className="h-4 w-4 accent-brand-700"
                  />
                  {REPORT_REASON_LABELS[option]}
                </label>
              ))}
            </fieldset>

            <label className="block text-sm font-semibold text-slate-800">
              Detalii (opțional)
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                maxLength={MAX_DETAILS_LENGTH}
                disabled={submitting}
                placeholder="Explică pe scurt de ce consideri că este nepotrivit."
                className="mt-2 w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              />
            </label>

            {error && <FormError message={error} />}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 disabled:opacity-50"
              >
                Anulează
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Se trimite...' : 'Trimite raportarea'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
