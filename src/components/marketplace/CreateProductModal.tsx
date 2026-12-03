import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ImageIcon, Loader2, Plus, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import {
  LISTING_PHOTO_MAX,
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
  type MarketplaceListingType,
  type ProductCategory,
} from '@/types/marketplace';
import FormError from '@/components/admin/FormError';
import {
  removeListingPhotos,
  uploadListingPhoto,
  validatePhotoFile,
} from '@/lib/marketplace-photos';

interface CreateProductModalProps {
  listingType: MarketplaceListingType;
  isFreeListing: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = error.message;
    if (typeof message === 'string') return message;
  }
  return 'Eroare necunoscută.';
}

export default function CreateProductModal({ listingType, isFreeListing, onClose, onCreated }: CreateProductModalProps) {
  const { user } = useAuth();
  const [category, setCategory] = useState<ProductCategory | ''>('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const previews = useMemo(
    () => files.map((file) => (file ? URL.createObjectURL(file) : null)),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((url) => url && URL.revokeObjectURL(url));
    };
  }, [previews]);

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

  const addFiles = (incoming: FileList) => {
    const room = Math.max(LISTING_PHOTO_MAX - files.length, 0);
    const picked = Array.from(incoming).slice(0, room);
    setError(picked.length < incoming.length ? `Poți adăuga cel mult ${LISTING_PHOTO_MAX} poze.` : '');
    setFiles((prev) => [...prev, ...picked]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): string | null => {
    if (!category) return 'Alege categoria produsului.';
    if (title.trim().length < 3) return 'Introdu un titlu de cel puțin 3 caractere.';
    const priceNum = Number(price);
    if (!price || Number.isNaN(priceNum) || priceNum <= 0) return 'Introdu un preț valid, mai mare decât zero.';
    if (description.trim().length < 10) return 'Descrierea trebuie să aibă cel puțin 10 caractere.';
    if (address.trim().length < 5) return 'Introdu adresa completă.';
    if (city.trim().length < 2) return 'Introdu orașul în care se află produsul.';
    if (files.length !== LISTING_PHOTO_MAX) return `Adaugă exact ${LISTING_PHOTO_MAX} poze.`;
    for (const file of files) {
      const photoError = validatePhotoFile(file);
      if (photoError) return photoError;
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!user) {
      setError('Trebuie să fii conectat pentru a publica.');
      return;
    }

    setSubmitting(true);
    setError('');

    const uploadedPaths: string[] = [];
    try {
      for (const file of files) {
        uploadedPaths.push(await uploadListingPhoto(user.id, file));
      }
    } catch (uploadError: unknown) {
      await removeListingPhotos(uploadedPaths);
      setSubmitting(false);
      setError(`Pozele nu au putut fi încărcate: ${getErrorMessage(uploadError)}`);
      return;
    }

    const { error: insertError } = await supabase.from('marketplace_products').insert({
      seller_id: user.id,
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      address: address.trim(),
      city: city.trim(),
      category,
      photos: uploadedPaths,
    });

    if (insertError) {
      await removeListingPhotos(uploadedPaths);
      setSubmitting(false);
      if (insertError.message.includes('monthly Marketplace listing limit')) {
        setError('Ai atins limita de 20 de anunțuri distincte pentru perioada de facturare curentă. Poți publica din nou la următoarea reînnoire a abonamentului.');
        return;
      }
      setError(
        `Anunțul nu a putut fi publicat: ${insertError.message} (${insertError.code || 'fără cod'}).${
          isFreeListing
            ? ' Verifică dacă migrarea 20261109002000_allow_one_free_marketplace_listing.sql este aplicată, profilul este activ și anunțul gratuit nu a fost deja folosit.'
            : ' Verifică dacă abonamentul Marketplace este activ.'
        }`,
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
        aria-label="Publică un anunț"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Marketplace</p>
            <h2 className="text-xl font-bold leading-[1.2] text-slate-900">Publică un anunț</h2>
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
          <p className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-relaxed text-blue-900">
            {isFreeListing
              ? 'Acesta este unicul anunț gratuit disponibil profilului. Anunțurile ulterioare necesită abonament Marketplace de 20 lei/lună. '
              : 'Abonamentul Marketplace permite maximum 20 de anunțuri distincte în fiecare perioadă de facturare Stripe; ștergerea unui anunț nu restabilește cota. '}
            {listingType === 'company_showcase'
              ? 'Anunțul firmei este de prezentare și nu permite înregistrarea unei vânzări prin platformă.'
              : 'Înregistrarea unei vânzări prin platformă necesită Blue Card activ.'}
          </p>
          <label className="block text-sm font-semibold text-slate-800">
            Categorie
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory | '')}
              className={inputClass}
            >
              <option value="">Alege categoria</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {PRODUCT_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Sunt acceptate doar produse și echipamente pentru activități în construcții.
            </span>
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Titlu produs
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="Ex: Cărămidă aparentă, 500 buc."
              maxLength={150}
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-800">
              Preț (RON)
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={inputClass}
                placeholder="1250.00"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Oraș
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
                placeholder="Cluj-Napoca"
                maxLength={80}
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-800">
            Adresa
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputClass}
              placeholder="Str. Exemplu nr. 1, Cluj-Napoca"
              maxLength={300}
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Descriere
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
              rows={4}
              placeholder="Descrie produsul, starea, cantitatea disponibilă..."
              maxLength={3000}
            />
          </label>

          <div>
            <p className="text-sm font-semibold text-slate-800">
              Poze ({files.length}/{LISTING_PHOTO_MAX})
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Sunt necesare exact {LISTING_PHOTO_MAX} poze, maximum 8 MB fiecare. Prima poză este coperta anunțului.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {previews.map((preview, index) => (
                <PhotoTile
                  key={preview}
                  preview={preview}
                  index={index}
                  disabled={submitting}
                  onRemove={() => removeFile(index)}
                />
              ))}
              {files.length < LISTING_PHOTO_MAX && (
                <AddPhotoTile disabled={submitting} onPick={addFiles} isEmpty={files.length === 0} />
              )}
            </div>
          </div>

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
              {submitting ? 'Se publică...' : 'Publică anunțul'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface PhotoTileProps {
  preview: string | null;
  index: number;
  disabled: boolean;
  onRemove: () => void;
}

function PhotoTile({ preview, index, disabled, onRemove }: PhotoTileProps) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
      {preview && <img src={preview} alt={`Poza ${index + 1}`} className="h-full w-full object-cover" />}
      {index === 0 && (
        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          Copertă
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Șterge poza ${index + 1}`}
        className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/80 p-1 text-white transition-colors hover:bg-red-600 disabled:opacity-50"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface AddPhotoTileProps {
  disabled: boolean;
  isEmpty: boolean;
  onPick: (files: FileList) => void;
}

function AddPhotoTile({ disabled, isEmpty, onPick }: AddPhotoTileProps) {
  return (
    <label
      className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-400 transition-colors hover:border-brand-700 hover:text-brand-700 ${
        disabled ? 'pointer-events-none opacity-50' : ''
      }`}
    >
      {isEmpty ? <ImageIcon className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
      <span className="text-xs font-semibold">{isEmpty ? 'Adaugă poze' : 'Adaugă'}</span>
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) onPick(e.target.files);
          e.target.value = '';
        }}
      />
    </label>
  );
}
