import {
  CheckCircle2,
  Film,
  Loader2,
  Lock,
  Newspaper,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import { counties } from '@/data/counties';
import type { MagazineArticle, MagazineCategory, MagazineMedia } from '@/types/magazine';

interface ReporterPublishModalProps {
  onClose: () => void;
  onArticlePublished: (article: MagazineArticle) => void;
  editArticle?: MagazineArticle | null;
}

const defaultImages = [
  {
    label: 'Șantier activ & Utilaje',
    url: 'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Armătură & Betonare',
    url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Echipă & Ingineri',
    url: 'https://images.unsplash.com/photo-1504307651554-6691fc971203?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Finisaje & Materiale',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Utilaje grele & Industrie',
    url: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1200&q=80',
  },
];

const MAX_MEDIA = 6;
const MAX_VIDEO_BYTES = 52_428_800; // 50 MB
const MAX_VIDEO_SECONDS = 60;

function getVideoDurationMs(file: File): Promise<number> {
  return new Promise((resolve) => {
    try {
      const video = document.createElement('video');
      video.preload = 'metadata';
      const url = URL.createObjectURL(file);
      video.src = url;
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve(Math.round((video.duration || 0) * 1000));
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(0);
      };
    } catch {
      resolve(0);
    }
  });
}

export default function ReporterPublishModal({
  onClose,
  onArticlePublished,
  editArticle,
}: ReporterPublishModalProps) {
  const { user, profile } = useAuth();
  const isEditing = Boolean(editArticle);

  const [category, setCategory] = useState<MagazineCategory>(
    editArticle?.category ?? 'reportage',
  );
  const [title, setTitle] = useState(editArticle?.title ?? '');
  const [lead, setLead] = useState(editArticle?.lead ?? '');
  const [content, setContent] = useState(editArticle?.content ?? '');
  const [siteLocation, setSiteLocation] = useState(editArticle?.site_location ?? '');
  const [county, setCounty] = useState(editArticle?.county ?? '');
  const [imageUrl, setImageUrl] = useState(editArticle?.image_url ?? defaultImages[0].url);
  const [customImageUrl, setCustomImageUrl] = useState(
    editArticle?.image_url && !defaultImages.some((img) => img.url === editArticle.image_url)
      ? editArticle.image_url
      : '',
  );
  const [externalLink, setExternalLink] = useState(editArticle?.external_link ?? '');
  const [isSponsored, setIsSponsored] = useState(editArticle?.is_sponsored ?? false);
  const [authorName, setAuthorName] = useState(editArticle?.author_name || profile?.full_name || '');
  const [authorRole, setAuthorRole] = useState(
    editArticle?.author_role ||
      (profile?.account_category === 'company'
        ? 'Companie Construcții'
        : profile?.profession || 'Reporter Șantier'),
  );

  const [media, setMedia] = useState<MagazineMedia[]>(
    editArticle?.media ? [...editArticle.media] : [],
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing) {
      setCategory(editArticle?.category ?? 'reportage');
      setTitle(editArticle?.title ?? '');
      setLead(editArticle?.lead ?? '');
      setContent(editArticle?.content ?? '');
      setSiteLocation(editArticle?.site_location ?? '');
      setCounty(editArticle?.county ?? '');
      setImageUrl(editArticle?.image_url ?? defaultImages[0].url);
      setMedia(editArticle?.media ? [...editArticle.media] : []);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editArticle]);

  // If user is not signed in
  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
        <div className="relative w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl sm:p-9 text-center">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <Lock className="h-7 w-7" />
          </div>

          <h3 className="mt-4 text-xl font-bold text-slate-900">Ești reporter pe șantier?</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Oricare dintre utilizatorii cu cont pe platformă (sau afiliați) poate publica reportaje, știri sau
            advertoriale în Revista Construcțiilor. Conectează-te sau înregistrează-te gratuit pentru a continua.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <a
              href="/cont?mode=signin&redirect=/revista"
              className="inline-flex w-full items-center justify-center rounded-full bg-brand-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-800"
            >
              Intră în cont
            </a>
            <a
              href="/cont?mode=signup&redirect=/revista"
              className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-brand-700 hover:text-brand-700"
            >
              Creează cont gratuit
            </a>
          </div>
        </div>
      </div>
    );
  }

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setError('');
    if (media.length + files.length > MAX_MEDIA) {
      setError(`Poți adăuga maximum ${MAX_MEDIA} fișiere media per articol.`);
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        if (!isImage && !isVideo) {
          setError(`Fișierul „${file.name}" nu este o imagine sau un videoclip acceptat.`);
          continue;
        }
        if (isVideo) {
          if (file.size > MAX_VIDEO_BYTES) {
            setError(`Videoclipul „${file.name}" depășește limita de 50 MB.`);
            continue;
          }
          const durationMs = await getVideoDurationMs(file);
          if (durationMs > MAX_VIDEO_SECONDS * 1000 + 1000) {
            setError(`Videoclipul „${file.name}" depășește ${MAX_VIDEO_SECONDS} de secunde.`);
            continue;
          }
        }

        const ext = (file.name.split('.').pop() || 'bin').slice(0, 8);
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('magazine-media')
          .upload(path, file, { cacheControl: '3600', upsert: false });
        if (uploadError) {
          setError(`Încărcarea „${file.name}" a eșuat: ${uploadError.message}`);
          continue;
        }
        const { data: pub } = supabase.storage.from('magazine-media').getPublicUrl(path);
        setMedia((prev) => [
          ...prev,
          { type: isVideo ? 'video' : 'image', url: pub.publicUrl },
        ]);
      }
    } finally {
      setUploading(false);
    }
  };

  const removeMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (title.trim().length < 5) {
      setError('Introdu un titlu sugestiv (minimum 5 caractere).');
      return;
    }
    if (lead.trim().length < 10) {
      setError('Introdu o scurtă introducere / lead (minimum 10 caractere).');
      return;
    }
    if (content.trim().length < 20) {
      setError('Introdu conținutul complet al articolului sau reportajului.');
      return;
    }
    if (!authorName.trim()) {
      setError('Introdu numele tău sau al companiei.');
      return;
    }

    setSubmitting(true);

    const finalImage = customImageUrl.trim() || imageUrl || defaultImages[0].url;
    const payload = {
      author_name: authorName.trim(),
      author_role: authorRole.trim() || 'Reporter Blue Card',
      title: title.trim(),
      lead: lead.trim(),
      content: content.trim(),
      category,
      site_location: siteLocation.trim() || null,
      county: county || null,
      image_url: finalImage,
      external_link: externalLink.trim() || null,
      is_sponsored: isSponsored || category === 'advertorial',
      media,
    };

    try {
      if (isEditing && editArticle) {
        // Resubmissions return to review, including when the author is an admin.
        const { data, error: dbError } = await supabase
          .from('magazine_articles')
          .update({ ...payload, status: 'pending_review', review_notes: null, reviewed_by: null, reviewed_at: null })
          .eq('id', editArticle.id)
          .eq('user_id', user.id)
          .in('status', ['pending_review', 'rejected'])
          .select('*')
          .single();

        if (dbError || !data) {
          console.warn('Article update failed:', dbError?.message);
          setError(dbError?.message || 'Actualizarea articolului a eșuat. Încearcă din nou.');
          return;
        }
        onArticlePublished(data as MagazineArticle);
        setSuccess(true);
      } else {
        const { data, error: dbError } = await supabase
          .from('magazine_articles')
          .insert({
            user_id: user.id,
            ...payload,
          })
          .select('*')
          .single();

        if (!dbError && data) {
          onArticlePublished(data as MagazineArticle);
          setSuccess(true);
        } else {
          console.warn('DB insert failed:', dbError?.message);
          setError(dbError?.message || 'Publicarea a eșuat. Încearcă din nou.');
        }
      }
    } catch (err) {
      console.error('Error publishing article:', err);
      setError(err instanceof Error ? err.message : 'A apărut o eroare neașteptată.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm sm:p-6">
        <div className="relative w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-slate-900">
            {isEditing ? 'Articol actualizat și retrimis' : 'Material trimis spre aprobare!'}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Mulțumim! Articolul tău a fost salvat și va fi verificat de un administrator al Blue Card.
            Până la aprobare rămâne vizibil doar pentru tine în secțiunea „Articolele mele în așteptare".
            Dacă administratorul solicită modificări, vei vedea mesajul său acolo și poți resubmite.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-brand-700 px-5 py-3 text-sm font-bold text-white hover:bg-brand-800"
          >
            Am înțeles
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4 backdrop-blur-sm sm:p-6">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-900 font-bold">
            <Newspaper className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isEditing ? 'Editează și retrimite articolul' : 'Sunt reporter pe șantier'}
            </h2>
            <p className="text-xs text-slate-500">
              Publică un reportaj, o știre sau un advertorial — va fi aprobat înainte de a deveni public.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs sm:text-sm">
          {/* Category selection */}
          <div>
            <label className="block font-bold text-slate-800">Tipul de articol / material</label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setCategory('reportage')}
                className={`rounded-xl border p-2.5 text-center text-xs font-bold transition ${
                  category === 'reportage'
                    ? 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-500/20'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                🏗️ Reportaj Șantier
              </button>
              <button
                type="button"
                onClick={() => setCategory('news')}
                className={`rounded-xl border p-2.5 text-center text-xs font-bold transition ${
                  category === 'news'
                    ? 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                📰 Știre Industrie
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategory('advertorial');
                  setIsSponsored(true);
                }}
                className={`rounded-xl border p-2.5 text-center text-xs font-bold transition ${
                  category === 'advertorial'
                    ? 'border-purple-500 bg-purple-50 text-purple-900 ring-2 ring-purple-500/20'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                📢 Advertorial / Reclamă
              </button>
              <button
                type="button"
                onClick={() => setCategory('tech')}
                className={`rounded-xl border p-2.5 text-center text-xs font-bold transition ${
                  category === 'tech'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                💡 Tehnologie / Ghid
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block font-bold text-slate-800">
              Titlul articolului <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex: Reportaj: Turnarea stâlpilor la podul peste râul Siret..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
            />
          </div>

          {/* Location & County */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-bold text-slate-800">Șantier / Locație specifică</label>
              <input
                type="text"
                value={siteLocation}
                onChange={(e) => setSiteLocation(e.target.value)}
                placeholder="ex: Șantier Spital Regional Craiova"
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800">Județ</label>
              <select
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              >
                <option value="">Alege județul (opțional)</option>
                {counties.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lead */}
          <div>
            <label className="block font-bold text-slate-800">
              Rezumat / Lead (1-2 fraze introductive) <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={lead}
              onChange={(e) => setLead(e.target.value)}
              placeholder="Scurt rezumat captivant al noutăților de pe șantier..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
            />
          </div>

          {/* Full Content */}
          <div>
            <label className="block font-bold text-slate-800">
              Conținutul complet al articolului <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Descrie în detaliu lucrările, materialele folosite, tehnologia, declarațiile meseriașilor sau caracteristicile produsului promovat..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
            />
          </div>

          {/* Media uploader: photos + short video */}
          <div>
            <label className="block font-bold text-slate-800">
              Fotografii și videoclip scurt (opțional, max {MAX_MEDIA} fișiere)
            </label>
            <p className="text-[11px] text-slate-500">
              Adaugă poze de pe șantier sau un videoclip scurt (max {MAX_VIDEO_SECONDS}s, 50 MB, MP4/WebM).
              Acestea apar în galeria articolului, pe lângă imaginea de copertă.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,video/webm"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || media.length >= MAX_MEDIA}
              className="mt-2 inline-flex items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-brand-700 hover:text-brand-700 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? 'Se încarcă...' : 'Adaugă foto / video'}
            </button>

            {media.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {media.map((item, idx) => (
                  <div
                    key={`${item.url}-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                  >
                    {item.type === 'image' ? (
                      <img src={item.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-900 text-white">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeMedia(idx)}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                      aria-label="Șterge media"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    {item.type === 'video' && (
                      <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 py-0.5 text-[9px] font-bold text-white">
                        VIDEO
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cover Image Selection */}
          <div>
            <label className="block font-bold text-slate-800">Imagine de copertă</label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {defaultImages.map((img, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    setImageUrl(img.url);
                    setCustomImageUrl('');
                  }}
                  className={`group relative h-16 overflow-hidden rounded-xl border-2 transition ${
                    imageUrl === img.url && !customImageUrl
                      ? 'border-brand-700 ring-2 ring-brand-700/20'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.label} className="h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-[10px] text-white truncate">
                    {img.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-2">
              <input
                type="url"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Sau lipește un URL direct de imagine (https://...)"
                className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Author info & External link */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-bold text-slate-800">
                Nume Reporter / Companie <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800">Rol / Calificare</label>
              <input
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="ex: Inginer șantier, Meseriaș Blue Card"
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              />
            </div>
          </div>

          {/* Advertorial Link & Sponsored Tag */}
          <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 space-y-3">
            <div>
              <label className="block font-bold text-purple-900">
                Link extern spre ofertă / site companie (Opțional pentru advertoriale)
              </label>
              <input
                type="url"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                placeholder="https://companie.ro/oferta"
                className="mt-1.5 w-full rounded-xl border border-purple-300 bg-white p-2.5 text-slate-900 focus:border-purple-600 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isSponsored || category === 'advertorial'}
                onChange={(e) => setIsSponsored(e.target.checked)}
                className="h-4 w-4 rounded border-purple-300 text-purple-700 focus:ring-purple-600"
              />
              <span className="text-xs font-semibold text-purple-950">
                Marchează articolul cu eticheta „Advertorial Sponsorizat / Reclamă"
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-2.5 font-bold text-white shadow-md transition hover:bg-brand-800 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {submitting
                ? 'Se trimite...'
                : isEditing
                  ? 'Retrimite spre aprobare'
                  : 'Trimite spre aprobare'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
