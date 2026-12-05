import { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Hammer,
  HelpCircle,
  Layout,
  Loader2,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';
import {
  createQuestion,
  fetchQuestions,
  type CommunityQuestion,
} from '@/lib/community-qa';
import { useAuth } from '@/lib/use-auth';
import { requestAccount } from '@/lib/auth-required';
import { useTranslation } from 'react-i18next';

const CATEGORIES = [
  { id: 'all', label: 'Toate', icon: Layout },
  { id: 'inginerie', label: 'Inginerie', icon: ShieldCheck },
  { id: 'legal', label: 'Legal / Contracte', icon: Hammer },
  { id: 'tehnic', label: 'Detalii Tehnice', icon: MessageSquare },
  { id: 'general', label: 'General', icon: HelpCircle },
];

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function ComunitateIntrebari() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [questions, setQuestions] = useState<CommunityQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setQuestions(await fetchQuestions(filter));
    } catch (loadError) {
      setQuestions([]);
      setError(
        errorMessage(loadError, 'Nu am putut încărca întrebările comunității.'),
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

    setSubmitting(true);
    setError('');
    try {
      await createQuestion(title.trim(), content.trim(), category);
      setTitle('');
      setContent('');
      setIsCreating(false);
      await loadData();
    } catch (submitError) {
      setError(
        errorMessage(
          submitError,
          'A apărut o eroare la salvarea întrebării.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <Helmet>
        <title>Întreabă un Inginer | Comunitatea Blue Card</title>
      </Helmet>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <div className="flex items-center gap-4">
            <Link
              to="/feed"
              className="text-sm font-semibold text-slate-600 transition-colors hover:text-brand-700"
            >
              Fluxul comunității
            </Link>
            <Link
              to="/"
              className="text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
            >
              {t('nav.home')}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <div className="sticky top-8 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-4 px-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                  Categorii
                </h2>
                <nav className="space-y-1" aria-label="Categorii întrebări">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                        filter === item.id
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-brand-700'
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="rounded-2xl border border-brand-100 bg-brand-900 p-6 text-white shadow-lg">
                <Trophy className="h-8 w-8 text-gold-400" />
                <h3 className="mt-4 text-lg font-bold text-white">Câștigă puncte</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-100/90">
                  Ajută comunitatea cu răspunsuri tehnice de calitate. Dacă
                  răspunsul tău este acceptat, primești{' '}
                  <strong>50 de puncte</strong> de afiliere.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-brand-100/80">
                  Publicarea unei întrebări de către un utilizator conectat
                  acordă automat <strong>10 puncte</strong>.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-9">
            <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                  {t('nav.answers')}
                </h1>
                <p className="mt-1 text-sm text-fb-text-sec">
                  {t('qa.answersWithCount', { count: questions.length })}
                </p>
                <p className="mt-2 text-slate-600">
                  Întreabă un inginer sau un membru certificat Blue Card.
                </p>
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={() => setIsCreating((current) => !current)}
                  className="flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-brand-700/20 transition-all hover:-translate-y-0.5 hover:bg-brand-800"
                >
                  <Plus className="h-4 w-4" />
                  Pune o întrebare
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => requestAccount('pune o întrebare comunității')}
                  className="flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-brand-700/20 transition-all hover:-translate-y-0.5 hover:bg-brand-800"
                >
                  <Plus className="h-4 w-4" />
                  Pune o întrebare
                </button>
              )}
            </div>

            {isCreating && (
              <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
                <div className="border-b border-slate-100 bg-slate-50 px-6 py-4">
                  <h2 className="font-bold text-slate-900">Adaugă o întrebare nouă</h2>
                </div>
                <form onSubmit={handleSubmit} className="p-6">
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="question-title" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Titlu
                      </label>
                      <input
                        id="question-title"
                        type="text"
                        required
                        minLength={5}
                        maxLength={180}
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Ex: Cum se calculează rezistența unei grinzi de lemn?"
                        className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                      />
                    </div>
                    <div>
                      <label htmlFor="question-category" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Categorie
                      </label>
                      <select
                        id="question-category"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                      >
                        <option value="inginerie">Inginerie</option>
                        <option value="legal">Legal / Contracte</option>
                        <option value="tehnic">Detalii Tehnice</option>
                        <option value="general">General</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="question-content" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Descriere detaliată
                      </label>
                      <textarea
                        id="question-content"
                        required
                        minLength={10}
                        maxLength={10000}
                        value={content}
                        onChange={(event) => setContent(event.target.value)}
                        rows={5}
                        placeholder="Oferă cât mai multe detalii pentru a primi un răspuns cât mai precis..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="mt-4 flex items-center gap-2 text-sm font-medium text-red-600">
                      <AlertCircle className="h-4 w-4" />
                      {error}
                    </div>
                  )}

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                    >
                      Anulează
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-brand-800 disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Publică întrebarea'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {error && !isCreating && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            <div className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-10 w-10 animate-spin text-brand-700/30" aria-label="Se încarcă întrebările" />
                </div>
              ) : questions.length === 0 ? (
                <div className="rounded-3xl border-2 border-dashed border-slate-200 py-16 text-center">
                  <MessageSquare className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    Nicio întrebare găsită
                  </h3>
                  <p className="mt-2 text-slate-500">
                    Fii primul care întreabă comunitatea!
                  </p>
                </div>
              ) : (
                questions.map((question) => (
                  <Link
                    key={question.id}
                    to={`/comunitate/intrebari/${question.id}`}
                    className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-brand-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-grow">
                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                              question.is_closed
                                ? 'bg-slate-100 text-slate-500'
                                : 'bg-brand-50 text-brand-700'
                            }`}
                          >
                            {question.category}
                          </span>
                          {question.is_closed && (
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Rezolvată
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-xl font-bold text-slate-900 group-hover:text-brand-700">
                          {question.title}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {question.content}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(question.created_at).toLocaleDateString('ro-RO')}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="h-5 w-5 rounded-full bg-slate-200" />
                            {question.author_profile?.full_name || 'Membru'}
                          </span>
                        </div>
                      </div>
                      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-slate-50 transition-colors group-hover:bg-brand-50">
                        <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-brand-700" />
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
