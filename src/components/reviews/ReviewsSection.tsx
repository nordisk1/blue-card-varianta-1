import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Star, CheckCircle } from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import {
  applyReviewFilters,
  fetchSellerReviews,
  getUserReviewForProfile,
  type ReviewSort,
  type ReviewStarFilter,
  type MemberReview,
} from '@/lib/reviews';
import StarRating from '@/components/reviews/StarRating';
import ReviewFormModal from '@/components/reviews/ReviewFormModal';
import ReviewListControls from '@/components/reviews/ReviewListControls';
import { requestAccount } from '@/lib/auth-required';

interface ReviewsSectionProps {
  sellerId: string;
  sellerName: string;
  accountCategory?: string;
  companyType?: string | null;
  readOnly?: boolean;
}

export default function ReviewsSection({
  sellerId,
  sellerName,
  accountCategory,
  companyType,
  readOnly = false,
}: ReviewsSectionProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<MemberReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [starFilter, setStarFilter] = useState<ReviewStarFilter>('all');
  const [sort, setSort] = useState<ReviewSort>('newest');

  const isOwner = user?.id === sellerId;
  const existingReview = getUserReviewForProfile(sellerId, user?.id ?? null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchSellerReviews(sellerId);
      setReviews(data);
    } catch {
      setLoadError('Recenziile nu au putut fi încărcate.');
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const countsByStars = useMemo(() => {
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of reviews) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      counts[star] += 1;
    }
    return counts;
  }, [reviews]);

  const visibleReviews = useMemo(
    () => applyReviewFilters(reviews, starFilter, sort),
    [reviews, starFilter, sort],
  );

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="flex items-center gap-2 text-2xl font-bold leading-[1.2] text-slate-900">
              <Star className="h-6 w-6 fill-amber-400 text-amber-500" />
              Recenzii și steluțe
            </h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
              Toate conturile
            </span>
          </div>

          {!loading && reviews.length > 0 ? (
            <div className="mt-3 flex items-center gap-3">
              <span className="text-3xl font-extrabold text-slate-900">{average.toFixed(1)}</span>
              <div>
                <StarRating value={Math.round(average)} />
                <p className="mt-0.5 text-xs text-slate-500">
                  bazat pe {reviews.length} {reviews.length === 1 ? 'recenzie' : 'recenzii'}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              Evaluări reale lăsate de clienți, cursanți și parteneri
            </p>
          )}
        </div>

        {!readOnly && (
          <div>
            {!isOwner && user && (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-brand-800 hover:shadow-md"
              >
                <Star className="h-4 w-4 fill-amber-300 text-amber-400" />
                {existingReview ? 'Editează recenzia ta' : 'Lasă o recenzie'}
              </button>
            )}

            {!isOwner && !user && (
              <button
                type="button"
                onClick={() => requestAccount('lăsa o recenzie')}
                className="inline-flex items-center gap-2 rounded-full border border-brand-700 px-5 py-2 text-xs sm:text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
              >
                <Star className="h-4 w-4 text-brand-700" />
                Lasă o recenzie
              </button>
            )}

            {isOwner && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                Profilul tău
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-6">
        {loading && (
          <div className="flex items-center gap-3 py-6 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
            Se încarcă recenziile...
          </div>
        )}

        {!loading && loadError && <p className="py-4 text-sm text-red-700">{loadError}</p>}

        {!loading && !loadError && reviews.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-500">
              <Star className="h-6 w-6" />
            </div>
            <p className="font-semibold text-slate-800">Nu există încă recenzii pentru acest profil</p>
            <p className="mt-1 text-sm text-slate-500">
              {!isOwner
                ? 'Fii primul membru care acordă o notă și lasă un comentariu!'
                : 'Recenziile și steluțele primite de la colaboratori și beneficiari vor apărea aici.'}
            </p>
            {!isOwner && user && !readOnly && (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                Lasă prima recenzie
              </button>
            )}
          </div>
        )}

        {!loading && !loadError && reviews.length > 0 && (
          <>
            <ReviewListControls
              starFilter={starFilter}
              onStarFilterChange={setStarFilter}
              sort={sort}
              onSortChange={setSort}
              countsByStars={countsByStars}
              total={reviews.length}
            />

            {visibleReviews.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500">Nu există recenzii cu acest număr de stele.</p>
                <button
                  type="button"
                  onClick={() => setStarFilter('all')}
                  className="mt-3 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
                >
                  Arată toate recenziile
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {visibleReviews.map((review) => (
                  <li key={review.id} className="py-5 first:pt-4 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{review.reviewer_name}</p>
                        {review.collaboration_type && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {review.collaboration_type}
                          </span>
                        )}
                      </div>
                      <time className="text-xs text-slate-400" dateTime={review.created_at}>
                        {new Date(review.created_at).toLocaleDateString('ro-RO')}
                      </time>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StarRating value={review.rating} size="sm" />
                      <span className="text-xs font-bold text-slate-700">{review.rating} / 5</span>
                    </div>
                    {review.comment && (
                      <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                        {review.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {formOpen && (
        <ReviewFormModal
          profileId={sellerId}
          profileName={sellerName}
          accountCategory={accountCategory}
          companyType={companyType}
          existingReview={existingReview}
          onClose={() => setFormOpen(false)}
          onSubmitted={() => {
            setFormOpen(false);
            void loadReviews();
          }}
        />
      )}
    </section>
  );
}
