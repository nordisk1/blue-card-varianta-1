import { supabase } from '@/lib/supabase';
import { fetchAuthors } from '@/lib/feed';

export type NotificationKind = 'post_like' | 'post_comment' | 'product_like' | 'product_comment';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  post_id: string | null;
  product_id: string | null;
  read_at: string | null;
  created_at: string;
  actor_name: string;
  actor_slug: string | null;
}

const NOTIFICATION_LIMIT = 30;

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, kind, actor_id, post_id, product_id, read_at, created_at')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(NOTIFICATION_LIMIT);
  if (error) throw new Error(error.message);

  const rows = data ?? [];
  const authors = await fetchAuthors([...new Set(rows.map((row) => row.actor_id))]);
  return rows.map((row) => {
    const actor = authors.get(row.actor_id);
    return {
      id: row.id,
      kind: row.kind as NotificationKind,
      post_id: row.post_id,
      product_id: row.product_id,
      read_at: row.read_at,
      created_at: row.created_at,
      actor_name: actor?.full_name ?? 'Membru Blue Card',
      actor_slug: actor?.slug ?? null,
    };
  });
}

export async function markNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', userId)
    .is('read_at', null);
  if (error) throw new Error(error.message);
}

export async function requestEngagementEmail(
  target: { kind: 'post' | 'product'; id: string },
  event: 'like' | 'comment',
): Promise<void> {
  try {
    await supabase.functions.invoke('notify-engagement', {
      body: { targetKind: target.kind, targetId: target.id, event },
    });
  } catch {
    // The in-app notification is already stored, so a failed email must not affect the action.
  }
}
