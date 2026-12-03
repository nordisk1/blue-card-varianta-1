import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, LockKeyhole, Scale, Users, AlertTriangle, Vote, MessageSquare, ShieldCheck } from 'lucide-react';
import BrandLogo from '@/components/layout/BrandLogo';
import FormError from '@/components/admin/FormError';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';

interface EthicsCase {
  id: number;
  defendant_name: string;
  initiator_name: string;
  motive_text: string;
  proposed_sanction: string;
  defense_text: string;
  votes_yes: number;
  votes_no: number;
  user_voted?: boolean;
}

export default function SindicatPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [cases, setCases] = useState<EthicsCase[]>([]);
  const [loadingCases, setLoadingCases] = useState(true);
  const [defenseInput, setDefenseInput] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submittingCase, setSubmittingCase] = useState(false);

  // Stări pentru formularul de sesizare nouă
  const [defendant, setDefendant] = useState('');
  const [sanction, setSanction] = useState('');
  const [initiatorName, setInitiatorName] = useState('');
  const [motive, setMotive] = useState('');

  // Drept de acces: Abonament activ SAU e-mailul administratorului
  const hasAccess = Boolean(profile?.blue_card_active) || user?.email === 'nordiskgrup@gmail.com';

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-brand-700';
  // Încarcă cazurile active din Supabase
  const fetchCases = useCallback(async () => {
    if (!user || !hasAccess) return;
    setLoadingCases(true);
    try {
      const { data: casesData, error: casesError } = await supabase
        .from('ethics_cases')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (casesError) throw casesError;

      const { data: userVotes, error: votesError } = await supabase
        .from('ethics_votes')
        .select('case_id')
        .eq('user_id', user.id);

      if (votesError) throw votesError;

      const votedCaseIds = new Set(userVotes?.map(v => v.case_id));

      const formattedCases = (casesData || []).map((c) => ({
        id: c.id,
        defendant_name: c.defendant_name,
        initiator_name: c.initiator_name,
        motive_text: c.motive_text,
        proposed_sanction: c.proposed_sanction,
        defense_text: c.defense_text || '',
        votes_yes: c.votes_yes || 0,
        votes_no: c.votes_no || 0,
        user_voted: votedCaseIds.has(c.id)
      }));

      setCases(formattedCases);
    } catch {
      setError('Nu am putut încărca sesizările din baza de date.');
    } finally {
      setLoadingCases(false);
    }
  }, [hasAccess, user]);

  useEffect(() => {
    if (!authLoading && user && hasAccess) {
      void fetchCases();
    }
  }, [authLoading, user, hasAccess, fetchCases]);

  const handleCreateCase = async (e: FormEvent) => {
    e.preventDefault();
    if (!defendant || !sanction || !initiatorName || !motive || !user) return;

    setSubmittingCase(true);
    setError('');
    setNotice('');

    try {
      const { error: insertError } = await supabase
        .from('ethics_cases')
        .insert({
          defendant_name: defendant.trim(),
          initiator_name: initiatorName.trim(),
          motive_text: motive.trim(),
          proposed_sanction: sanction.trim(),
        });

      if (insertError) throw insertError;

      setDefendant('');
      setSanction('');
      setInitiatorName('');
      setMotive('');
      setNotice('Sesizarea a fost publicată cu succes în Sindicat.');
      void fetchCases();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Eroare la salvarea cazului.');
    } finally {
      setSubmittingCase(false);
    }
  };

  const handleAddDefense = async (caseId: number) => {
    if (!defenseInput.trim()) return;
    try {
      const { error: updateError } = await supabase
        .from('ethics_cases')
        .update({ defense_text: defenseInput.trim() })
        .eq('id', caseId);

      if (updateError) throw updateError;
      setDefenseInput('');
      void fetchCases();
    } catch {
      setError('Nu s-a putut salva dreptul la replică.');
    }
  };
  const handleVote = async (caseId: number, type: 'DA' | 'NU') => {
    if (!user) return;
    try {
      const { error: voteError } = await supabase
        .from('ethics_votes')
        .insert({ user_id: user.id, case_id: caseId, vote_type: type });

      if (voteError) throw voteError;

      const currentCase = cases.find(c => c.id === caseId);
      if (!currentCase) return;

      const updateData = type === 'DA' 
        ? { votes_yes: currentCase.votes_yes + 1 } 
        : { votes_no: currentCase.votes_no + 1 };

      const { error: updateError } = await supabase
        .from('ethics_cases')
        .update(updateData)
        .eq('id', caseId);

      if (updateError) throw updateError;
      void fetchCases();
    } catch {
      alert('Ai votat deja în cadrul acestei sesizări.');
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  if (!user || !hasAccess) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="bg-white border border-slate-200 p-8 rounded-3xl max-w-md shadow-xl">
          <div className="bg-amber-50 text-amber-600 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 border border-amber-200">
            <LockKeyhole className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Activează BlueCard</h2>
          <p className="text-slate-600 text-sm leading-relaxed mb-6">
            Secțiunea **Sindicat Virtual / Justiție Comunitară** este un modul securizat disponibil exclusiv membrilor cu abonamentul anual activ.
          </p>
          <a href="/blue-card" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800">
            <ShieldCheck className="h-4 w-4" /> Mergi la Activare Profil
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased pb-12">
      <header className="border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a href="/blue-card" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800">
            <ArrowLeft className="h-4 w-4" /> Înapoi la Profil
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl grid gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="h-fit rounded-3xl bg-white border border-slate-200 p-6 shadow-sm sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 border border-red-200 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-700">
            <Scale className="h-3.5 w-3.5" /> Justiție Comunitară
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Sindicat Virtual</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 border-b border-slate-100 pb-4">
            Raportează încălcările Codului de Onoare, utilizarea de materiale neconforme sau abandonul nejustificat de șantier.
          </p>

{error && <div className="mt-4"><FormError message={error} /></div>}

          {notice && <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium">{notice}</div>}

          <form onSubmit={handleCreateCase} className="mt-4 space-y-4">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Nume meșter vizat (Pârât)
              <input value={defendant} onChange={e => setDefendant(e.target.value)} className={inputClass} placeholder="ex: Ionescu Vasile" required />
            </label>

            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Sancțiune propusă sistemului
              <input value={sanction} onChange={e => setSanction(e.target.value)} className={inputClass} placeholder="ex: Suspendare cont 30 de zile" required />
            </label>

            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Numele tău (Membru Inițiator)
              <input value={initiatorName} onChange={e => setInitiatorName(e.target.value)} className={inputClass} required />
            </label>

            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Argumentarea completă a abaterii
              <textarea value={motive} onChange={e => setMotive(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 h-24 resize-none focus:outline-none" placeholder="Descrie cronologic faptele..." required />
            </label>

            <button type="submit" disabled={submittingCase} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold py-3 text-xs transition shadow-md disabled:opacity-50">
              {submittingCase ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scale className="h-4 w-4" />}
              Publică cazul securizat pe site
            </button>
          </form>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Users className="h-5 w-5 text-slate-500" /> Sesizări active aflate sub dezbaterea comunității
          </h2>

          {loadingCases ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
          ) : cases.length === 0 ? (
            <p className="text-xs text-slate-500 italic mt-6">Nu există nicio procedură disciplinară deschisă în acest moment.</p>
          ) : (
            <div className="mt-4 space-y-5">
              {cases.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 shadow-2xs">
                  
                  <div className="flex flex-wrap justify-between items-start gap-2 border-b border-slate-200 pb-2">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[9px] font-bold text-amber-700">
                        <AlertTriangle className="h-2.5 w-2.5" /> Vot în desfășurare
                      </span>
                      <h4 className="text-sm font-bold text-slate-800 mt-1">Meșter reclamat: {c.defendant_name}</h4>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-medium">Sancțiune solicitată:</span>
                      <span className="text-xs font-bold text-red-600">{c.proposed_sanction}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Motivare (Depusă de {c.initiator_name}):</span>
                    <p className="text-xs p-2.5 bg-white border border-slate-100 text-slate-600 rounded-xl leading-relaxed">{c.motive_text}</p>
                  </div>

                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-3">
                    <span className="text-[10px] font-bold text-blue-600 flex items-center gap-1 mb-1">
                      <MessageSquare className="h-3 w-3" /> Dreptul la replică al pârâtului:
                    </span>
                    {c.defense_text ? (
                      <p className="text-xs text-slate-600 italic">„{c.defense_text}”</p>
                    ) : (
                      <div className="flex gap-2 mt-1">
                        <input
                          type="text"
                          placeholder="Adaugă apărarea oficială (vizibilă pe site)..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-900 focus:outline-none"
                          value={defenseInput}
                          onChange={(e) => setDefenseInput(e.target.value)}
                        />
                        <button
                          onClick={() => void handleAddDefense(c.id)}
                          className="bg-slate-800 hover:bg-slate-700 text-white px-4 rounded-lg text-xs font-bold transition whitespace-nowrap"
                        >
                          Salvează
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <p className="text-[10px] text-slate-400 max-w-xs leading-normal">
                      Sancțiunea se execută automat asupra statusului profilului dacă opțiunea **DA** întrunește majoritatea absolută a meșterilor.
                    </p>
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                      <div className="text-xs font-mono font-bold space-x-2 shrink-0">
                        <span className="text-emerald-600">DA: {c.votes_yes}</span>
                        <span className="text-red-500">NU: {c.votes_no}</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => void handleVote(c.id, 'DA')}
                          disabled={c.user_voted}
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Vote className="h-3 w-3" /> DA
                        </button>
                        <button
                          onClick={() => void handleVote(c.id, 'NU')}
                          disabled={c.user_voted}
                          className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          NU
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
