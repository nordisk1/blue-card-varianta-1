import { useEffect, useState, type FormEvent } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import { createFeedPost } from '@/lib/feed';
import { removeFeedPhotos, uploadFeedPhoto } from '@/lib/feed-photos';
import { validatePhotoFile } from '@/lib/marketplace-photos';
import { FEED_CATEGORY_LABELS, FEED_PHOTO_MAX, type FeedCategory } from '@/types/feed';
import {
  PORTFOLIO_MAX_PHOTOS,
  PORTFOLIO_MAX_WORKS,
  PORTFOLIO_MIN_PHOTOS,
  WORK_TYPES,
} from '@/types/profile';
import FormError from '@/components/admin/FormError';

interface CreatePostModalProps {
  initialCategory?: FeedCategory | null;
  onClose: () => void;
  onCreated: () => void;
}

const CATEGORY_OPTIONS: FeedCategory[] = ['community', 'company', 'job', 'course', 'completed_work'];
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 60;
const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function CreatePostModal({ initialCategory = null, onClose, onCreated }: CreatePostModalProps) {
  const { user } = useAuth();
  const [category, setCategory] = useState<FeedCategory>(initialCategory ?? 'community');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [compensation, setCompensation] = useState('');
  const [courseProvider, setCourseProvider] = useState('');
  const [courseFormat, setCourseFormat] = useState('');
  const [courseDuration, setCourseDuration] = useState('');
  const [coursePrice, setCoursePrice] = useState('');
  const [workType, setWorkType] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [publicationAcknowledged, setPublicationAcknowledged] = useState(false);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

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

  const addFiles = (list: FileList) => {
    const room = FEED_PHOTO_MAX - files.length;
    const incoming = Array.from(list);
    const accepted: File[] = [];
    for (const file of incoming.slice(0, room)) {
      if (file.type.startsWith('video/')) {
        if (category === 'completed_work') {
          setError('Pentru lucrări efectuate, încarcă fotografii. Videoclipurile nu pot fi adăugate în portofoliu.');
          return;
        }
        if (!['video/mp4', 'video/webm'].includes(file.type)) {
          setError('Videoclipurile trebuie să fie în format MP4 sau WebM.');
          return;
        }
        if (file.size > MAX_VIDEO_BYTES) {
          setError('Fiecare videoclip poate avea maximum 25 MB.');
          return;
        }
      } else {
        const problem = validatePhotoFile(file);
        if (problem) {
          setError(problem);
          return;
        }
      }
      accepted.push(file);
    }
    if (incoming.length > room) {
      setError(`Poți adăuga cel mult ${FEED_PHOTO_MAX} fișiere media per postare.`);
    } else {
      setError('');
    }
    setFiles((prev) => [...prev, ...accepted]);
  };

  const validateVideoDuration = async (file: File): Promise<boolean> => {
    if (!file.type.startsWith('video/')) return true;
    const url = URL.createObjectURL(file);
    try {
      return await new Promise((resolve) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () => resolve(video.duration <= MAX_VIDEO_SECONDS);
        video.onerror = () => resolve(false);
        video.src = url;
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      setError('Trebuie să fii conectat pentru a publica.');
      return;
    }
    if (!publicationAcknowledged) {
      setError('Confirmă că ai dreptul să publici textul, imaginile și datele persoanelor care apar.');
      return;
    }
    if (title.trim().length < 3 && category !== 'community') {
      setError('Titlul trebuie să aibă cel puțin 3 caractere.');
      return;
    }
    if (body.trim().length < 10) {
      setError('Textul postării trebuie să aibă cel puțin 10 caractere.');
      return;
    }
    if (category === 'company' && location.trim().length < 2) {
      setError('Introdu localitatea sau zona deservită de firmă.');
      return;
    }
    if (category === 'job' && (location.trim().length < 2 || !employmentType)) {
      setError('Completează localitatea și tipul de colaborare pentru locul de muncă.');
      return;
    }
    if (category === 'course' && (!courseProvider.trim() || !courseFormat || !courseDuration.trim())) {
      setError('Completează furnizorul, formatul și durata cursului.');
      return;
    }
    if (category === 'completed_work') {
      if (files.some((file) => file.type.startsWith('video/'))) {
        setError('Pentru lucrări efectuate, încarcă fotografii. Videoclipurile nu pot fi adăugate în portofoliu.');
        return;
      }
      if (!workType) {
        setError('Alege tipul lucrării efectuate.');
        return;
      }
      if (files.length < PORTFOLIO_MIN_PHOTOS) {
        setError(`Adaugă cel puțin ${PORTFOLIO_MIN_PHOTOS} fotografii pentru lucrare.`);
        return;
      }
    }
    for (const file of files) {
      if (!(await validateVideoDuration(file))) {
        setError(`Videoclipul nu a putut fi verificat sau depășește ${MAX_VIDEO_SECONDS} de secunde.`);
        return;
      }
    }

    const postBody = [
      body.trim(),
      category === 'company' ? `Zonă deservită: ${location.trim()}` : '',
      category === 'job' ? `Locație: ${location.trim()}` : '',
      category === 'job' ? `Tip colaborare: ${employmentType}` : '',
      category === 'job' && compensation.trim() ? `Remunerație: ${compensation.trim()}` : '',
      category === 'course' ? `Furnizor: ${courseProvider.trim()}` : '',
      category === 'course' ? `Format: ${courseFormat}` : '',
      category === 'course' ? `Durată: ${courseDuration.trim()}` : '',
      category === 'course' && coursePrice.trim() ? `Preț: ${coursePrice.trim()}` : '',
    ].filter(Boolean).join('\n\n');
    if (category !== 'completed_work' && postBody.length > 2000) {
      setError('Descrierea și detaliile depășesc limita de 2.000 de caractere. Scurtează textul și încearcă din nou.');
      return;
    }

    setSubmitting(true);
    setError('');
    const uploaded: string[] = [];
    let portfolioRollbackFailed = false;
    try {
      if (category === 'completed_work') {
        const { count, error: countError } = await supabase
          .from('portfolio_works')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id);
        if (countError) throw new Error(countError.message);
        if ((count ?? 0) >= PORTFOLIO_MAX_WORKS) {
          throw new Error(`Portofoliul poate conține maximum ${PORTFOLIO_MAX_WORKS} lucrări.`);
        }

        for (const file of files) {
          const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
          const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
          const { error: uploadError } = await supabase.storage
            .from('portfolio-photos')
            .upload(path, file, { contentType: file.type });
          if (uploadError) throw new Error(uploadError.message);
          uploaded.push(path);
        }

        const { data: work, error: workError } = await supabase
          .from('portfolio_works')
          .insert({
            user_id: user.id,
            title: title.trim(),
            work_type: workType,
            address: location.trim() || null,
            description: body.trim(),
            privacy_publication_acknowledged_at: new Date().toISOString(),
          })
          .select('id')
          .single();
        if (workError) throw new Error(workError.message);

        const { error: photosError } = await supabase.from('portfolio_photos').insert(
          uploaded.map((storagePath, position) => ({
            work_id: work.id,
            user_id: user.id,
            storage_path: storagePath,
            position,
          })),
        );
        if (photosError) {
          const { error: rollbackError } = await supabase.from('portfolio_works').delete().eq('id', work.id);
          if (rollbackError) {
            portfolioRollbackFailed = true;
            throw new Error(`${photosError.message}; rollback failed: ${rollbackError.message}`);
          }
          throw new Error(photosError.message);
        }
      } else {
        for (const file of files) {
          uploaded.push(await uploadFeedPhoto(user.id, file));
        }

        await createFeedPost({
          authorId: user.id,
          category,
          title: category === 'community'
            ? body.trim().replace(/\s+/g, ' ').slice(0, 120)
            : title.trim(),
          body: postBody,
          photos: uploaded,
          privacyPublicationAcknowledgedAt: new Date().toISOString(),
        });
      }
    } catch (submissionError) {
      if (category === 'completed_work') {
        if (!portfolioRollbackFailed) {
          if (uploaded.length > 0) {
            const { error: cleanupError } = await supabase.storage.from('portfolio-photos').remove(uploaded);
            if (cleanupError) {
              setError('Lucrarea nu a putut fi publicată, iar unele fotografii încărcate nu au putut fi curățate. Contactează suportul.');
              setSubmitting(false);
              return;
            }
          }
        } else {
          setError('Lucrarea a fost înregistrată, dar fotografiile nu au putut fi asociate corect. Nu trimite din nou; contactează suportul.');
          setSubmitting(false);
          return;
        }
      } else {
        await removeFeedPhotos(uploaded);
      }
      setSubmitting(false);
      setError(
        submissionError instanceof Error && submissionError.message.startsWith('Portofoliul poate conține')
          ? submissionError.message
          : 'Postarea nu a putut fi publicată. Verifică dacă ai acces de membru și încearcă din nou.',
      );
      return;
    }

    setSubmitting(false);
    onCreated();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Publică: ${FEED_CATEGORY_LABELS[category]}`}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Comunitate</p>
            <h2 className="text-xl font-bold leading-[1.2] text-slate-900">
              {category === 'community' && 'Creează o postare'}
              {category === 'company' && 'Publică o prezentare de firmă'}
              {category === 'job' && 'Publică un loc de muncă'}
              {category === 'course' && 'Publică un curs'}
              {category === 'completed_work' && 'Publică o lucrare efectuată'}
            </h2>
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

        <form onSubmit={handleSubmit} noValidate className="space-y-5 overflow-y-auto p-6">
          {initialCategory ? (
            <p className="rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-900">
              Categoria postării: <strong>{FEED_CATEGORY_LABELS[initialCategory]}</strong>
            </p>
          ) : (
            <fieldset>
              <legend className="text-sm font-semibold text-slate-800">Tip postare</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCategory(option)}
                    aria-pressed={category === option}
                    disabled={submitting}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                      category === option
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-brand-700 hover:text-brand-700'
                    }`}
                  >
                    {FEED_CATEGORY_LABELS[option]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {category === 'community' ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Scrie o postare pentru comunitate și adaugă fotografii sau un videoclip scurt.
            </p>
          ) : (
            <label className="block text-sm font-semibold text-slate-800">
              Titlu
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder={
                  category === 'company' ? 'Ex: Servicii de renovare și finisaje'
                    : category === 'job' ? 'Ex: Căutăm zidar cu experiență'
                      : category === 'course' ? 'Ex: Curs de instalator – înscrieri deschise'
                        : 'Ex: Renovare apartament în Cluj-Napoca'
                }
                className={inputClass}
              />
            </label>
          )}

          {category === 'job' && (
            <>
              <label className="block text-sm font-semibold text-slate-800">
                Localitate
                <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} className={inputClass} placeholder="Ex: Cluj-Napoca" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Tip colaborare
                <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className={inputClass}>
                  <option value="">Alege tipul colaborării</option>
                  <option value="Normă întreagă">Normă întreagă</option>
                  <option value="Normă parțială">Normă parțială</option>
                  <option value="Contract pe proiect">Contract pe proiect</option>
                  <option value="Colaborare">Colaborare</option>
                </select>
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Salariu sau buget (opțional)
                <input value={compensation} onChange={(e) => setCompensation(e.target.value)} maxLength={100} className={inputClass} placeholder="Ex: 5.000–6.000 lei/lună" />
              </label>
            </>
          )}

          {category === 'course' && (
            <>
              <label className="block text-sm font-semibold text-slate-800">
                Furnizor sau formator
                <input value={courseProvider} onChange={(e) => setCourseProvider(e.target.value)} maxLength={120} className={inputClass} placeholder="Numele furnizorului cursului" />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Format
                <select value={courseFormat} onChange={(e) => setCourseFormat(e.target.value)} className={inputClass}>
                  <option value="">Alege formatul</option>
                  <option value="În persoană">În persoană</option>
                  <option value="Online">Online</option>
                  <option value="Hibrid">Hibrid</option>
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-800">
                  Durată
                  <input value={courseDuration} onChange={(e) => setCourseDuration(e.target.value)} maxLength={80} className={inputClass} placeholder="Ex: 24 de ore" />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  Preț (opțional)
                  <input value={coursePrice} onChange={(e) => setCoursePrice(e.target.value)} maxLength={80} className={inputClass} placeholder="Ex: 450 lei" />
                </label>
              </div>
            </>
          )}

          {(category === 'company' || category === 'completed_work') && (
            <>
              {category === 'completed_work' && (
                <label className="block text-sm font-semibold text-slate-800">
                  Tipul lucrării
                  <select value={workType} onChange={(e) => setWorkType(e.target.value)} className={inputClass}>
                    <option value="">Alege tipul lucrării</option>
                    {WORK_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </label>
              )}
              <label className="block text-sm font-semibold text-slate-800">
                {category === 'company' ? 'Localitate sau zonă deservită' : 'Localitate (nu publica adresa exactă)'}
                <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} className={inputClass} placeholder="Ex: Iași și împrejurimi" />
              </label>
            </>
          )}

          <label className="block text-sm font-semibold text-slate-800">
            {category === 'community' ? 'Postarea ta'
              : category === 'completed_work' ? 'Descrierea lucrării'
                : category === 'course' ? 'Descrierea cursului'
                  : category === 'job' ? 'Descrierea postului și cerințe'
                    : 'Descriere / servicii'}
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder={
                category === 'community' ? 'Ce vrei să împărtășești cu comunitatea?'
                  : category === 'company' ? 'Prezintă serviciile, experiența și tipul de proiecte...'
                  : category === 'job' ? 'Descrie responsabilitățile, calificările și condițiile...'
                    : category === 'course' ? 'Descrie programa, cui i se adresează și ce va învăța cursantul...'
                      : 'Descrie lucrarea și ce operațiuni ai executat...'
              }
              className={inputClass}
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">{body.length}/2000</span>
          </label>

          <fieldset>
            <div className="flex items-center justify-between">
              <legend className="text-sm font-semibold text-slate-800">Fotografii</legend>
              <span className="text-xs font-normal text-slate-400">
                {files.length}/{FEED_PHOTO_MAX}
              </span>
            </div>
            {category === 'completed_work' && (
              <p className="mt-2 text-xs text-slate-500">
                Adaugă între {PORTFOLIO_MIN_PHOTOS} și {PORTFOLIO_MAX_PHOTOS} fotografii. Lucrarea se va salva și în portofoliul public, apoi va apărea în feed.
              </p>
            )}
            {category !== 'completed_work' && (
              <p className="mt-2 text-xs text-slate-500">
                Maximum {FEED_PHOTO_MAX} fișiere media per postare. Videoclipuri MP4/WebM: maximum 60 secunde și 25 MB fiecare.
              </p>
            )}
            <div className="mt-2 grid grid-cols-3 gap-3">
              {previews.map((src, index) => (
                <div key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                      {files[index]?.type.startsWith('video/') ? (
                        <video src={src} aria-label={`Videoclip ${index + 1}`} className="h-full w-full object-cover" controls />
                      ) : (
                        <img src={src} alt={`Fotografia ${index + 1}`} className="h-full w-full object-cover" />
                      )}
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    disabled={submitting}
                    aria-label={`Șterge fotografia ${index + 1}`}
                    className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/70 p-1 text-white transition-colors hover:bg-slate-900 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {files.length < FEED_PHOTO_MAX && (
                <label
                  className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors hover:border-brand-700 hover:text-brand-700 ${
                    submitting ? 'pointer-events-none opacity-50' : ''
                  }`}
                >
                  <ImagePlus className="h-6 w-6" />
                  <span className="text-xs font-semibold">Adaugă media</span>
                  <input
                    type="file"
                    accept={category === 'completed_work' ? 'image/*' : 'image/*,video/mp4,video/webm'}
                    multiple
                    disabled={submitting}
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files) addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>
          </fieldset>

          {error && <FormError message={error} />}

          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-950">
              Publicare publică și protecția datelor
            </p>
            <p className="text-xs leading-relaxed text-amber-900">
              Postarea, localitatea și fișierele media pot fi vizibile tuturor și pot
              apărea în motoarele de căutare. Nu publica adrese exacte, date de
              contact, documente, numere de telefon, fețe, plăcuțe sau informații
              despre alte persoane fără drept și, unde este necesar, acord.
            </p>
            <label className="flex items-start gap-3 text-sm leading-relaxed text-amber-950">
              <input
                type="checkbox"
                required
                checked={publicationAcknowledged}
                onChange={(event) => setPublicationAcknowledged(event.target.checked)}
                disabled={submitting}
                className="mt-1 h-4 w-4 rounded accent-brand-700"
              />
              <span>
                Confirm că am dreptul să public acest text și aceste fișiere, că nu
                includ date personale inutile sau aparținând altor persoane fără
                temei, și înțeleg că postarea va fi publică. Am citit{' '}
                <a
                  href="/confidentialitate"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline"
                >
                  informarea privind datele
                </a>
                .
              </span>
            </label>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || !publicationAcknowledged}
              className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 disabled:opacity-50"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Se publică...' : 'Publică'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
