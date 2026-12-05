import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  Send,
} from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';
import {
  acceptAnswer,
  createAnswer,
  fetchAnswers,
  fetchQuestionDetails,
  type AnswerWithProfile,
  type QuestionWithProfile,
} from '@/lib/community-qa';
import { useAuth } from '@/lib/use-auth';
import { requestAccount } from '@/lib/auth-required';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function ComunitateDetaliiIntrebare() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [question, setQuestion] = useState<QuestionWithProfile | null>(null);
  const [answers, setAnswers] = useState<AnswerWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [answerContent, setAnswerContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadPageData = useCallback(async () => {
    if (!id) {
      setQuestion(null);
      setAnswers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [questionData, answerData] = await Promise.all([
        fetchQuestionDetails(id),
        fetchAnswers(id),
      ]);
      setQuestion(questionData);
      setAnswers(answerData);
    } catch (loadError) {
      setError(
        errorMessage(loadError, 'Nu am putut încărca întrebarea. Încearcă din nou.'),
      );
      setQuestion(null);
      setAnswers([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadPageData();
  }, [loadPageData]);

  const handlePostAnswer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || !answerContent.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      await createAnswer(id, answerContent.trim());
      setAnswerContent('');
      await loadPageData();
    } catch (submitError) {
      setError(errorMessage(submitError, 'Eroare la publicarea răspunsului.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptAnswer = async (answerId: string) => {
    setActionLoading(answerId);
    setError('');
    try {
      await acceptAnswer(answerId);
      await loadPageData();
    } catch (acceptError) {
      setError(errorMessage(acceptError, 'Nu s-a putut accepta răspunsul.'));
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-10 w-10 animate-spin text-brand-700" aria-label="Se încarcă" />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <AlertCircle className="h-12 w-12 text-red-500" />
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          {error || 'Întrebarea nu a fost găsită'}
        </h2>
        <Link to="/" className="mt-4 text-sm font-bold text-brand-700 hover:underline">
          Înapoi la pagina principală
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <Helmet>
        <title>{question.title} | Blue Card Q&amp;A</title>
        <meta
          name="description"
          content={`${question.title}. Întrebare din categoria ${question.category}, cu răspunsuri tehnice și soluții de la profesioniștii comunității Blue Card. ${question.content.slice(0, 120)}`}
        />
        <link
          rel="canonical"
          href={`https://www.bluecard.ro/comunitate/intrebari/${question.id}`}
        />
        <meta property="og:title" content={`${question.title} | Blue Card Q&A`} />
        <meta
          property="og:description"
          content={question.content.slice(0, 220)}
        />
      </Helmet>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
          <BrandLogo />
          <Link to="/" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
            Înapoi
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-8">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" /> Înapoi
        </Link>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">
              {question.category}
            </span>
            {question.is_closed && (
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> Rezolvată
              </span>
            )}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{question.title}</h1>
          <p className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-700">
            {question.content}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            {new Date(question.created_at).toLocaleDateString('ro-RO')} · publicată de{' '}
            <strong>{question.author_profile?.full_name || 'Membru Blue Card'}</strong>
          </div>
        </section>

        <h2 className="mb-4 mt-8 flex items-center gap-2 text-lg font-bold text-slate-900">
          <MessageSquare className="h-5 w-5 text-slate-400" />
          Răspunsuri ({answers.length})
        </h2>
        <div className="space-y-4">
          {answers.map((answer) => (
            <article
              key={answer.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm ${
                answer.is_accepted
                  ? 'border-emerald-500 bg-emerald-50/10'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
                <div className="min-w-0 flex-grow">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                    <span className="h-5 w-5 rounded-full bg-slate-200" />
                    {answer.author_profile?.full_name || 'Membru Blue Card'}
                    <span className="text-slate-300">•</span>
                    {new Date(answer.created_at).toLocaleDateString('ro-RO')}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {answer.content}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  {user?.id === question.author_id && !question.is_closed && (
                    <button
                      type="button"
                      onClick={() => void handleAcceptAnswer(answer.id)}
                      disabled={actionLoading !== null}
                      className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionLoading === answer.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Award className="h-3.5 w-3.5" />
                      )}
                      Acceptă răspunsul (+50 pct)
                    </button>
                  )}
                  {answer.is_accepted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                      <Award className="h-3.5 w-3.5" /> Soluție acceptată
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {user && user.id !== question.author_id && !question.is_closed ? (
          <form
            onSubmit={handlePostAnswer}
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Oferă o soluție profesională
            </h3>
            <textarea
              required
              minLength={10}
              maxLength={5000}
              value={answerContent}
              onChange={(event) => setAnswerContent(event.target.value)}
              rows={4}
              placeholder="Scrie aici răspunsul tău tehnic argumentat..."
              className="mt-3 w-full rounded-xl border border-slate-200 p-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={submitting || !answerContent.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Trimite răspunsul
                  </>
                )}
              </button>
            </div>
          </form>
        ) : !user && !question.is_closed ? (
          <button
            type="button"
            onClick={() => requestAccount('răspunde la această întrebare')}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-700 px-6 py-4 text-sm font-bold text-white hover:bg-brand-800"
          >
            <Send className="h-4 w-4" />
            Creează cont pentru a răspunde
          </button>
        ) : null}
      </main>
    </div>
  );
}
