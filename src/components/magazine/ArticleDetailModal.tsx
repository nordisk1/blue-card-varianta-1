import {
  Building2,
  Calendar,
  Check,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  Megaphone,
  Share2,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { MagazineArticle } from '@/types/magazine';
import { categoryLabels } from '@/types/magazine';

interface ArticleDetailModalProps {
  article: MagazineArticle | null;
  onClose: () => void;
  onLike?: (id: string) => void;
  isLiked?: boolean;
}

export default function ArticleDetailModal({
  article,
  onClose,
  onLike,
  isLiked = false,
}: ArticleDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!article) return null;

  const category = categoryLabels[article.category];
  const dateFormatted = new Intl.DateTimeFormat('ro-RO', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Bucharest',
  }).format(new Date(article.created_at));

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4 backdrop-blur-sm sm:p-6">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur transition hover:bg-slate-100"
          aria-label="Închide"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Cover Image */}
        <div className="relative h-64 w-full overflow-hidden bg-slate-900 sm:h-80">
          <img
            src={article.image_url}
            alt={article.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

          {/* Badges on image */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${category.badgeColor}`}
            >
              {category.label}
            </span>
            {article.is_sponsored && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-950">
                <Megaphone className="h-3 w-3" /> Advertorial Sponsorizat
              </span>
            )}
            {article.county && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                <MapPin className="h-3 w-3 text-gold-400" /> {article.county}
              </span>
            )}
          </div>
        </div>

        {/* Article Body */}
        <div className="p-6 sm:p-8">
          {/* Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700 font-bold">
                <User className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900">{article.author_name}</p>
                <p className="text-slate-500">{article.author_role || 'Reporter Comunitate Blue Card'}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {dateFormatted}
              </span>
              {article.views_count !== undefined && (
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {article.views_count.toLocaleString('ro-RO')} vizualizări
                </span>
              )}
            </div>
          </div>

          {/* Site Location Tag */}
          {article.site_location && (
            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-800 bg-brand-50/70 rounded-xl px-3 py-2 w-fit">
              <Building2 className="h-4 w-4 text-brand-700" />
              Șantier: {article.site_location}
            </div>
          )}

          {/* Title and Lead */}
          <h1 className="mt-4 text-2xl font-black leading-tight text-slate-900 sm:text-3xl">
            {article.title}
          </h1>

          <p className="mt-3 text-base font-semibold leading-relaxed text-slate-700 sm:text-lg">
            {article.lead}
          </p>

          <hr className="my-6 border-slate-200" />

          {/* Article Main Text */}
          <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-800 sm:text-base">
            {article.content.split('\n\n').map((paragraph, index) => {
              if (paragraph.startsWith('### ')) {
                return (
                  <h3 key={index} className="mt-6 mb-2 text-lg font-bold text-slate-900">
                    {paragraph.replace('### ', '')}
                  </h3>
                );
              }
              if (paragraph.startsWith('- ') || paragraph.startsWith('1. ')) {
                const items = paragraph.split('\n');
                return (
                  <ul key={index} className="my-3 list-disc pl-5 space-y-1">
                    {items.map((item, i) => (
                      <li key={i}>{item.replace(/^[-*0-9.]+\s*/, '')}</li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={index} className="mb-4">
                  {paragraph}
                </p>
              );
            })}
          </div>

          {/* Reporter media gallery (photos + short videos) */}
          {article.media && article.media.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Galerie reporter
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {article.media.map((item, idx) => (
                  <div
                    key={`${item.url}-${idx}`}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
                  >
                    {item.type === 'image' ? (
                      <img
                        src={item.url}
                        alt={item.caption ?? ''}
                        className="max-h-80 w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <video src={item.url} controls className="max-h-80 w-full bg-black" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* External Advertorial Link */}
          {article.external_link && (
            <div className="mt-8 rounded-2xl border border-purple-200 bg-purple-50/70 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-purple-900">
                    Informații suplimentare & Ofertă
                  </p>
                  <p className="text-sm text-purple-800 font-medium">
                    Descoperă detaliile complete pe pagina oficială a furnizorului.
                  </p>
                </div>
                <a
                  href={article.external_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-purple-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-purple-800"
                >
                  Vezi oferta partenerului
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}

          {/* Actions Bar (Like & Share) */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onLike?.(article.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  isLiked
                    ? 'border-red-300 bg-red-50 text-red-600'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-red-200 hover:text-red-600'
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                <span>{(article.likes_count ?? 0) + (isLiked ? 1 : 0)} Aprecieri</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-700 hover:text-brand-700"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              <span>{copied ? 'Link copiat!' : 'Distribuie'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
