import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, FileText, Loader2, RefreshCw, Upload, UserRoundCheck } from 'lucide-react';
import { BLUE_CARD_TRADES, getBlueCardQuestions } from '@/data/blueCardQuiz';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

interface Reference {
  name: string;
  phone: string;
  relationship: string;
}

interface WorkSample {
  address: string;
  photos: [File | null, File | null];
}

interface ApplicationStatus {
  review_status: 'pending_review' | 'approved' | 'rejected';
  review_notes: string | null;
  quiz_score: number;
}

const emptyReference = (): Reference => ({ name: '', phone: '', relationship: '' });
const emptyWork = (): WorkSample => ({ address: '', photos: [null, null] });
const bucket = 'blue-card-verification';
const maxFileSize = 15 * 1024 * 1024;
const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export default function BlueCardVerificationForm({
  profession,
  onStartCheckout,
  startingCheckout,
  checkoutPlan = 'blue_card',
}: {
  profession: string;
  onStartCheckout: () => void;
  startingCheckout: boolean;
  checkoutPlan?: 'blue_card' | 'unionist';
}) {
  const { user, profile, refreshProfile } = useAuth();
  const questions = useMemo(() => getBlueCardQuestions(profession), [profession]);
  const [answers, setAnswers] = useState<(boolean | null)[]>(Array(10).fill(null));
  const [quizPassed, setQuizPassed] = useState(false);
  const [hasDiploma, setHasDiploma] = useState<boolean | null>(null);
  const [diploma, setDiploma] = useState<File | null>(null);
  const [references, setReferences] = useState<Reference[]>([]);
  const [works, setWorks] = useState<WorkSample[]>([emptyWork(), emptyWork(), emptyWork()]);
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [application, setApplication] = useState<ApplicationStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newProfession, setNewProfession] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantAge, setApplicantAge] = useState('');

  useEffect(() => {
    if (!profile || profile.account_category !== 'individual') return;
    setApplicantName((value) => value || profile.full_name);
    setApplicantPhone((value) => value || profile.phone);
    setApplicantAge((value) => value || profile.age?.toString() || '');
  }, [profile]);

  const checkApplicationStatus = useCallback(async () => {
    if (!user) return;
    setCheckingStatus(true);
    const { data, error: loadError } = await supabase
      .from('blue_card_verification_applications')
      .select('review_status, review_notes, quiz_score')
      .eq('user_id', user.id)
      .maybeSingle();

    if (loadError) {
      setError('Starea verificării nu a putut fi încărcată.');
    } else {
      setApplication(data as ApplicationStatus | null);
    }
    setCheckingStatus(false);
    setLoadingStatus(false);
  }, [user]);

  useEffect(() => {
    void checkApplicationStatus();
  }, [checkApplicationStatus]);

  const setReference = (index: number, field: keyof Reference, value: string) => {
    setReferences((current) => current.map((reference, position) =>
      position === index ? { ...reference, [field]: value } : reference,
    ));
  };

  const setWorkAddress = (index: number, address: string) => {
    setWorks((current) => current.map((work, position) =>
      position === index ? { ...work, address } : work,
    ));
  };

  const setWorkPhoto = (workIndex: number, photoIndex: 0 | 1, file: File | null) => {
    setWorks((current) => current.map((work, position) => {
      if (position !== workIndex) return work;
      const photos: [File | null, File | null] = [...work.photos];
      photos[photoIndex] = file;
      return { ...work, photos };
    }));
  };

  const validateFile = (file: File | null, requiredType?: 'image') => {
    if (!file) return null;
    if (!allowedTypes.includes(file.type) || (requiredType === 'image' && !file.type.startsWith('image/'))) {
      return requiredType === 'image' ? 'Încarcă fotografii JPG, PNG sau WebP.' : 'Încarcă un document PDF sau o imagine JPG, PNG ori WebP.';
    }
    if (file.size > maxFileSize) return 'Fiecare fișier poate avea maximum 15 MB.';
    return null;
  };

  const uploadFile = async (file: File): Promise<string> => {
    const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'file';
    const path = `${user!.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw new Error(uploadError.message);
    return path;
  };

  const checkQuiz = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!questions || answers.some((answer) => answer === null)) {
      setError('Răspunde la toate cele 10 întrebări.');
      return;
    }
    const score = questions.reduce(
      (total, question, index) => total + Number(answers[index] === question.correctAnswer),
      0,
    );
    if (score < 7) {
      setError(`Ai obținut ${score}/10. Sunt necesare cel puțin 7 răspunsuri corecte. Poți relua chestionarul.`);
      return;
    }
    setQuizPassed(true);
    setError('');
  };

  const updateProfession = async () => {
    if (!user || !newProfession) return;
    setSaving(true);
    setError('');
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ profession: newProfession })
      .eq('user_id', user.id);
    if (updateError) {
      setError('Meseria nu a putut fi actualizată. Încearcă din nou.');
    } else {
      await refreshProfile();
    }
    setSaving(false);
  };

  const submitVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!user || !questions || !quizPassed || hasDiploma === null || !acceptedConsent) {
      setError('Completează și confirmă toate secțiunile obligatorii.');
      return;
    }
    if (applicantName.trim().length < 2 || !/^[+0-9\s()-]{6,30}$/.test(applicantPhone.trim())) {
      setError('Introdu numele și numărul de telefon al persoanei care solicită Blue Card.');
      return;
    }
    const applicantAgeValue = Number(applicantAge);
    if (!Number.isInteger(applicantAgeValue) || applicantAgeValue < 18 || applicantAgeValue > 100) {
      setError('Blue Card este disponibil persoanelor cu vârsta de cel puțin 18 ani.');
      return;
    }
    if (references.some((reference) =>
      reference.name.trim().length < 2 ||
      !/^[+0-9\s()-]{6,30}$/.test(reference.phone.trim()) ||
      reference.relationship.trim().length < 2,
    )) {
      setError('Completează numele, telefonul și relația pentru fiecare fost client sau colaborator.');
      return;
    }
    if (hasDiploma && !diploma) {
      setError('Încarcă diploma de calificare sau selectează opțiunea „Nu am diplomă”.');
      return;
    }
    const fileError = validateFile(diploma);
    if (fileError) {
      setError(fileError);
      return;
    }
    for (const work of works) {
      if (work.address.trim().length < 5) {
        setError('Completează adresa pentru fiecare dintre cele trei lucrări.');
        return;
      }
      for (const photo of work.photos) {
        if (!photo) {
          setError('Încarcă exact două fotografii pentru fiecare dintre cele trei lucrări.');
          return;
        }
        const photoError = validateFile(photo, 'image');
        if (photoError) {
          setError(photoError);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const diplomaPath = hasDiploma && diploma ? await uploadFile(diploma) : null;
      const workSamples = [];
      for (const work of works) {
        workSamples.push({
          address: work.address.trim(),
          photos: [await uploadFile(work.photos[0]!), await uploadFile(work.photos[1]!)],
        });
      }

      const { data, error: submitError } = await supabase.rpc('submit_blue_card_verification', {
        p_profession: profession,
        p_answers: answers,
        p_has_diploma: hasDiploma,
        p_diploma_storage_path: diplomaPath,
        p_references: references.map((reference) => ({
          name: reference.name.trim(),
          phone: reference.phone.trim(),
          relationship: reference.relationship.trim(),
        })),
        p_work_samples: workSamples,
        p_applicant_name: applicantName.trim(),
        p_applicant_phone: applicantPhone.trim(),
        p_applicant_age: applicantAgeValue,
      });
      if (submitError) throw new Error(submitError.message);

      const status = Array.isArray(data) ? data[0] : data;
      setApplication({
        review_status: status.review_status,
        review_notes: null,
        quiz_score: status.quiz_score,
      });
      setSuccess('Solicitarea a fost trimisă. Administratorul va verifica documentele și va contacta referințele înainte de deblocarea plății.');
    } catch (submitError) {
      setError(submitError instanceof Error
        ? `Solicitarea nu a putut fi trimisă: ${submitError.message}`
        : 'Solicitarea nu a putut fi trimisă. Încearcă din nou.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingStatus) {
    return <LoadingMessage text="Se verifică solicitarea..." />;
  }
    if (application?.review_status === 'approved') {
    return (
      <div className="mt-7 space-y-5">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="font-bold text-emerald-900">Felicitări! Ai fost acceptat în comunitate.</p>
              <p className="text-sm text-emerald-700">Verificarea a fost aprobată cu succes (Scor: {application.quiz_score}/10).</p>
            </div>
          </div>
          <div className="mt-6 border-t border-emerald-100 pt-5">
            <p className="mb-4 text-sm font-medium text-emerald-800">
              {checkoutPlan === 'unionist'
                ? 'Apasă butonul de mai jos pentru a activa beneficiile Sindicatului Virtual și accesul complet.'
                : 'Apasă butonul de mai jos pentru a finaliza activarea Blue Card prin plata abonamentului.'}
            </p>
            <button
              type="button"
              onClick={onStartCheckout}
              disabled={startingCheckout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-4 text-lg font-bold uppercase tracking-wide text-white shadow-lg transition-all hover:bg-brand-800 hover:shadow-brand-700/20 disabled:opacity-60"
            >
              {startingCheckout ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin" />
                  Se deschide Stripe...
                </>
              ) : (
                'ACCEPTĂ ȘI PLĂTEȘTE!'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (application?.review_status === 'pending_review') {
    return (
      <div className="mt-7 space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <div className="flex items-center gap-3 font-bold text-amber-900">
            <UserRoundCheck className="h-6 w-6 text-amber-600" />
            <h3 className="text-lg">Solicitare în verificare</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-amber-800">
            Verificăm diploma (dacă a fost furnizată), lucrările și referințele telefonice.
            Plata se va debloca imediat după ce administratorul aprobă dosarul tău.
          </p>

          <button
            type="button"
            onClick={() => void checkApplicationStatus()}
            disabled={checkingStatus}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-3 text-sm font-bold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
          >
            {checkingStatus ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            VERIFICĂ DACĂ SOLICITAREA A FOST APROBATĂ
          </button>
        </div>

        <p className="px-2 text-center text-xs text-slate-500">
          Vei primi o notificare pe email imediat ce procesul de verificare manuală este finalizat.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {application?.review_status === 'rejected' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Solicitarea necesită completări. {application.review_notes || 'Verifică datele și trimite din nou materialele.'}
        </div>
      )}
      {!quizPassed ? (
        <form onSubmit={checkQuiz} className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Chestionar pentru meseria: {profession}</h3>
            <p className="mt-1 text-sm text-slate-600">Răspunde cu Da sau Nu. Sunt necesare minimum 7 răspunsuri corecte din 10.</p>
          </div>
          {!questions ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm leading-relaxed text-amber-900">
                Nu există un chestionar curatoriat pentru „{profession}”. Alege meseria pe care o declari pentru a încărca setul corespunzător.
              </p>
              <select value={newProfession} onChange={(event) => setNewProfession(event.target.value)} className={inputClass}>
                <option value="">Alege meseria</option>
                {BLUE_CARD_TRADES.map((trade) => <option key={trade} value={trade}>{trade}</option>)}
              </select>
              {error && <FormError message={error} />}
              <button type="button" onClick={() => void updateProfession()} disabled={saving || !newProfession} className="rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60">
                {saving ? 'Se salvează...' : 'Actualizează meseria'}
              </button>
            </div>
          ) : questions.map((question, index) => (
            <fieldset key={question.id} className="rounded-xl border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">{index + 1}. {question.text}</legend>
              <div className="mt-3 flex gap-3">
                {[true, false].map((answer) => (
                  <label key={String(answer)} className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="radio"
                      name={question.id}
                      checked={answers[index] === answer}
                      onChange={() => setAnswers((current) => current.map((value, position) =>
                        position === index ? answer : value,
                      ))}
                      className="h-4 w-4 accent-brand-700"
                    />
                    {answer ? 'Da' : 'Nu'}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {error && <FormError message={error} />}
          <button type="submit" className="w-full rounded-full bg-brand-700 px-6 py-3 font-semibold text-white hover:bg-brand-800">
            Verifică răspunsurile și continuă
          </button>
        </form>
      ) : (
        <form onSubmit={submitVerification} className="space-y-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            Chestionar promovat. Completează documentele, referințele și lucrările pentru verificarea administratorului.
          </div>
          <section className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
            <label className="text-sm font-semibold text-slate-800">
              Numele persoanei verificate
              <input value={applicantName} onChange={(event) => setApplicantName(event.target.value)} className={inputClass} autoComplete="name" required />
            </label>
            <label className="text-sm font-semibold text-slate-800">
              Telefonul persoanei verificate
              <input type="tel" value={applicantPhone} onChange={(event) => setApplicantPhone(event.target.value)} className={inputClass} autoComplete="tel" required />
            </label>
            <label className="text-sm font-semibold text-slate-800">
              Vârsta
              <input type="number" min="18" max="100" value={applicantAge} onChange={(event) => setApplicantAge(event.target.value)} className={inputClass} required />
            </label>
          </section>
          <section className="space-y-3">
            <h3 className="font-bold text-slate-900">Diplomă de calificare</h3>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="radio" checked={hasDiploma === true} onChange={() => {
                setHasDiploma(true);
                setReferences((current) => [...current.slice(0, 2), emptyReference(), emptyReference()].slice(0, 2));
              }} />
              Am diplomă
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="radio" checked={hasDiploma === false} onChange={() => {
                setHasDiploma(false);
                setReferences((current) => [...current, emptyReference(), emptyReference()].slice(0, 4));
              }} />
              Nu am diplomă (voi furniza încă două referințe)
            </label>
            {hasDiploma && (
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 p-3 text-sm text-slate-700">
                <FileText className="h-5 w-5 text-brand-700" />
                <span>{diploma?.name ?? 'Încarcă diploma (PDF sau imagine, max. 15 MB)'}</span>
                <input
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setDiploma(event.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-bold text-slate-900">Foști clienți sau colaboratori ({hasDiploma ? 2 : 4})</h3>
            {references.map((reference, index) => (
              <div key={index} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
                <label className="text-xs font-semibold text-slate-700">
                  Nume
                  <input value={reference.name} onChange={(event) => setReference(index, 'name', event.target.value)} className={inputClass} required />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Telefon
                  <input type="tel" value={reference.phone} onChange={(event) => setReference(index, 'phone', event.target.value)} className={inputClass} required />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Relația profesională
                  <input value={reference.relationship} onChange={(event) => setReference(index, 'relationship', event.target.value)} className={inputClass} placeholder="Client, colaborator..." required />
                </label>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h3 className="font-bold text-slate-900">Trei lucrări efectuate · două fotografii fiecare</h3>
            {works.map((work, workIndex) => (
              <div key={workIndex} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-800">Lucrare {workIndex + 1}</p>
                <label className="block text-xs font-semibold text-slate-700">
                  Adresa lucrării
                  <input value={work.address} onChange={(event) => setWorkAddress(workIndex, event.target.value)} className={inputClass} required />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {work.photos.map((photo, photoIndex) => (
                    <label key={photoIndex} className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-700">
                      <Upload className="h-4 w-4 shrink-0 text-brand-700" />
                      <span className="truncate">{photo?.name ?? `Fotografie ${photoIndex + 1}`}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setWorkPhoto(workIndex, photoIndex as 0 | 1, event.target.files?.[0] ?? null)}
                        className="sr-only"
                        required
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>

          <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
            <input type="checkbox" checked={acceptedConsent} onChange={(event) => setAcceptedConsent(event.target.checked)} className="mt-1 h-4 w-4 rounded border-slate-300 accent-brand-700" />
            <span>Confirm că am dreptul să transmit aceste date și fotografii și sunt de acord ca administratorul să verifice documentele și să contacteze referințele furnizate.</span>
          </label>
          {error && <FormError message={error} />}
          {success && <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{success}</p>}
          <button
            type="submit"
            disabled={saving || hasDiploma === null}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-5 w-5 animate-spin" />}
            {saving ? 'Se încarcă fișierele și se trimite...' : 'Trimite pentru verificare'}
          </button>
          <p className="text-xs leading-relaxed text-slate-500">
            Diploma și fotografiile sunt stocate privat. Plata Blue Card se deblochează numai după verificarea manuală a solicitării.
          </p>
        </form>
      )}
    </div>
  );
}

function LoadingMessage({ text }: { text: string }) {
  return (
    <div className="mt-7 flex items-center justify-center gap-3 py-8 text-sm text-slate-600">
      <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
      {text}
    </div>
  );
}

const inputClass = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';
