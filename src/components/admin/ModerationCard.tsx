import { useCallback, useEffect, useState } from 'react';
import { Flag, Loader2, Trash2, CheckCircle2 } from 'lucide-react';
import FormError from '@/components/admin/FormError';
import { deleteComment } from '@/lib/comments';
import { deleteFeedPost } from '@/lib/feed';
import { REPORT_REASON_LABELS, dismissReport, fetchOpenReports, type ModerationReport } from '@/lib/reports';
import { FEED_CATEGORY_LABELS } from '@/types/feed';

const dateFormatter = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function ModerationCard() {
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setReports(await fetchOpenReports());
    } catch {
      setError('Raportările nu au putut fi încărcate.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const removeContent = async (report: ModerationReport) => {
    if (!window.confirm('Sigur vrei să ștergi conținutul raportat? Acțiunea nu poate fi anulată.')) return;
    setPendingId(report.id);
    setError('');
    try {
      if (report.target.kind === 'post') await deleteFeedPost(report.target.post);
      else await deleteComment(report.target.comment.id);
      await loadReports();
    } catch {
      setError('Conținutul nu a putut fi șters. Încearcă din nou.');
    } finally {
      setPendingId(null);
    }
  };

  const dismiss = async (report: ModerationReport) => {
    setPendingId(report.id);
    setError('');
    try {
      await dismissReport(report.id);
      setReports((prev) => prev.filter((r) => r.id !== report.id));
    } catch {
      setError('Raportarea nu a putut fi închisă. Încearcă din nou.');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Flag className="h-5 w-5 text-red-600" />
          Moderare conținut
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Postări și comentarii raportate de membri. Verifică fiecare caz înainte de a șterge.
        </p>
      </div>

      {error && (
        <div className="mt-4">
          <FormError message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-3 py-10 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
          Se încarcă raportările...
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-2 py-10 text-sm text-slate-500">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          Nu există raportări deschise.
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {reports.map((report) => {
            const busy = pendingId === report.id;
            const preview = report.target.kind === 'post' ? report.target.post.body : report.target.comment.body;
            const author = report.target.kind === 'post'
              ? report.target.post.author_name
              : report.target.comment.author_name;
            return (
              <li key={report.id} className="space-y-3 px-4 py-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-700">
                    {REPORT_REASON_LABELS[report.reason]}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                    {report.target.kind === 'post'
                      ? `Postare · ${FEED_CATEGORY_LABELS[report.target.post.category]}`
                      : 'Comentariu'}
                  </span>
                  <span className="text-slate-400">{dateFormatter.format(new Date(report.created_at))}</span>
                </div>

                {report.target.kind === 'post' && (
                  <p className="font-semibold text-slate-900">{report.target.post.title}</p>
                )}
                <p className="line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{preview}</p>
                <p className="text-xs text-slate-500">
                  Autor: <span className="font-semibold text-slate-700">{author}</span> · Raportat de{' '}
                  <span className="font-semibold text-slate-700">{report.reporter_name}</span>
                </p>
                {report.details && (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm italic text-slate-600">“{report.details}”</p>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void dismiss(report)}
                    disabled={busy}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 hover:text-brand-700 disabled:opacity-60"
                  >
                    Respinge raportarea
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeContent(report)}
                    disabled={busy}
                    className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    Șterge conținutul
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
