import { Heart } from 'lucide-react';
import type { LikeState } from '@/lib/likes';

interface LikeButtonProps {
  state: LikeState | undefined;
  signedIn: boolean;
  onToggle: () => void;
}

export default function LikeButton({ state, signedIn, onToggle }: LikeButtonProps) {
  const liked = state?.liked ?? false;
  const count = state?.count ?? 0;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={liked}
      title={signedIn ? (liked ? 'Retrage aprecierea' : 'Apreciază') : 'Conectează-te pentru a aprecia'}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
        signedIn ? '' : 'bg-slate-50 text-slate-600 hover:border-brand-700 hover:text-brand-700'
      } ${
        liked
          ? 'border-rose-200 bg-rose-50 text-rose-600'
          : 'border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:text-rose-600'
      }`}
    >
      <Heart className={`h-4 w-4 transition-transform ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
      {liked ? 'Apreciat' : 'Apreciază'}
      <span className="tabular-nums text-slate-500">{count}</span>
    </button>
  );
}
