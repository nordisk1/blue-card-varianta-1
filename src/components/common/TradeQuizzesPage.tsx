import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpenCheck,
  CheckCircle2,
  CircleHelp,
  HardHat,
  RotateCcw,
  ShieldCheck,
  Star,
  Store,
  Users,
  X,
} from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';
import { tradeQuizzes, type TradeQuiz } from '@/data/tradeQuizzes';
import './TradeQuizzesPage.css';

const PROGRESS_KEY = 'blue_card_trade_quiz_progress_v1';
const PASSING_SCORE = 7;

interface QuizProgress {
  passedQuizIds: string[];
  scores: Record<string, number>;
}

interface Result {
  score: number;
  passed: boolean;
  allPassed: boolean;
}

function loadProgress(): { progress: QuizProgress; error: boolean } {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { progress: { passedQuizIds: [], scores: {} }, error: false };

    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('passedQuizIds' in parsed) ||
      !Array.isArray(parsed.passedQuizIds) ||
      !('scores' in parsed) ||
      typeof parsed.scores !== 'object' ||
      parsed.scores === null
    ) {
      return { progress: { passedQuizIds: [], scores: {} }, error: true };
    }

    const validIds = new Set(tradeQuizzes.map((quiz) => quiz.id));
    const passedQuizIds = parsed.passedQuizIds.filter(
      (id): id is string => typeof id === 'string' && validIds.has(id),
    );
    const scores = Object.fromEntries(
      Object.entries(parsed.scores).filter(([id, score]) =>
        validIds.has(id) && typeof score === 'number' && Number.isFinite(score),
      ),
    );

    return { progress: { passedQuizIds: [...new Set(passedQuizIds)], scores }, error: false };
  } catch {
    return { progress: { passedQuizIds: [], scores: {} }, error: true };
  }
}

