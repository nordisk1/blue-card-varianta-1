import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, X, ImageIcon, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import {
  PORTFOLIO_MAX_PHOTOS,
  PORTFOLIO_MAX_WORKS,
  PORTFOLIO_MIN_PHOTOS,
  WORK_TYPES,
  type PortfolioWorkWithPhotos,
} from '@/types/profile';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

const MIN_WORKS = 3;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export default function PortfolioManager() {
  const { user } = useAuth();
  const [works, setWorks] = useState<PortfolioWorkWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWork, setEditingWork] = useState<PortfolioWorkWithPhotos | null>(null);
  const [error, setError] = useState('');

  const loadWorks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('portfolio_works')
      .select('*')
      .eq('user_id', user.id)
      .order('position', { ascending: true });

    if (queryError || !data) {
      setLoading(false);
      return;
    }

    const workIds = data.map((w) => w.id);
    let photos: { work_id: string; id: string; storage_path: string; position: number }[] = [];
    if (workIds.length > 0) {
      const { data: photoData } = await supabase
        .from('portfolio_photos')
        .select('id, work_id, storage_path, position')
        .in('work_id', workIds)
        .order('position', { ascending: true });
      photos = photoData ?? [];
    }

    const photosByWork = new Map<string, typeof photos>();
    for (const photo of photos) {
      const group = photosByWork.get(photo.work_id) ?? [];
      group.push(photo);
      photosByWork.set(photo.work_id, group);
    }
    const worksWithPhotos: PortfolioWorkWithPhotos[] = data.map((work) => ({
      ...work,
      photos: (photosByWork.get(work.id) ?? [])
        .map((p) => ({
          id: p.id,
          work_id: p.work_id,
          user_id: user.id,
          storage_path: p.storage_path,
          position: p.position,
          created_at: '',
        })),
    }));

    setWorks(worksWithPhotos);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadWorks();
  }, [loadWorks]);

  const handleDeleteWork = async (workId: string) => {
    const work = works.find((w) => w.id === workId);
    if (!work) return;

    for (const photo of work.photos) {
      const { error: storageError } = await supabase.storage
        .from('portfolio-photos')
        .remove([photo.storage_path]);
      if (storageError) {
        console.error('Failed to delete photo from storage', storageError.message);
      }
    }

    const { error: deleteError } = await supabase
      .from('portfolio_works')
      .delete()
      .eq('id', workId);

    if (deleteError) {
      setError('Lucrarea nu a putut fi ștearsă. Încearcă din nou.');
      return;
    }

    setWorks((prev) => prev.filter((w) => w.id !== workId));
    setError('');
  };

  const canAddMore = works.length < PORTFOLIO_MAX_WORKS;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
        Se încarcă portofoliul...
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Portofoliu</h2>
          <p className="mt-1 text-sm text-slate-600">
            {works.length} din {MIN_WORKS}–{PORTFOLIO_MAX_WORKS} lucrări · minim {MIN_WORKS} lucrări cu {PORTFOLIO_MIN_PHOTOS} poze fiecare
          </p>
        </div>
        {canAddMore && !showForm && (
          <button
            type="button"
            onClick={() => {
              setEditingWork(null);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            Postează lucrare efectuată
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <WorkForm
          userId={user!.id}
          existing={editingWork}
          onClose={() => {
            setShowForm(false);
            setEditingWork(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditingWork(null);
            void loadWorks();
          }}
        />
      )}

      {!showForm && works.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <ImageIcon className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm text-slate-600">
            Nu ai adăugat încă nicio lucrare. Adaugă minim {MIN_WORKS} lucrări cu {PORTFOLIO_MIN_PHOTOS} poze fiecare.
          </p>
        </div>
      )}

      {!showForm && works.length > 0 && (
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {works.map((work) => (
            <div
              key={work.id}
              className="rounded-xl border border-slate-200 p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{work.title}</h3>
                  <p className="text-sm text-slate-500">{work.work_type}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWork(work);
                      setShowForm(true);
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
                  >
                    Editează
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteWork(work.id)}
                    className="rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {work.address && <p className="mt-2 text-sm text-slate-600">{work.address}</p>}
              {work.description && (
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{work.description}</p>
              )}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {work.photos.map((photo) => {
                  const { data: urlData } = supabase.storage
                    .from('portfolio-photos')
                    .getPublicUrl(photo.storage_path);
                  return (
                    <img
                      key={photo.id}
                      src={urlData.publicUrl}
                      alt={work.title}
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {work.photos.length} {work.photos.length === 1 ? 'poză' : 'poze'}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

interface WorkFormProps {
  userId: string;
  existing: PortfolioWorkWithPhotos | null;
  onClose: () => void;
  onSaved: () => void;
}

function WorkForm({ userId, existing, onClose, onSaved }: WorkFormProps) {
  const [title, setTitle] = useState(existing?.title ?? '');
  const [workType, setWorkType] = useState(existing?.work_type ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [photos, setPhotos] = useState(existing?.photos ?? []);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async (files: FileList) => {
    const incoming = Array.from(files);
    if (photos.length + incoming.length > PORTFOLIO_MAX_PHOTOS) {
      setError(`Poți avea maxim ${PORTFOLIO_MAX_PHOTOS} poze per lucrare.`);
      return;
    }
    const invalidFile = incoming.find((file) => !ALLOWED_PHOTO_TYPES.has(file.type));
    if (invalidFile) {
      setError('Încarcă fotografii JPG, PNG, WebP sau GIF.');
      return;
    }
    if (incoming.some((file) => file.size > MAX_PHOTO_BYTES)) {
      setError('Fiecare fotografie poate avea maximum 8 MB.');
      return;
    }

    setUploading(true);
    setError('');

    const newPhotos: typeof photos = [];
    try {
      for (const file of incoming) {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const fileName = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('portfolio-photos')
          .upload(fileName, file, { contentType: file.type });
        if (uploadError) throw new Error(uploadError.message);

        newPhotos.push({
          id: `temp-${crypto.randomUUID()}`,
          work_id: existing?.id ?? '',
          user_id: userId,
          storage_path: fileName,
          position: photos.length + newPhotos.length,
          created_at: '',
        });
      }
      setPhotos((prev) => [...prev, ...newPhotos]);
    } catch (uploadError) {
      const uploadedPaths = newPhotos.map((photo) => photo.storage_path);
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage.from('portfolio-photos').remove(uploadedPaths);
        if (cleanupError) console.error('Failed to clean up incomplete portfolio upload', cleanupError.message);
      }
      setError(
        uploadError instanceof Error
          ? `Pozele nu au putut fi încărcate: ${uploadError.message}`
          : 'Pozele nu au putut fi încărcate.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async (photoId: string, storagePath: string) => {
    const { error: storageError } = await supabase.storage.from('portfolio-photos').remove([storagePath]);
    if (storageError) {
      setError(`Poza nu a putut fi ștearsă: ${storageError.message}`);
      return;
    }
    if (!photoId.startsWith('temp-')) {
      const { error: photoError } = await supabase.from('portfolio_photos').delete().eq('id', photoId);
      if (photoError) {
        setError(`Poza nu a putut fi eliminată din lucrare: ${photoError.message}`);
        return;
      }
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    setError('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (title.trim().length < 2) {
      setError('Introdu titlul lucrării.');
      return;
    }
    if (!workType) {
      setError('Alege tipul lucrării.');
      return;
    }
    if (photos.length < PORTFOLIO_MIN_PHOTOS) {
      setError(`Adaugă minim ${PORTFOLIO_MIN_PHOTOS} poze.`);
      return;
    }

    setSubmitting(true);
    setError('');

    const position = existing?.position ?? Date.now();

    let workId = existing?.id;
    if (existing) {
      const { error: updateError } = await supabase
        .from('portfolio_works')
        .update({
          title: title.trim(),
          work_type: workType,
          address: address.trim() || null,
          description: description.trim() || null,
        })
        .eq('id', existing.id);
      if (updateError) {
        setError(`Lucrarea nu a putut fi salvată: ${updateError.message}`);
        setSubmitting(false);
        return;
      }
    } else {
      const { data: newWork, error: insertError } = await supabase
        .from('portfolio_works')
        .insert({
          user_id: userId,
          title: title.trim(),
          work_type: workType,
          address: address.trim() || null,
          description: description.trim() || null,
          position,
        })
        .select('id')
        .single();
      if (insertError || !newWork) {
        setError(`Lucrarea nu a putut fi creată: ${insertError?.message ?? 'Nu a fost returnat ID-ul lucrării.'}`);
        setSubmitting(false);
        return;
      }
      workId = newWork.id;
    }

    // Insert new photos (those with temp IDs)
    const newPhotos = photos.filter((p) => p.id.startsWith('temp-'));
    if (newPhotos.length > 0 && workId) {
      const { error: photoInsertError } = await supabase.from('portfolio_photos').insert(
        newPhotos.map((p) => ({
          work_id: workId,
          user_id: userId,
          storage_path: p.storage_path,
          position: photos.indexOf(p),
        })),
      );
      if (photoInsertError) {
        setError(`Pozele nu au putut fi salvate complet: ${photoInsertError.message}`);
        if (!existing && workId) {
          const { error: rollbackError } = await supabase.from('portfolio_works').delete().eq('id', workId);
          if (rollbackError) console.error('Failed to roll back incomplete portfolio work', rollbackError.message);
        }
        const { error: cleanupError } = await supabase.storage
          .from('portfolio-photos')
          .remove(newPhotos.map((photo) => photo.storage_path));
        if (cleanupError) console.error('Failed to clean up incomplete portfolio work photos', cleanupError.message);
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(false);
    onSaved();
  };

  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-slate-900">
          {existing ? 'Editează lucrarea' : 'Lucrare nouă'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          disabled={uploading || submitting}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            Titlu lucrare
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="Casă P+1 București"
              required
            />
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Tip lucrare
            <select value={workType} onChange={(e) => setWorkType(e.target.value)} className={inputClass}>
              <option value="">Alege tipul</option>
              {WORK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-semibold text-slate-800">
          Adresa lucrării
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={inputClass}
            placeholder="Str. Exemplu nr. 1, București"
          />
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Descriere (opțional)
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            rows={2}
            placeholder="Detalii despre lucrare..."
          />
        </label>

        {/* Photo upload */}
        <div>
          <p className="text-sm font-semibold text-slate-800">
            Poze ({photos.length}/{PORTFOLIO_MAX_PHOTOS})
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.map((photo) => {
              const { data: urlData } = supabase.storage
                .from('portfolio-photos')
                .getPublicUrl(photo.storage_path);
              return (
                <div key={photo.id} className="relative group">
                  <img
                    src={urlData.publicUrl}
                    alt="Lucrare"
                    className="aspect-square w-full rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => void handleRemovePhoto(photo.id, photo.storage_path)}
                    className="absolute right-1 top-1 rounded-full bg-red-500 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
            {photos.length < PORTFOLIO_MAX_PHOTOS && (
              <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-white text-slate-400 transition-colors hover:border-brand-700 hover:text-brand-700">
                {uploading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Plus className="h-6 w-6" />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  className="hidden"
                  disabled={uploading || submitting}
                  onChange={(e) => {
                    if (e.target.files) void handleUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Minim {PORTFOLIO_MIN_PHOTOS} poze, maxim {PORTFOLIO_MAX_PHOTOS} poze per lucrare.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting || uploading}
            className="flex-1 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-800 disabled:opacity-70"
          >
            {uploading ? 'Se încarcă pozele...' : submitting ? 'Se publică...' : 'Publică lucrarea efectuată'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400"
          >
            Anulează
          </button>
        </div>
      </form>
    </div>
  );
}
