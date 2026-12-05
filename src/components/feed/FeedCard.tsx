import { useState } from 'react';
import { Briefcase, Building2, Flag, GraduationCap, Hammer, MapPin, MessageCircle, MessageSquareText, Store, Trash2 } from 'lucide-react';
import AppreciationBadge from '@/components/feed/AppreciationBadge';
import LikeButton from '@/components/feed/LikeButton';
import ReportModal from '@/components/feed/ReportModal';
import { feedPhotoUrl } from '@/lib/feed-photos';
import { listingPhotoUrl } from '@/lib/marketplace-photos';
import { supabase } from '@/lib/supabase';
import type { CommentTarget } from '@/lib/comments';
import type { Engagement, LikeTarget } from '@/lib/likes';
import { FEED_CATEGORY_LABELS, type FeedCategory, type FeedItem, type FeedPostWithAuthor } from '@/types/feed';
import { PRODUCT_CATEGORY_LABELS, formatPrice } from '@/types/marketplace';
import { requestAccount } from '@/lib/auth-required';
import { Link } from 'react-router-dom';

interface FeedCardProps {
  item: FeedItem;
  currentUserId: string | null;
  engagement: Engagement;
  onDelete: (post: FeedPostWithAuthor) => Promise<void>;
  onToggleLike: (target: LikeTarget) => void;
  onOpenComments: (target: CommentTarget, title: string) => void;
}

const CATEGORY_ICONS: Record<FeedCategory, typeof Building2> = {
  community: MessageSquareText,
  company: Building2,
  job: Briefcase,
  course: GraduationCap,
  completed_work: Hammer,
};

const dateFormatter = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });

