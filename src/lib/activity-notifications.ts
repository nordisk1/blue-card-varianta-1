import { supabase } from '@/lib/supabase';

export const ACTIVITY_NOTIFICATIONS_KEY = 'bluecard.activity-notifications.v1';
export const ACTIVITY_NOTIFICATIONS_EVENT = 'bluecard:activity-notifications-updated';
export const ACTIVITY_LAST_SEEN_KEY = 'bluecard.activity-last-seen.v1';

export type ActivityKind = 'member' | 'question' | 'post' | 'listing' | 'article';

export interface PublicActivity {
  id: string;
  kind: ActivityKind;
  title: string;
  message: string;
  href: string;
  created_at: string;
  author_id: string | null;
}

type BadgeNavigator = Navigator & Partial<Pick<
  Navigator,
  'setAppBadge' | 'clearAppBadge'
>>;

export function activityNotificationsEnabled() {
  return localStorage.getItem(ACTIVITY_NOTIFICATIONS_KEY) === 'enabled';
}

export function notifyActivityPreferenceChanged() {
  window.dispatchEvent(new Event(ACTIVITY_NOTIFICATIONS_EVENT));
}

export function getLastSeenActivityTime() {
  const value = localStorage.getItem(ACTIVITY_LAST_SEEN_KEY);
  const timestamp = value ? Date.parse(value) : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export function markActivitySeen() {
  localStorage.setItem(ACTIVITY_LAST_SEEN_KEY, new Date().toISOString());
  void (navigator as BadgeNavigator).clearAppBadge?.();
}

export async function updateActivityBadge(count: number) {
  const badgeNavigator = navigator as BadgeNavigator;
  try {
    if (count > 0) {
      await badgeNavigator.setAppBadge?.(count);
    } else {
      await badgeNavigator.clearAppBadge?.();
    }
  } catch {
    // The Badging API is optional and can be blocked by the browser.
  }
}

export async function fetchPublicActivity(currentUserId: string | null) {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [members, questions, posts, listings, articles] = await Promise.all([
    supabase
      .from('public_profiles')
      .select('user_id, full_name, slug, blue_card_since, created_at')
      .eq('blue_card_active', true)
      .not('slug', 'is', null)
      .not('blue_card_since', 'is', null)
      .gte('blue_card_since', since)
      .order('blue_card_since', { ascending: false })
      .limit(8),
    supabase
      .from('community_questions')
      .select('id, author_id, title, created_at')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('feed_posts')
      .select('id, author_id, title, created_at')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('marketplace_products')
      .select('id, seller_id, title, created_at')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('magazine_articles')
      .select('id, slug, title, created_at')
      .eq('status', 'approved')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const errors = [
    members.error,
    questions.error,
    posts.error,
    listings.error,
    articles.error,
  ].filter(Boolean);
  if (errors.length > 0) {
    throw new Error('Activitatea comunității nu a putut fi încărcată.');
  }

  const activity: PublicActivity[] = [
    ...(members.data ?? []).map((member) => ({
      id: `member-${member.user_id}`,
      kind: 'member' as const,
      title: 'Membru Blue Card nou',
      message: `${member.full_name} a intrat în comunitate.`,
      href: `/profil/${member.slug}`,
      created_at: member.blue_card_since ?? member.created_at,
      author_id: member.user_id,
    })),
    ...(questions.data ?? []).map((question) => ({
      id: `question-${question.id}`,
      kind: 'question' as const,
      title: 'Întrebare nouă',
      message: question.title,
      href: `/comunitate/intrebari/${question.id}`,
      created_at: question.created_at,
      author_id: question.author_id,
    })),
    ...(posts.data ?? []).map((post) => ({
      id: `post-${post.id}`,
      kind: 'post' as const,
      title: 'Postare nouă',
      message: post.title,
      href: `/feed/${post.id}`,
      created_at: post.created_at,
      author_id: post.author_id,
    })),
    ...(listings.data ?? []).map((listing) => ({
      id: `listing-${listing.id}`,
      kind: 'listing' as const,
      title: 'Anunț nou în Marketplace',
      message: listing.title,
      href: `/marketplace/${listing.id}`,
      created_at: listing.created_at,
      author_id: listing.seller_id,
    })),
    ...(articles.data ?? [])
      .filter((article) => Boolean(article.slug))
      .map((article) => ({
      id: `article-${article.id}`,
      kind: 'article' as const,
      title: 'Articol nou în Revistă',
      message: article.title,
      href: `/revista/${article.slug}`,
      created_at: article.created_at,
      author_id: null,
      })),
  ];

  return activity
    .filter((item) => !currentUserId || item.author_id !== currentUserId)
    .sort(
      (first, second) =>
        Date.parse(second.created_at) - Date.parse(first.created_at),
    )
    .slice(0, 16);
}

export async function showSystemActivityNotification(activity: PublicActivity) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const registration = await navigator.serviceWorker?.getRegistration();
  const options: NotificationOptions = {
    body: activity.message,
    icon: '/blue-card-icon.svg',
    badge: '/blue-card-icon.svg',
    data: { url: activity.href },
    tag: activity.id,
  };
  if (registration) {
    await registration.showNotification(activity.title, options);
  } else {
    new Notification(activity.title, options);
  }
}
