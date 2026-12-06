import { useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, FileWarning, Loader2, Newspaper, Trash2, XCircle } from 'lucide-react';
import FormError from '@/components/admin/FormError';
import { supabase } from '@/lib/supabase';
import type { MagazineArticle } from '@/types/magazine';
import { categoryLabels, statusLabels } from '@/types/magazine';

export default function MagazineReviewCard({ onChange }: { onChange?: () => void }) {
  const [articles, setArticles] = useState<MagazineArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [actingId, setActingId] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: loadError } = await supabase
        .from('magazine_articles')
        .select('*')
        .in('status', ['pending_review', 'rejected'])
        .order('created_at', { ascending: false });
      if (loadError) throw loadError;
      setArticles(data as MagazineArticle[]);
    } catch (err) {
      console.error('Could not load magazine submissions', err);
      setError('Materialele revistei nu au putut fi încărcate. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const review = async (article: MagazineArticle, action: 'approve' | 'reject') => {
    const message = notes[article.id]?.trim() ?? '';
    if (action === 'reject' && !message) {
      setError('Adaugă un mesaj cu sugestii înainte de a returna articolul.');
      return;
    }
    setActingId(article.id);
    setError('');
    try {
      const { error: reviewError } = await supabase.rpc('review_magazine_article', {
        p_article_id: article.id,
        p_action: action,
        p_notes: message || null,
      });
      if (reviewError) throw reviewError;
      setNotes((previous) => {
        const next = { ...previous };
        delete next[article.id];
        return next;
      });
      await loadArticles();
      onChange?.();
    } catch (err) {
      console.error('Magazine review failed', err);
      setError('Moderarea a eșuat. Reîncarcă lista și încearcă din nou.');
    } finally {
      setActingId(null);
    }
  };

  const remove = async (article: MagazineArticle) => {
    if (!window.confirm('Sigur ștergi acest articol? Acțiunea nu poate fi anulată.')) return;
    setActingId(article.id);
    setError('');
    try {
      const { data, error: deleteError } = await supabase
        .from('magazine_articles')
        .delete()
        .eq('id', article.id)
        .in('status', ['pending_review', 'rejected'])
        .select('id')
        .maybeSingle();
      if (deleteError) throw deleteError;
      if (!data) throw new Error('Article no longer available for review');
      setArticles((previous) => previous.filter((item) => item.id !== article.id));
      onChange?.();
    } catch (err) {
      console.error('Magazine article deletion failed', err);
      setError('Ștergerea a eșuat. Reîncarcă lista și încearcă din nou.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
        <Newspaper className="h-5 w-5 text-brand-700" />
        Moderare Revistă & Advertoriale
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Verifică materialele trimise de utilizatori, apoi aprobă-le sau returnează-le cu sugestii.
      </p>
      {error && <div className="mt-4"><FormError message={error} /></div>}
      <button type="button" onClick={() => void loadArticles()} disabled={loading || actingId !== null}
        className="mt-4 rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-brand-700 disabled:opacity-60">
        Reîncarcă lista
      </button>
      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Se încarcă materialele...
        </div>
      ) : !error && articles.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" /> Nu sunt materiale de moderat.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {articles.map((article) => {
            const status = statusLabels[article.status ?? 'pending_review'];
            return (
              <article key={article.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${status.badgeColor}`}>{status.label}</span>
                  <span className="text-xs font-semibold text-slate-500">{categoryLabels[article.category].label}</span>
                </div>
                <h3 className="mt-2 font-bold text-slate-900">{article.title}</h3>
                <p className="text-xs text-slate-500">
                  de {article.author_name}{article.author_role ? ` · ${article.author_role}` : ''}
                  {article.county ? ` · ${article.county}` : ''}
                </p>
                <p className="mt-2 text-sm text-slate-600">{article.lead}</p>
                {article.external_link && (
                  <p className="mt-2 break-all text-xs text-slate-600">Link extern: {article.external_link}</p>
                )}
                {article.slug && (
                  <a href={`/revista/${encodeURIComponent(article.slug)}`} target="_blank" rel="noreferrer"
                    className="mt-2 inline-block text-sm font-semibold text-brand-700 underline">
                    Citește materialul complet și vezi galeria
                  </a>
                )}
                {!article.slug && (
                  <div className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{article.content}</div>
                )}
                {article.status === 'rejected' && article.review_notes && (
                  <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                    <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>Returnat anterior: {article.review_notes}</span>
                  </div>
                )}
                <label htmlFor={`review-notes-${article.id}`} className="mt-3 block text-xs font-bold text-slate-600">
                  Mesaj / sugestii de modificare (obligatoriu la returnare)
                </label>
                <textarea id={`review-notes-${article.id}`} rows={2} value={notes[article.id] ?? ''}
                  onChange={(event) => setNotes((previous) => ({ ...previous, [article.id]: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void review(article, 'approve')} disabled={actingId !== null}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                    {actingId === article.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Aprobă & publică
                  </button>
                  <button type="button" onClick={() => void review(article, 'reject')} disabled={actingId !== null}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60">
                    <XCircle className="h-3.5 w-3.5" /> Returnează cu sugestii
                  </button>
                  <button type="button" onClick={() => void remove(article)} disabled={actingId !== null}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60">
                    <Trash2 className="h-3.5 w-3.5" /> Șterge
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
