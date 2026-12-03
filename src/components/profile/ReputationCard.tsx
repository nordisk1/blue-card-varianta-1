import { useEffect, useState } from 'react';
import { AlertCircle, Award, Heart } from 'lucide-react';
import AppreciationBadge from '@/components/feed/AppreciationBadge';
import { APPRECIATION_RULES } from '@/lib/appreciation';
import { fetchMemberAppreciation, fetchProfileLikeState, toggleProfileLike } from '@/lib/likes';
import { useAuth } from '@/lib/use-auth';
import { requestAccount } from '@/lib/auth-required';

interface ReputationCardProps {
  userId: string;
  refreshKey?: number;
  showLikeButton?: boolean;
  readOnly?: boolean;
  onLikeChanged?: () => void;
}

export default function ReputationCard({
  userId,
  refreshKey = 0,
  showLikeButton = false,
  readOnly = false,
  onLikeChanged,
}: ReputationCardProps) {
  const { user } = useAuth();
  const [total, setTotal] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [likeState, setLikeState] = useState({ count: 0, liked: false });
  const [liking, setLiking] = useState(false);
  const [likeFeedback, setLikeFeedback] = useState('');

  const isOwner = user?.id === userId;

  useEffect(() => {
    let cancelled = false;
    fetchMemberAppreciation(userId)
      .then((value) => {
        if (!cancelled) setTotal(value);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    fetchProfileLikeState(userId, user?.id ?? null)
      .then((state) => {
        if (!cancelled) setLikeState(state);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, user?.id, refreshKey]);

  const handleToggleLike = async () => {
    if (!user) {
      requestAccount('aprecia acest profil');
      return;
    }
    if (isOwner) {
      setLikeFeedback('Nu poți aprecia propriul tău profil.');
      setTimeout(() => setLikeFeedback(''), 3000);
      return;
    }

    setLiking(true);
    try {
      const next = await toggleProfileLike(userId, user.id, likeState.liked);
      setLikeState(next);
      setTotal(await fetchMemberAppreciation(userId));
      onLikeChanged?.();
    } catch {
      setLikeFeedback('Aprecierea nu a putut fi salvată. Încearcă din nou.');
      setTimeout(() => setLikeFeedback(''), 3500);
    } finally {
      setLiking(false);
    }
  };

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-brand-700">
            <Award className="h-4 w-4" />
            Reputație & Aprecieri
          </p>
          <h2 className="mt-1 text-2xl font-bold leading-[1.2] text-slate-900">
            Steluțe de reputație
          </h2>
        </div>

        {showLikeButton && !isOwner && (
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={() => void handleToggleLike()}
              disabled={liking}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                likeState.liked
                  ? 'border border-red-200 bg-red-50 text-red-600 shadow-sm hover:bg-red-100'
                  : 'border border-slate-300 bg-white text-slate-700 hover:border-red-300 hover:text-red-600 hover:shadow-sm'
              }`}
            >
              <Heart
                className={`h-4 w-4 transition-transform active:scale-125 ${
                  likeState.liked ? 'fill-red-500 text-red-500' : 'text-slate-400'
                }`}
              />
              {likeState.liked ? 'Profil apreciat' : 'Apreciază profilul'}
              {likeState.count > 0 && (
                <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                  {likeState.count}
                </span>
              )}
            </button>
            {likeFeedback && <p className="text-xs font-semibold text-amber-700">{likeFeedback}</p>}
          </div>
        )}
      </div>

      {failed && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <span>Reputația nu a putut fi încărcată.</span>
        </div>
      )}

      {!failed && total === null && <p className="mt-4 text-sm text-slate-500">Se încarcă...</p>}

      {!failed && total !== null && (
        <div className="mt-4">
          <p className="text-4xl font-extrabold tabular-nums text-slate-900">
            {total.toLocaleString('ro-RO')}
            <span className="ml-2 text-base font-normal text-slate-500">aprecieri totale</span>
          </p>
          <div className="mt-3">
            <AppreciationBadge total={total} interactive={!readOnly} />
          </div>
        </div>
      )}

      <p className="mt-6 text-xs sm:text-sm leading-relaxed text-slate-500 border-t border-slate-100 pt-4">
        Aprecierile profilurilor, postărilor și anunțurilor se păstrează pe server și contribuie la aceleași steluțe de reputație. Sistemul se aplică pentru orice tip de cont. Stelele galbene apar la fiecare{' '}
        {APPRECIATION_RULES.yellowEvery.toLocaleString('ro-RO')} aprecieri (maxim {APPRECIATION_RULES.yellowMax}). Stelele
        roșii apar după {APPRECIATION_RULES.redFrom.toLocaleString('ro-RO')} aprecieri (la fiecare{' '}
        {APPRECIATION_RULES.redEvery.toLocaleString('ro-RO')}, maxim {APPRECIATION_RULES.redMax}). Steaua Blue Card se
        obține la {APPRECIATION_RULES.blueAt.toLocaleString('ro-RO')} aprecieri.
      </p>
    </section>
  );
}
