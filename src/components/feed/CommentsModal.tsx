import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Flag, Loader2, Send, Trash2, X } from 'lucide-react';
import { addComment, deleteComment, fetchComments, type CommentTarget, type FeedComment } from '@/lib/comments';
import ReportModal from '@/components/feed/ReportModal';
import { requestAccount } from '@/lib/auth-required';

interface CommentsModalProps {
  target: CommentTarget;
  title: string;
  currentUserId: string | null;
  onClose: () => void;
}

const MAX_COMMENT_LENGTH = 1000;

const dateFormatter = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function CommentsModal({ target, title, currentUserId, onClose }: CommentsModalProps) {
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [reportingId, setReportingId] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setComments(await fetchComments(target));
    } catch {
      setLoadError('Comentariile nu au putut fi încărcate. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  }, [target]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, submitting]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentUserId || body.trim().length === 0) return;
    setSubmitting(true);
    setActionError('');
    try {
      await addComment(target, currentUserId, body.trim());
      setBody('');
      await loadComments();
    } catch {
      setActionError('Comentariul nu a putut fi publicat. Încearcă din nou.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (comment: FeedComment) => {
    if (!window.confirm('Sigur vrei să ștergi acest comentariu?')) return;
    setActionError('');
    try {
      await deleteComment(comment.id);
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
    } catch {
      setActionError('Comentariul nu a putut fi șters. Încearcă din nou.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Comentarii: ${title}`}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Discuție</p>
            <h2 className="mt-1 truncate text-lg font-bold leading-[1.2] text-slate-900">{title}</h2>
          </div>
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

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {loading && (
            <div className="flex items-center justify-center gap-3 py-8 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
              Se încarcă comentariile...
            </div>
          )}

          {!loading && loadError && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {!loading && !loadError && comments.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">Nu există încă niciun comentariu. Fii primul care scrie.</p>
          )}

          {!loading &&
            !loadError &&
            comments.map((comment) => (
              <div key={comment.id} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  {comment.author_slug ? (
                    <a href={`/profil/${comment.author_slug}`} className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                      {comment.author_name}
                    </a>
                  ) : (
                    <span className="text-sm font-semibold text-slate-700">{comment.author_name}</span>
                  )}
                  <time className="text-xs text-slate-400" dateTime={comment.created_at}>
                    {dateFormatter.format(new Date(comment.created_at))}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{comment.body}</p>
                {comment.author_id === currentUserId ? (
                  <button
                    type="button"
                    onClick={() => void handleDelete(comment)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Șterge
                  </button>
                ) : (
                  currentUserId && (
                    <button
                      type="button"
                      onClick={() => setReportingId(comment.id)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Raportează
                    </button>
                  )
                )}
              </div>
            ))}

          {actionError && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
              <span>{actionError}</span>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-6">
          {currentUserId ? (
            <form onSubmit={handleSubmit} className="flex items-end gap-3">
              <label className="block min-w-0 flex-1 text-sm font-semibold text-slate-800">
                <span className="sr-only">Scrie un comentariu</span>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={2}
                  maxLength={MAX_COMMENT_LENGTH}
                  disabled={submitting}
                  placeholder="Scrie un comentariu sau o întrebare..."
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
                />
              </label>
              <button
                type="submit"
                disabled={submitting || body.trim().length === 0}
                aria-label="Trimite comentariul"
                className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-brand-700 text-white transition-all hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => requestAccount('scrie un comentariu')}
              className="w-full rounded-xl bg-brand-700 px-5 py-3 text-sm font-bold text-white hover:bg-brand-800"
            >
              Creează cont pentru a comenta
            </button>
          )}
        </div>
      </div>
      {reportingId && currentUserId && (
        <ReportModal
          target={{ kind: 'comment', id: reportingId }}
          reporterId={currentUserId}
          onClose={() => setReportingId(null)}
        />
      )}
    </div>
  );
}
