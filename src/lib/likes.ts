import { supabase } from '@/lib/supabase';
import { requestEngagementEmail } from '@/lib/notifications';

export type LikeKind = 'post' | 'product';

export interface LikeTarget {
  kind: LikeKind;
  id: string;
  authorId: string;
}

export interface LikeState {
  count: number;
  liked: boolean;
}

export interface Engagement {
  posts: Map<string, LikeState>;
  products: Map<string, LikeState>;
  appreciation: Map<string, number>;
}

export const EMPTY_ENGAGEMENT: Engagement = {
  posts: new Map(),
  products: new Map(),
  appreciation: new Map(),
};

const LIKE_SOURCES = {
  post: { table: 'feed_post_likes', idColumn: 'post_id', countView: 'feed_post_like_counts' },
  product: {
    table: 'marketplace_product_likes',
    idColumn: 'product_id',
    countView: 'marketplace_product_like_counts',
  },
} as const;

async function fetchCounts(kind: LikeKind, ids: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (ids.length === 0) return counts;
  const source = LIKE_SOURCES[kind];
  const { data, error } = await supabase
    .from(source.countView)
    .select(`${source.idColumn}, likes`)
    .in(source.idColumn, ids);
  if (error) throw new Error(error.message);
  for (const row of (data ?? []) as unknown as Record<string, string | number>[]) {
    counts.set(String(row[source.idColumn]), Number(row.likes));
  }
  return counts;
}

async function fetchLikedIds(kind: LikeKind, ids: string[], userId: string): Promise<Set<string>> {
  const liked = new Set<string>();
  if (ids.length === 0) return liked;
  const source = LIKE_SOURCES[kind];
  const { data, error } = await supabase
    .from(source.table)
    .select(source.idColumn)
    .eq('user_id', userId)
    .in(source.idColumn, ids);
  if (error) throw new Error(error.message);
  for (const row of (data ?? []) as unknown as Record<string, string>[]) {
    liked.add(row[source.idColumn]);
  }
  return liked;
}

async function fetchAppreciation(authorIds: string[]): Promise<Map<string, number>> {
  const totals = new Map<string, number>();
  if (authorIds.length === 0) return totals;
  const { data, error } = await supabase
    .from('member_appreciation')
    .select('user_id, total')
    .in('user_id', authorIds);
  if (error) throw new Error(error.message);
  for (const row of data ?? []) totals.set(row.user_id, Number(row.total));
  return totals;
}

export interface ProfileLikeState {
  count: number;
  liked: boolean;
}

export function fetchProfileLikeState(profileUserId: string, currentUserId: string | null): ProfileLikeState {
  if (typeof window === 'undefined') return { count: 0, liked: false };
  try {
    const raw = localStorage.getItem(`blue_card_profile_likes_${profileUserId}`);
    const voters: string[] = raw ? JSON.parse(raw) : [];
    return {
      count: voters.length,
      liked: currentUserId ? voters.includes(currentUserId) : false,
    };
  } catch {
    return { count: 0, liked: false };
  }
}

export function toggleProfileLike(profileUserId: string, currentUserId: string): ProfileLikeState {
  if (typeof window === 'undefined') return { count: 0, liked: false };
  try {
    const key = `blue_card_profile_likes_${profileUserId}`;
    const raw = localStorage.getItem(key);
    let voters: string[] = raw ? JSON.parse(raw) : [];
    const alreadyLiked = voters.includes(currentUserId);
    if (alreadyLiked) {
      voters = voters.filter((id) => id !== currentUserId);
    } else {
      voters.push(currentUserId);
    }
    localStorage.setItem(key, JSON.stringify(voters));
    return {
      count: voters.length,
      liked: !alreadyLiked,
    };
  } catch {
    return { count: 0, liked: false };
  }
}

export async function fetchMemberAppreciation(userId: string): Promise<number> {
  let base = 0;
  try {
    const totals = await fetchAppreciation([userId]);
    base = totals.get(userId) ?? 0;
  } catch {
    base = 0;
  }

  // Include direct profile likes and positive reviews boost
  if (typeof window !== 'undefined') {
    try {
      const rawLikes = localStorage.getItem(`blue_card_profile_likes_${userId}`);
      const voters: string[] = rawLikes ? JSON.parse(rawLikes) : [];
      const rawBoost = localStorage.getItem(`blue_card_reputation_boost_${userId}`);
      const boost = Number(rawBoost || '0');
      return base + voters.length + boost;
    } catch {
      return base;
    }
  }

  return base;
}

function toLikeStates(ids: string[], counts: Map<string, number>, liked: Set<string>): Map<string, LikeState> {
  return new Map(
    ids.map((id) => [id, { count: counts.get(id) ?? 0, liked: liked.has(id) }] as const),
  );
}

export async function fetchEngagement(
  postIds: string[],
  productIds: string[],
  authorIds: string[],
  userId: string | null,
): Promise<Engagement> {
  const [postCounts, productCounts, postLiked, productLiked, appreciation] = await Promise.all([
    fetchCounts('post', postIds),
    fetchCounts('product', productIds),
    userId ? fetchLikedIds('post', postIds, userId) : Promise.resolve(new Set<string>()),
    userId ? fetchLikedIds('product', productIds, userId) : Promise.resolve(new Set<string>()),
    fetchAppreciation([...new Set(authorIds)]),
  ]);

  return {
    posts: toLikeStates(postIds, postCounts, postLiked),
    products: toLikeStates(productIds, productCounts, productLiked),
    appreciation,
  };
}

export async function setLiked(target: LikeTarget, liked: boolean, userId: string): Promise<void> {
  const source = LIKE_SOURCES[target.kind];
  if (liked) {
    const { error } = await supabase
      .from(source.table)
      .insert({ [source.idColumn]: target.id, user_id: userId });
    if (error) throw new Error(error.message);
    void requestEngagementEmail({ kind: target.kind, id: target.id }, 'like');
    return;
  }
  const { error } = await supabase
    .from(source.table)
    .delete()
    .eq(source.idColumn, target.id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export function applyLikeChange(engagement: Engagement, target: LikeTarget, liked: boolean): Engagement {
  const map = target.kind === 'post' ? engagement.posts : engagement.products;
  const current = map.get(target.id) ?? { count: 0, liked: false };
  if (current.liked === liked) return engagement;

  const delta = liked ? 1 : -1;
  const nextMap = new Map(map);
  nextMap.set(target.id, { count: Math.max(0, current.count + delta), liked });

  const appreciation = new Map(engagement.appreciation);
  appreciation.set(target.authorId, Math.max(0, (appreciation.get(target.authorId) ?? 0) + delta));

  return {
    posts: target.kind === 'post' ? nextMap : engagement.posts,
    products: target.kind === 'product' ? nextMap : engagement.products,
    appreciation,
  };
}
