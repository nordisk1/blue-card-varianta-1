import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X, Star, Briefcase } from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import FormError from '@/components/admin/FormError';
import StarRating from '@/components/reviews/StarRating';
import { saveMemberReview, type MemberReview } from '@/lib/reviews';

interface ReviewFormModalProps {
  profileId: string;
  profileName: string;
  accountCategory?: string;
  companyType?: string | null;
  existingReview?: MemberReview | null;
  onClose: () => void;
  onSubmitted: () => void;
}

const COMMENT_MAX = 1000;

export default function ReviewFormModal({
  profileId,
  profileName,
  accountCategory,
  companyType,
  existingReview,
  onClose,
  onSubmitted,
}: ReviewFormModalProps) {
  const { user, profile } = useAuth();
  const [rating, setRating] = useState(existingReview?.rating ?? 5);
  const [comment, setComment] = useState(existingReview?.comment ?? '');
  const [collaborationType, setCollaborationType] = useState(
    existingReview?.collaboration_type ?? getDefaultCollaboration(accountCategory, companyType)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function getDefaultCollaboration(cat?: string, comp?: string | null) {
    if (comp === 'course_provider') return 'Cursant / Absolvent curs';
    if (comp === 'construction_company') return 'Client beneficiar lucrare';
    if (comp === 'materials_supplier') return 'Achiziție materiale construcții';
    if (cat === 'individual') return 'Client lucrare / proiect';
    return 'Colaborare profesională';
  }

  const collaborationOptions = getCollaborationOptions(accountCategory, companyType);

  function getCollaborationOptions(cat?: string, comp?: string | null): string[] {
    if (comp === 'course_provider') {
      return [
        'Cursant / Absolvent curs',
        'Certificare profesională obținută',
        'Formare echipă companie',
        'Workshop / Instruire practică',
        'Alt tip de colaborare educațională',
      ];
    }
    if (comp === 'construction_company') {
      return [
        'Client beneficiar lucrare',
        'Contract de execuție / antrepriză',
        'Colaborare subantrepriză',
        'Lucrare rezidențială / comercială',
        'Alt tip de colaborare pe șantier',
      ];
    }
    if (comp === 'materials_supplier') {
      return [
        'Achiziție materiale construcții',
        'Comandă distribuție / depozit',
        'Parteneriat aprovizionare șantier',
        'Alt tip de colaborare comercială',
      ];
    }
    return [
      'Client lucrare / proiect',
      'Renovare / Finisaje / Instalații',
      'Colaborare meșter pe șantier',
      'Consultanță / Execuție tehnică',
      'Alt tip de colaborare',
    ];
  }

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
    if (!user) {
      setError('Trebuie să fii conectat pentru a lăsa o recenzie.');
      return;
    }
    if (user.id === profileId) {
      setError('Nu poți lăsa o recenzie propriului tău profil.');
      return;
    }
    if (rating < 1 || rating > 5) {
      setError('Te rugăm să alegi o notă între 1 și 5 stele.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const reviewerName =
        profile?.full_name?.trim() ||
        user.user_metadata?.full_name?.trim() ||
        user.email?.split('@')[0] ||
        'Membru Blue Card';

      await saveMemberReview({
        profileId,
        reviewerId: user.id,
        reviewerName,
        rating,
        comment: comment.trim() || null,
        collaborationType,
      });

      setSubmitting(false);
      onSubmitted();
    } catch {
      setSubmitting(false);
      setError('Recenzia nu a putut fi salvată. Încearcă din nou.');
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
        aria-label="Lasă o recenzie"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brand-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {existingReview ? 'Editează recenzia' : 'Lasă o recenzie și notă'}
            </p>
            <h2 className="text-xl font-bold leading-[1.2] text-slate-900">{profileName}</h2>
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
          {/* Star rating */}
          <div>
            <p className="text-sm font-bold text-slate-900">Cum a fost colaborarea ta? *</p>
            <p className="text-xs text-slate-500 mt-0.5">Apasă pe steluțe pentru a alege nota (1 - 5):</p>
            <div className="mt-2.5 flex items-center gap-3">
              <StarRating value={rating} onChange={setRating} size="lg" label="Alege numărul de stele" />
              <span className="text-sm font-bold text-slate-800">
                {rating === 5 && 'Excelent (5/5)'}
                {rating === 4 && 'Foarte bine (4/5)'}
                {rating === 3 && 'Bine (3/5)'}
                {rating === 2 && 'Satisfăcător (2/5)'}
                {rating === 1 && 'Slab (1/5)'}
              </span>
            </div>
          </div>

          {/* Collaboration Type */}
          <div>
            <label className="block text-sm font-bold text-slate-900">
              <span className="flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-brand-700" />
                Tipul colaborării / experienței
              </span>
              <select
                value={collaborationType}
                onChange={(e) => setCollaborationType(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              >
                {collaborationOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Comment */}
          <label className="block text-sm font-bold text-slate-900">
            Părerea ta detaliată <span className="font-normal text-slate-500">(opțional)</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              maxLength={COMMENT_MAX}
              placeholder="Spune pe scurt despre calitatea lucrărilor, punctualitate, seriozitate sau profesionalism..."
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">
              {comment.length}/{COMMENT_MAX} caractere
            </span>
          </label>

          <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-200">
            Recenzia va fi publicată cu numele tău:{' '}
            <strong className="text-slate-800">
              {profile?.full_name || user?.user_metadata?.full_name || user?.email}
            </strong>
          </p>

          {error && <FormError message={error} />}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full border border-slate-300 px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 disabled:opacity-50"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? 'Se salvează...'
                : existingReview
                ? 'Actualizează recenzia'
                : 'Publică recenzia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
