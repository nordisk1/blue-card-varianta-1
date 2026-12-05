import { supabase } from '@/lib/supabase';
import { removeFeedPhotos } from '@/lib/feed-photos';
import type { MarketplaceProduct, SellerSummary } from '@/types/marketplace';
import type { FeedCategory, FeedFilter, FeedItem, FeedPost, FeedPostWithAuthor } from '@/types/feed';

const FEED_LIMIT = 60;

export async function fetchAuthors(userIds: string[]): Promise<Map<string, SellerSummary>> {
  const authors = new Map<string, SellerSummary>();
  if (userIds.length === 0) return authors;
  const { data, error } = await supabase
    .from('public_profiles')
    .select('user_id, full_name, slug, company_type, blue_card_active')
    .in('user_id', userIds);
  if (error) throw new Error(error.message);
  for (const p of data ?? []) authors.set(p.user_id, p as SellerSummary);
  return authors;
}

export async function fetchFeedPosts(
  category: FeedCategory | null,
  limit = FEED_LIMIT,
  countryCode?: string,
): Promise<FeedPostWithAuthor[]> {
  let query = supabase
    .from('feed_posts')
    .select('id, author_id, category, title, body, photos, portfolio_work_id, country_code, source_language, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (category) query = query.eq('category', category);
  if (countryCode) query = query.eq('country_code', countryCode);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as FeedPost[];
  const authors = await fetchAuthors([...new Set(rows.map((r) => r.author_id))]);
  return rows.map((post) => {
    const author = authors.get(post.author_id);
    return {
      ...post,
      author_name: author?.full_name ?? 'Membru Blue Card',
      author_slug: author?.slug ?? null,
      author_company_type: author?.company_type ?? null,
      author_blue_card_active: author?.blue_card_active ?? false,
    };
  });
}

export async function fetchMarketProducts(limit = FEED_LIMIT, countryCode?: string): Promise<{
  products: MarketplaceProduct[];
  sellers: Map<string, SellerSummary>;
}> {
  let query = supabase
    .from('marketplace_products')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (countryCode) query = query.eq('country_code', countryCode);
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const products = (data ?? []) as MarketplaceProduct[];
  const sellers = await fetchAuthors([...new Set(products.map((p) => p.seller_id))]);
  return { products, sellers };
}

export function buildFeedItems(
  posts: FeedPostWithAuthor[],
  products: MarketplaceProduct[],
  sellers: Map<string, SellerSummary>,
  filter: FeedFilter,
): FeedItem[] {
  const postItems: FeedItem[] =
    filter === 'market'
      ? []
      : posts
          .filter((post) => filter === 'all' || post.category === filter)
          .map((post) => ({ kind: 'post', key: `post-${post.id}`, created_at: post.created_at, post }));

  const marketItems: FeedItem[] =
    filter === 'all' || filter === 'market'
      ? products.map((product) => ({
          kind: 'market',
          key: `market-${product.id}`,
          created_at: product.created_at,
          product,
          seller: sellers.get(product.seller_id),
        }))
      : [];

  return [...postItems, ...marketItems].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

const PROMOTED_FEED_SHARE = 0.1;
const BLUE_CARD_FEED_SHARE = 0.5;

function isCourseProviderPost(item: FeedItem): boolean {
  return item.kind === 'post'
    && !item.post.author_blue_card_active
    && item.post.category === 'course'
    && item.post.author_company_type === 'course_provider';
}

function isBlueCardContent(item: FeedItem): boolean {
  return item.kind === 'post'
    ? item.post.author_blue_card_active
    : item.seller?.blue_card_active === true;
}

function shuffleItems(items: FeedItem[], random: () => number): FeedItem[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function interleavePromotedFeedItems(
  items: FeedItem[],
  seed = Math.random(),
): FeedItem[] {
  let randomState = Math.floor(seed * 0x100000000) >>> 0;
  const random = () => {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return randomState / 0x100000000;
  };
  const blueCardPosts = shuffleItems(items.filter(isBlueCardContent), random);
  const coursePosts = shuffleItems(items.filter(isCourseProviderPost), random);
  const marketPosts = shuffleItems(
    items.filter((item) => item.kind === 'market' && !isBlueCardContent(item)),
    random,
  );
  const regularPosts = items
    .filter((item) => !isBlueCardContent(item) && !isCourseProviderPost(item) && item.kind !== 'market')
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const queues = {
    blueCard: blueCardPosts,
    regular: regularPosts,
    courses: coursePosts,
    market: marketPosts,
  };
  const positions = { blueCard: 0, regular: 0, courses: 0, market: 0 };
  const result: FeedItem[] = [];
  let blueCardCount = 0;
  let courseCount = 0;
  let marketCount = 0;

  while (
    positions.blueCard < queues.blueCard.length ||
    positions.regular < queues.regular.length ||
    positions.courses < queues.courses.length ||
    positions.market < queues.market.length
  ) {
    const nextPosition = result.length + 1;
    const maxBlueCardItems = Math.floor(nextPosition * BLUE_CARD_FEED_SHARE);
    const maxPromotedItems = Math.floor(nextPosition * PROMOTED_FEED_SHARE);
    const eligible: (keyof typeof queues)[] = [];

    if (positions.blueCard < queues.blueCard.length && blueCardCount < maxBlueCardItems) {
      eligible.push('blueCard');
    }
    if (positions.regular < queues.regular.length) eligible.push('regular');
    if (positions.courses < queues.courses.length && courseCount < maxPromotedItems) {
      eligible.push('courses');
    }
    if (positions.market < queues.market.length && marketCount < maxPromotedItems) {
      eligible.push('market');
    }
    if (eligible.length === 0) break;

    const selected = eligible[Math.floor(random() * eligible.length)];
    result.push(queues[selected][positions[selected]]);
    positions[selected] += 1;
    if (selected === 'blueCard') blueCardCount += 1;
    if (selected === 'courses') courseCount += 1;
    if (selected === 'market') marketCount += 1;
  }

  return result;
}

export interface NewFeedPost {
  authorId: string;
  category: FeedCategory;
  title: string;
  body: string;
  photos: string[];
  privacyPublicationAcknowledgedAt?: string;
}

export async function createFeedPost(post: NewFeedPost): Promise<void> {
  const { error } = await supabase.from('feed_posts').insert({
    author_id: post.authorId,
    category: post.category,
    title: post.title,
    body: post.body,
    photos: post.photos,
    privacy_publication_acknowledged_at:
      post.privacyPublicationAcknowledgedAt ?? null,
  });
  if (error) throw error;
}

export async function deleteFeedPost(post: FeedPost): Promise<void> {
  const { error } = await supabase.from('feed_posts').delete().eq('id', post.id);
  if (error) throw new Error(error.message);
  if (!post.portfolio_work_id) await removeFeedPhotos(post.photos);
}