export default function FeedCard({ item, currentUserId, engagement, onDelete, onToggleLike, onOpenComments }: FeedCardProps) {
  const [deleting, setDeleting] = useState(false);
  const [reporting, setReporting] = useState(false);

  if (item.kind === 'market') {
    const { product, seller } = item;
    const cover = product.photos[0];
    const target: LikeTarget = { kind: 'product', id: product.id, authorId: product.seller_id };
    return (
      <article className="flex h-full flex-col overflow-hidden rounded-lg bg-fb-card shadow-sm">
        {cover && (
          <img
            src={listingPhotoUrl(cover)}
            alt={product.title}
            loading="lazy"
            className="aspect-[4/3] w-full object-cover"
          />
        )}
        <div className="flex flex-1 flex-col p-4">
          <CardHeader icon={<Store className="h-4 w-4" />} label="Marketplace" date={item.created_at} />
          <Link to={`/marketplace/${product.id}`} className="mt-3 text-[17px] font-semibold leading-snug text-fb-text-main hover:text-fb-blue">{product.translated_title ?? product.title}</Link>
          <p className="mt-1 text-[17px] font-semibold text-fb-blue">{formatPrice(product.price)}</p>
          <p className="mt-2 line-clamp-3 text-[15px] leading-normal text-fb-text-main">{product.translated_description ?? product.description}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {product.city ?? product.address}
              {product.category ? ` · ${PRODUCT_CATEGORY_LABELS[product.category]}` : ''}
            </span>
            {seller?.slug ? (
              <a href={`/profil/${seller.slug}`} className="font-semibold text-brand-700 hover:text-brand-800">
                {seller.full_name}
              </a>
            ) : (
              <span>{seller?.full_name ?? 'Membru Blue Card'}</span>
            )}
          </div>
          <EngagementBar
            target={target}
            engagement={engagement}
            signedIn={currentUserId !== null}
            onToggleLike={onToggleLike}
            onOpenComments={() => onOpenComments({ kind: 'product', id: product.id }, product.title)}
          />
        </div>
      </article>
    );
  }

  const { post } = item;
  const isAuthor = currentUserId === post.author_id;
  const Icon = CATEGORY_ICONS[post.category];
  const target: LikeTarget = { kind: 'post', id: post.id, authorId: post.author_id };

  const handleDelete = async () => {
    if (!window.confirm('Sigur vrei să ștergi această postare?')) return;
    setDeleting(true);
    try {
      await onDelete(post);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="flex h-full flex-col rounded-lg bg-fb-card p-4 shadow-sm">
      <CardHeader icon={<Icon className="h-4 w-4" />} label={FEED_CATEGORY_LABELS[post.category]} date={post.created_at} />
      <Link to={`/feed/${post.id}`} className="mt-3 text-[17px] font-semibold leading-snug text-fb-text-main hover:text-fb-blue">{post.translated_title ?? post.title}</Link>
      <p className="mt-2 whitespace-pre-line text-[15px] leading-normal text-fb-text-main">{post.translated_body ?? post.body}</p>
      {post.photos.length > 0 && (
        <PostPhotos
          paths={post.photos}
          title={post.title}
          fromPortfolio={post.portfolio_work_id !== null}
        />
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5 text-sm">
        {post.author_slug ? (
          <a href={`/profil/${post.author_slug}`} className="font-semibold text-brand-700 hover:text-brand-800">
            {post.author_name}
          </a>
        ) : (
          <span className="font-semibold text-slate-700">{post.author_name}</span>
        )}
        <div className="flex items-center gap-1">
          {!isAuthor && (
            <button
              type="button"
              onClick={() => currentUserId
                ? setReporting(true)
                : requestAccount('raporta conținutul')}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <Flag className="h-3.5 w-3.5" />
              Raportează
            </button>
          )}
          {isAuthor && !post.portfolio_work_id && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Șterge
            </button>
          )}
        </div>
      </div>
      <EngagementBar
        target={target}
        engagement={engagement}
        signedIn={currentUserId !== null}
        onToggleLike={onToggleLike}
        onOpenComments={() => onOpenComments({ kind: 'post', id: post.id }, post.title)}
      />
      {reporting && currentUserId && (
        <ReportModal target={{ kind: 'post', id: post.id }} reporterId={currentUserId} onClose={() => setReporting(false)} />
      )}
    </article>
  );
}

function EngagementBar({
  target,
  engagement,
  signedIn,
  onToggleLike,
  onOpenComments,
}: {
  target: LikeTarget;
  engagement: Engagement;
  signedIn: boolean;
  onToggleLike: (target: LikeTarget) => void;
  onOpenComments: () => void;
}) {
  const likeState = target.kind === 'post' ? engagement.posts.get(target.id) : engagement.products.get(target.id);
  const authorTotal = engagement.appreciation.get(target.authorId) ?? 0;

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4">
      <AppreciationBadge total={authorTotal} />
      <div className="flex flex-wrap items-center gap-2">
        <LikeButton state={likeState} signedIn={signedIn} onToggle={() => onToggleLike(target)} />
        <button
          type="button"
          onClick={onOpenComments}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-brand-700 hover:text-brand-700"
        >
          <MessageCircle className="h-4 w-4" />
          Comentarii
        </button>
      </div>
    </div>
  );
}

const MAX_VISIBLE_PHOTOS = 4;

function PostPhotos({
  paths,
  title,
  fromPortfolio,
}: {
  paths: string[];
  title: string;
  fromPortfolio: boolean;
}) {
  const photoUrl = (path: string) =>
    fromPortfolio
      ? supabase.storage.from('portfolio-photos').getPublicUrl(path).data.publicUrl
      : feedPhotoUrl(path);
  const isVideo = (path: string) => /\.(mp4|webm)$/i.test(path);
  const visible = paths.slice(0, MAX_VISIBLE_PHOTOS);
  const hiddenCount = paths.length - visible.length;

  if (visible.length === 1) {
    if (isVideo(visible[0])) {
      return (
        <video
          src={photoUrl(visible[0])}
          controls
          preload="metadata"
          className="mt-4 aspect-[4/3] w-full rounded-xl bg-slate-950 object-contain"
        />
      );
    }
    return (
      <img
        src={photoUrl(visible[0])}
        alt={title}
        loading="lazy"
        className="mt-4 aspect-[4/3] w-full rounded-xl object-cover"
      />
    );
  }

  return (
    <div className="mt-4 grid grid-cols-2 gap-1.5">
      {visible.map((path, index) => (
        <div key={path} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
          {isVideo(path) ? (
            <video
              src={photoUrl(path)}
              controls
              preload="metadata"
              aria-label={`${title}, videoclip ${index + 1}`}
              className="h-full w-full bg-slate-950 object-contain"
            />
          ) : (
            <img
              src={photoUrl(path)}
              alt={`${title} ${index + 1}`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
          {index === MAX_VISIBLE_PHOTOS - 1 && hiddenCount > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-xl font-bold text-white">
              +{hiddenCount}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function CardHeader({ icon, label, date }: { icon: React.ReactNode; label: string; date: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
        {icon}
        {label}
      </span>
      <time className="text-[13px] text-fb-text-sec" dateTime={date}>
        {dateFormatter.format(new Date(date))}
      </time>
    </div>
  );
}