export default function TradeQuizzesPage() {
  const [initialState] = useState(loadProgress);
  const [progress, setProgress] = useState(initialState.progress);
  const [storageWarning, setStorageWarning] = useState(
    initialState.error ? 'Progresul salvat în browser nu a putut fi citit.' : '',
  );
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [formError, setFormError] = useState('');
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const centerColumnRef = useRef<HTMLElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const activeQuiz = tradeQuizzes.find((quiz) => quiz.id === activeQuizId) ?? null;
  const passedCount = progress.passedQuizIds.length;
  const allPassed = passedCount === tradeQuizzes.length;

  const groupedQuizzes = useMemo(
    () => [
      { id: 'quiz-general', title: 'Teste generale', quizzes: tradeQuizzes.filter((quiz) => quiz.category === 'General') },
      { id: 'quiz-trades', title: 'Teste pe meserii', quizzes: tradeQuizzes.filter((quiz) => quiz.category === 'Meserii') },
    ],
    [],
  );

  useEffect(() => {
    if (!activeQuizId) return;
    const frame = window.requestAnimationFrame(() => {
      const player = document.getElementById('quiz-player');
      if (!player) return;
      if (window.matchMedia('(min-width: 1024px)').matches && centerColumnRef.current) {
        const center = centerColumnRef.current;
        const top = player.getBoundingClientRect().top - center.getBoundingClientRect().top + center.scrollTop;
        center.scrollTo({ top, behavior: 'smooth' });
      } else {
        player.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeQuizId]);

  useEffect(() => {
    if (!result) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setResult(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [result]);

  const openQuiz = (quiz: TradeQuiz) => {
    setActiveQuizId(quiz.id);
    setAnswers({});
    setFormError('');
  };

  const scrollToTop = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      leftColumnRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      centerColumnRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      rightColumnRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToQuiz = () => {
    const player = document.getElementById('quiz-player');
    if (!player) return;
    if (window.matchMedia('(min-width: 1024px)').matches && centerColumnRef.current) {
      const center = centerColumnRef.current;
      const top = player.getBoundingClientRect().top - center.getBoundingClientRect().top + center.scrollTop;
      center.scrollTo({ top, behavior: 'smooth' });
    } else {
      player.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const submitQuiz = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeQuiz) return;

    if (Object.keys(answers).length !== activeQuiz.questions.length) {
      setFormError('Răspunde la toate cele 10 întrebări înainte de a trimite chestionarul.');
      return;
    }

    const score = activeQuiz.questions.reduce(
      (total, question, index) => total + (answers[index] === question.answer ? 1 : 0),
      0,
    );
    const passed = score >= PASSING_SCORE;
    const nextProgress: QuizProgress = {
      passedQuizIds: passed
        ? [...new Set([...progress.passedQuizIds, activeQuiz.id])]
        : progress.passedQuizIds,
      scores: passed
        ? { ...progress.scores, [activeQuiz.id]: Math.max(score, progress.scores[activeQuiz.id] ?? 0) }
        : progress.scores,
    };

    setFormError('');
    if (passed) {
      setProgress(nextProgress);
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(nextProgress));
        setStorageWarning('');
      } catch {
        setStorageWarning('Nu am putut salva progresul în browser. Îl poți folosi acum, dar s-ar putea să nu fie păstrat.');
      }
    }

    setResult({
      score,
      passed,
      allPassed: passed && nextProgress.passedQuizIds.length === tradeQuizzes.length,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased lg:h-dvh lg:min-h-0 lg:overflow-hidden">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a href="/" className="text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800">
            Înapoi la site
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden lg:px-8 lg:py-4">
        <div className="grid items-start gap-5 lg:h-full lg:min-h-0 lg:grid-cols-12 lg:grid-rows-1 lg:gap-6">
          <div ref={leftColumnRef} className="lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:pr-1">
            <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="px-2 py-2 text-xs font-bold uppercase tracking-widest text-slate-500">Navigare</h2>
              <nav aria-label="Navigare site" className="mt-1 grid grid-cols-2 gap-1 lg:grid-cols-1">
                {[
                  { href: '/', label: 'Acasă', icon: ArrowLeft },
                  { href: '/blue-card', label: 'Blue Card', icon: ShieldCheck },
                  { href: '/feed', label: 'Feed comunitate', icon: BookOpenCheck },
                  { href: '/marketplace', label: 'Marketplace', icon: Store },
                  { href: '/cont?mode=signup&type=individual', label: 'Creează cont', icon: Users },
                ].map(({ href, label, icon: Icon }) => (
                  <a
                    key={href}
                    href={href}
                    className="flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-brand-800"
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </a>
                ))}
              </nav>
              <a href="#quiz-catalog" className="mt-4 hidden rounded-xl bg-brand-900 p-4 text-white transition hover:bg-brand-800 lg:block">
                <p className="text-xs font-bold uppercase tracking-widest text-blue-200">Învață și exersează</p>
                <p className="mt-2 text-sm leading-relaxed">Alege un test general sau unul pentru meseria ta.</p>
              </a>
            </aside>
          </div>

          <section
            ref={centerColumnRef}
            aria-label="Chestionare pentru meseriași"
            className="min-w-0 lg:col-span-6 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:pr-1"
          >
        <section className="rounded-2xl bg-gradient-to-br from-slate-950 via-brand-950 to-brand-900 px-5 py-7 text-white sm:p-8">
          <div>
            <div className="mt-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-300/10 px-4 py-1.5 text-sm font-semibold text-blue-200">
                <HardHat className="h-4 w-4" />
                Învață, verifică, progresează
              </p>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                Chestionare pentru meseriași
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-blue-100 sm:text-base">
                Testează-ți cunoștințele despre siguranță, conduita pe șantier și meseria ta. Sunt gratuite și nu ai nevoie de cont.
              </p>
            </div>
            <p className="mt-3 text-sm text-blue-100">
              Ai nevoie de cel puțin {PASSING_SCORE} răspunsuri corecte din 10 ca să promovezi fiecare chestionar.
            </p>
          </div>
        </section>

        <section id="quiz-catalog" className="scroll-mt-4 py-6 sm:py-8">
          <div>
            <div className="mb-8 flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-relaxed text-blue-950">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
              <p>
                Chestionarele sunt materiale educative generale, nu înlocuiesc instructajul, calificările, autorizațiile,
                evaluarea riscurilor sau procedurile specifice șantierului. Progresul se păstrează în stocarea locală a
                acestui browser și dispozitiv, ca să poți reveni și în altă zi; nu folosim IP-ul pentru identificare.
                Dacă ștergi datele browserului sau schimbi dispozitivul, progresul nu se transferă. Testele și stelele
                sunt educative și nu reprezintă calificare, autorizare sau acordare a unui Blue Card.
              </p>
            </div>

            {storageWarning && (
              <p role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                {storageWarning}
              </p>
            )}

            {groupedQuizzes.map((group) => (
              <section id={group.id} key={group.id} className="mt-10 first:mt-0">
                <div className="flex items-center gap-3">
                  <BookOpenCheck className="h-6 w-6 text-brand-700" />
                  <h2 className="text-2xl font-bold text-slate-900">{group.title}</h2>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.quizzes.map((quiz) => {
                    const passed = progress.passedQuizIds.includes(quiz.id);
                    return (
                      <article key={quiz.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-brand-700">{quiz.category}</p>
                            <h3 className="mt-2 text-lg font-bold text-slate-900">{quiz.title}</h3>
                          </div>
                          {passed ? (
                            <Star className="h-6 w-6 shrink-0 fill-blue-500 text-blue-500" aria-label="Promovat" />
                          ) : (
                            <CircleHelp className="h-6 w-6 shrink-0 text-slate-300" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{quiz.description}</p>
                        <div className="mt-5 flex items-center justify-between gap-3">
                          <span className="text-xs font-medium text-slate-500">
                            {passed ? `Promovat · ${progress.scores[quiz.id] ?? PASSING_SCORE}/10` : '10 întrebări'}
                          </span>
                          <button
                            type="button"
                            onClick={() => openQuiz(quiz)}
                            className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-700/20"
                          >
                            {passed ? 'Reia testul' : 'Începe testul'}
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}

            {activeQuiz && (
              <section
                id="quiz-player"
                className="mt-12 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-lg sm:p-8"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold uppercase tracking-widest text-brand-700">{activeQuiz.category} · 10 întrebări</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{activeQuiz.title}</h2>
                    <p className="mt-2 text-sm text-slate-600">Alege un singur răspuns pentru fiecare întrebare.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuizId(null);
                      setAnswers({});
                      setFormError('');
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <X className="h-4 w-4" />
                    Închide
                  </button>
                </div>

                <form onSubmit={submitQuiz} className="mt-8 space-y-7">
                  {activeQuiz.questions.map((question, questionIndex) => (
                    <fieldset key={`${activeQuiz.id}-${questionIndex}`} className="border-b border-slate-100 pb-6 last:border-b-0">
                      <legend className="font-semibold leading-relaxed text-slate-900">
                        <span className="mr-2 text-brand-700">{questionIndex + 1}.</span>
                        {question.prompt}
                      </legend>
                      <div className="mt-3 grid gap-2">
                        {question.options.map((option, optionIndex) => (
                          <label
                            key={option}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-relaxed transition ${
                              answers[questionIndex] === optionIndex
                                ? 'border-brand-500 bg-brand-50 text-brand-950'
                                : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`${activeQuiz.id}-${questionIndex}`}
                              value={optionIndex}
                              checked={answers[questionIndex] === optionIndex}
                              onChange={() => setAnswers((current) => ({ ...current, [questionIndex]: optionIndex }))}
                              className="mt-1 h-4 w-4 accent-blue-700"
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}

                  {formError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{formError}</p>}
                  <button
                    type="submit"
                    disabled={Object.keys(answers).length !== activeQuiz.questions.length}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
                  >
                    Verifică răspunsurile
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                </form>
              </section>
            )}
          </div>
        </section>
          </section>

          <div ref={rightColumnRef} className="lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:pr-1">
            <aside className="space-y-4">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <Star className="h-7 w-7 fill-blue-500 text-blue-500" aria-hidden="true" />
                  <div>
                    <h2 className="font-bold text-slate-900">Progresul tău</h2>
                    <p className="text-sm text-slate-600">{passedCount} din {tradeQuizzes.length} teste promovate</p>
                  </div>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={tradeQuizzes.length} aria-valuenow={passedCount} aria-label="Progresul chestionarelor promovate">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-500"
                    style={{ width: `${(passedCount / tradeQuizzes.length) * 100}%` }}
                  />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {allPassed
                    ? 'Ai promovat toate chestionarele. Steaua mare te așteaptă la următoarea promovare.'
                    : `Mai ai ${tradeQuizzes.length - passedCount} ${tradeQuizzes.length - passedCount === 1 ? 'test' : 'teste'} până la steaua mare.`}
                </p>
              </section>

              <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
                <h2 className="font-bold text-slate-900">Cum funcționează</h2>
                <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
                  <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />10 întrebări la fiecare test</li>
                  <li className="flex gap-2"><Star className="mt-0.5 h-4 w-4 shrink-0 fill-blue-500 text-blue-500" />7 răspunsuri corecte pentru promovare</li>
                  <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />Progres salvat în browserul tău</li>
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-slate-900">Alege un subiect</h2>
                <div className="mt-3 space-y-2">
                  {groupedQuizzes.map((group) => (
                    <a
                      key={group.title}
                      href={`#${group.id}`}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {group.title}
                      <span className="text-xs text-slate-500">{group.quizzes.length}</span>
                    </a>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Înapoi sus"
        title="Înapoi sus"
        className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition hover:bg-red-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300 sm:bottom-6 sm:right-6"
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>

      {result && activeQuiz && (
        <div className="quiz-celebration fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/85 p-4 backdrop-blur-sm">
          {result.allPassed && (
            <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center" aria-hidden="true">
              <Star className="quiz-reward-star h-[85vmin] w-[85vmin] fill-blue-500/30 text-blue-300/80 drop-shadow-[0_0_60px_rgba(59,130,246,0.8)]" />
            </div>
          )}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quiz-result-title"
            aria-describedby="quiz-result-description"
            className="relative z-10 my-auto w-full max-w-lg rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-9"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setResult(null)}
              aria-label="Închide rezultatul"
              className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
            <div className={`mx-auto flex items-center justify-center ${result.allPassed ? 'h-48 w-48' : 'h-24 w-24'}`}>
              <Star
                aria-hidden="true"
                className={`quiz-reward-star fill-blue-500 text-blue-600 drop-shadow-lg ${
                  result.allPassed ? 'h-40 w-40' : 'h-16 w-16'
                }`}
              />
            </div>
            <p className="mt-2 text-sm font-bold uppercase tracking-[0.18em] text-brand-700">
              {result.allPassed ? 'Ai reușit!' : result.passed ? 'Chestionar promovat' : 'Rezultatul tău'}
            </p>
            <h2 id="quiz-result-title" className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              {result.allPassed
                ? 'Ai câștigat steaua Blue Card!'
                : result.passed
                  ? 'Felicitări, ai câștigat o stea!'
                  : 'Mai încearcă o dată'}
            </h2>
            <p id="quiz-result-description" className="mt-3 text-slate-600">
              {result.allPassed
                ? `Ai promovat toate cele ${tradeQuizzes.length} chestionare. Ai răspuns corect la ${result.score} din 10 întrebări la ultimul test.`
                : result.passed
                  ? `Ai răspuns corect la ${result.score} din 10 întrebări la „${activeQuiz.title}”.`
                  : `Ai răspuns corect la ${result.score} din 10. Ai nevoie de cel puțin ${PASSING_SCORE} pentru a promova „${activeQuiz.title}”.`}
            </p>
            {result.passed && (
              <p className="mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-brand-800">
                <Star className="h-4 w-4 fill-blue-500 text-blue-500" />
                {result.allPassed ? 'Toate stelele sunt ale tale' : `${passedCount} din ${tradeQuizzes.length} teste promovate`}
              </p>
            )}
            {result.passed ? (
              <div className="mt-7 rounded-2xl bg-slate-50 p-5">
                <p className="font-bold text-slate-900">Ești meseriaș? Fă-ți cont.</p>
                <p className="mt-1 text-sm text-slate-600">Creează-ți un profil și fă parte din comunitatea Blue Card.</p>
                <a
                  href="/cont?mode=signup&type=individual"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 font-semibold text-white transition hover:bg-brand-800"
                >
                  Creează cont
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                  setFormError('');
                  scrollToQuiz();
                }}
                className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 font-semibold text-white transition hover:bg-brand-800"
              >
                <RotateCcw className="h-4 w-4" />
                Reia chestionarul
              </button>
            )}
            <button
              type="button"
              onClick={() => setResult(null)}
              className="mt-4 block w-full text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              {result.passed ? 'Continuă chestionarele' : 'Închide'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
