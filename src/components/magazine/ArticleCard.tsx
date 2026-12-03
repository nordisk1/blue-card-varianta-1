import {
  Building2,
  Heart,
  MapPin,
  Megaphone,
  User,
} from 'lucide-react';
import type { MagazineArticle } from '@/types/magazine';
import { categoryLabels } from '@/types/magazine';

interface ArticleCardProps {
  article: MagazineArticle;
  onReadMore: (article: MagazineArticle) => void;
  onLike?: (id: string) => void;
  isLiked?: boolean;
}

export default function ArticleCard({
  article,
  onReadMore,
  onLike,
  isLiked = false,
}: ArticleCardProps) {
  const category = categoryLabels[article.category];
  const dateFormatted = new Intl.DateTimeFormat('ro-RO', {
    dateStyle: 'medium',
    timeZone: 'Europe/Bucharest',
  }).format(new Date(article.created_at));

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      {/* Thumbnail */}
      <div className="relative h-52 w-full overflow-hidden bg-slate-100 sm:h-56">
        <img
          src={article.image_url}
          alt={article.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

        {/* Badges on top of image */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-sm ${category.badgeColor}`}
          >
            {category.label}
          </span>
          {article.is_sponsored && (
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
              <Megaphone className="h-3 w-3" /> Reclamă
            </span>
          )}
        </div>

        {article.county && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur">
            <MapPin className="h-3 w-3 text-gold-400" />
            {article.county}
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Site Location if available */}
        {article.site_location && (
          <p className="flex items-center gap-1 text-xs font-semibold text-brand-700">
            <Building2 className="h-3.5 w-3.5" />
            <span className="truncate">{article.site_location}</span>
          </p>
        )}

        {/* Title */}
        <h3
          onClick={() => {
            window.history.pushState({}, '', `/revista/${article.slug}`);
            onReadMore(article);
          }}
          className="mt-2 cursor-pointer text-lg font-bold leading-snug text-slate-900 transition hover:text-brand-700 line-clamp-2"
        >
          {article.title}
        </h3>

        {/* Lead */}
        <p className="mt-2.5 flex-1 text-xs text-slate-600 line-clamp-3 leading-relaxed">
          {article.lead}
        </p>

        {/* Card Footer */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 font-bold">
                <User className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="font-semibold text-slate-800 line-clamp-1">{article.author_name}</p>
                <p className="text-[11px] text-slate-400">{dateFormatted}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onLike?.(article.id)}
                className={`inline-flex items-center gap-1 transition ${
                  isLiked ? 'text-red-600 font-bold' : 'text-slate-400 hover:text-red-500'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                <span>{(article.likes_count ?? 0) + (isLiked ? 1 : 0)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.history.pushState({}, '', `/revista/${article.slug}`);
                  onReadMore(article);
                }}
                className="font-bold text-brand-700 transition hover:text-brand-900 hover:underline"
              >
                Citește &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
