import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/profile';
import FormError from '@/components/admin/FormError';
import CompanyDetailsFields from '@/components/profile/CompanyDetailsFields';
import { parseServices, validateCompanyDetails, type CompanyDetailsValues } from '@/components/profile/company-details';

export interface ProfileQuickEdits {
  bio: string | null;
  city: string | null;
  profession: string | null;
  website: string | null;
  email: string | null;
  founded_year: number | null;
  services: string[] | null;
}

interface ProfileEditModalProps {
  profile: Profile;
  onClose: () => void;
  onSaved: (edits: ProfileQuickEdits) => void;
}

const MAX_BIO_LENGTH = 1000;
const MAX_FIELD_LENGTH = 80;

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function ProfileEditModal({ profile, onClose, onSaved }: ProfileEditModalProps) {
  const isCompany = profile.account_category === 'company';
  const [bio, setBio] = useState(profile.bio ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [profession, setProfession] = useState(profile.profession ?? '');
  const [companyDetails, setCompanyDetails] = useState<CompanyDetailsValues>({
    website: profile.website ?? '',
    email: profile.email ?? '',
    foundedYear: profile.founded_year?.toString() ?? '',
    services: profile.services?.join('\n') ?? '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
    if (!isCompany && profession.trim().length < 2) {
      setError('Introdu meseria ta (cel puțin 2 caractere).');
      return;
    }
    if (isCompany) {
      const detailsError = validateCompanyDetails(companyDetails);
      if (detailsError) {
        setError(detailsError);
        return;
      }
    }

    const edits: ProfileQuickEdits = {
      bio: bio.trim() || null,
      city: city.trim() || null,
      profession: isCompany ? profile.profession : profession.trim(),
      website: isCompany ? companyDetails.website.trim() || null : profile.website,
      email: isCompany ? companyDetails.email.trim() || null : profile.email,
      founded_year: isCompany && companyDetails.foundedYear.trim() ? parseInt(companyDetails.foundedYear, 10) : isCompany ? null : profile.founded_year,
      services: isCompany ? parseServices(companyDetails.services) : profile.services,
    };
    if (edits.services && edits.services.length === 0) edits.services = null;

    setSubmitting(true);
    setError('');
    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update(edits)
        .eq('user_id', profile.user_id)
        .select('user_id');
      if (updateError) throw new Error(updateError.message);
      if (!data || data.length === 0) throw new Error('Profilul nu a fost actualizat.');
      onSaved(edits);
    } catch {
      setError('Profilul nu a putut fi salvat. Încearcă din nou.');
      setSubmitting(false);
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
        aria-label="Editează profilul"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Profil</p>
            <h2 className="text-xl font-bold leading-[1.2] text-slate-900">Editează profilul</h2>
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
          {!isCompany && (
            <label className="block text-sm font-semibold text-slate-800">
              Meserie în construcții
              <input
                type="text"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
                disabled={submitting}
                placeholder="Zidar, instalator, electrician..."
                className={inputClass}
              />
            </label>
          )}

          <label className="block text-sm font-semibold text-slate-800">
            Oraș
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={MAX_FIELD_LENGTH}
              disabled={submitting}
              placeholder="București"
              className={inputClass}
            />
          </label>

          {isCompany && (
            <CompanyDetailsFields values={companyDetails} onChange={setCompanyDetails} disabled={submitting} />
          )}

          <label className="block text-sm font-semibold text-slate-800">
            {isCompany ? 'Despre firmă' : 'Despre tine'}
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={5}
              maxLength={MAX_BIO_LENGTH}
              disabled={submitting}
              placeholder="Povestește pe scurt despre experiența și serviciile tale..."
              className={inputClass}
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">
              {bio.length}/{MAX_BIO_LENGTH}
            </span>
          </label>

          {error && <FormError message={error} />}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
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
              {submitting ? 'Se salvează...' : 'Salvează'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
