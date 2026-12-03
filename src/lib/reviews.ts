import { supabase } from '@/lib/supabase';

export interface MemberReview {
  id: string;
  seller_id: string; // for backward compatibility with sellerId
  reviewer_id: string;
  rating: number; // 1 to 5
  comment: string | null;
  created_at: string;
  reviewer_name: string;
  collaboration_type?: string;
}

export type SellerReview = MemberReview;

export type ReviewSort = 'newest' | 'oldest' | 'highest' | 'lowest';
export type ReviewStarFilter = 'all' | 1 | 2 | 3 | 4 | 5;

const STORAGE_PREFIX = 'blue_card_reviews_';

export function applyReviewFilters(
  reviews: MemberReview[],
  starFilter: ReviewStarFilter,
  sort: ReviewSort,
): MemberReview[] {
  const filtered = starFilter === 'all' ? reviews : reviews.filter((r) => r.rating === starFilter);
  const newestFirst = (a: MemberReview, b: MemberReview) =>
    Date.parse(b.created_at) - Date.parse(a.created_at);

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case 'oldest':
        return -newestFirst(a, b);
      case 'highest':
        return b.rating - a.rating || newestFirst(a, b);
      case 'lowest':
        return a.rating - b.rating || newestFirst(a, b);
      case 'newest':
        return newestFirst(a, b);
    }
  });
}

function getStoredReviews(profileId: string): MemberReview[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${profileId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setStoredReviews(profileId: string, reviews: MemberReview[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${profileId}`, JSON.stringify(reviews));
  } catch {
    // ignore
  }
}

export async function fetchSellerReviews(sellerId: string): Promise<MemberReview[]> {
  const remoteReviews: MemberReview[] = [];

  // 1. Try Supabase marketplace_reviews if any
  try {
    const { data } = await supabase
      .from('marketplace_reviews')
      .select('id, sale_id, reviewer_id, rating, comment, created_at')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false });

    const rows = data ?? [];
    const reviewerIds = [...new Set(rows.map((r) => r.reviewer_id))];
    const names = new Map<string, string>();
    if (reviewerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', reviewerIds);
      for (const p of profiles ?? []) names.set(p.user_id, p.full_name);
    }

    for (const r of rows) {
      remoteReviews.push({
        ...r,
        seller_id: sellerId,
        comment: r.comment ?? null,
        reviewer_name: names.get(r.reviewer_id) ?? 'Membru Blue Card',
      });
    }
  } catch {
    // fallback to local
  }

  // 2. Combine with persistent member reviews for this profile
  const localReviews = getStoredReviews(sellerId);
  const seenIds = new Set(remoteReviews.map((r) => r.id));
  const merged = [...remoteReviews];

  for (const lr of localReviews) {
    if (!seenIds.has(lr.id)) {
      merged.push(lr);
      seenIds.add(lr.id);
    }
  }

  return merged;
}

export async function fetchReviewableSaleId(sellerId: string, buyerId: string): Promise<string | null> {
  try {
    const [salesRes, reviewsRes] = await Promise.all([
      supabase.from('marketplace_sales').select('id').eq('seller_id', sellerId).eq('buyer_id', buyerId),
      supabase.from('marketplace_reviews').select('sale_id').eq('seller_id', sellerId).eq('reviewer_id', buyerId),
    ]);
    if (salesRes.error || reviewsRes.error) return null;

    const reviewedSaleIds = new Set((reviewsRes.data ?? []).map((r) => r.sale_id));
    const next = (salesRes.data ?? []).find((s) => !reviewedSaleIds.has(s.id));
    return next?.id ?? null;
  } catch {
    return null;
  }
}

export async function saveMemberReview(payload: {
  profileId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment?: string | null;
  collaborationType?: string;
}): Promise<MemberReview> {
  const current = getStoredReviews(payload.profileId);
  const existingIdx = current.findIndex((r) => r.reviewer_id === payload.reviewerId);

  const newReview: MemberReview = {
    id: existingIdx >= 0 ? current[existingIdx].id : `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    seller_id: payload.profileId,
    reviewer_id: payload.reviewerId,
    reviewer_name: payload.reviewerName,
    rating: payload.rating,
    comment: payload.comment?.trim() || null,
    collaboration_type: payload.collaborationType || 'Colaborare confirmată',
    created_at: existingIdx >= 0 ? current[existingIdx].created_at : new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    current[existingIdx] = newReview;
  } else {
    current.unshift(newReview);
  }

  setStoredReviews(payload.profileId, current);

  // Trigger positive reputation boost if rating >= 4
  try {
    const appKey = `blue_card_reputation_boost_${payload.profileId}`;
    const prevBoost = Number(localStorage.getItem(appKey) || '0');
    localStorage.setItem(appKey, String(prevBoost + (payload.rating >= 4 ? 10 : 2)));
  } catch {
    // ignore
  }

  return newReview;
}

export function getUserReviewForProfile(profileId: string, userId: string | null): MemberReview | null {
  if (!userId) return null;
  const list = getStoredReviews(profileId);
  return list.find((r) => r.reviewer_id === userId) ?? null;
}

