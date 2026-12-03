import { supabase } from '@/lib/supabase';
import { fetchAuthors } from '@/lib/feed';
import { requestEngagementEmail } from '@/lib/notifications';
import type { LikeKind } from '@/lib/likes';

export interface CommentTarget {
  kind: LikeKind;
  id: string;
}

export interface FeedComment {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  author_name: string;
  author_slug: string | null;
}

const TARGET_COLUMN: Record<LikeKind, 'post_id' | 'product_id'> = {
  post: 'post_id',
  product: 'product_id',
};

export async function fetchComments(target: CommentTarget): Promise<FeedComment[]> {
  const { data, error } = await supabase
    .from('feed_comments')
    .select('id, author_id, body, created_at')
    .eq(TARGET_COLUMN[target.kind], target.id)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);

  const rows = data ?? [];
  const authors = await fetchAuthors([...new Set(rows.map((row) => row.author_id))]);
  return rows.map((row) => {
    const author = authors.get(row.author_id);
    return {
      ...row,
      author_name: author?.full_name ?? 'Membru Blue Card',
      author_slug: author?.slug ?? null,
    };
  });
}

export async function addComment(target: CommentTarget, userId: string, body: string): Promise<void> {
  const { error } = await supabase
    .from('feed_comments')
    .insert({ [TARGET_COLUMN[target.kind]]: target.id, author_id: userId, body });
  if (error) throw new Error(error.message);
  void requestEngagementEmail({ kind: target.kind, id: target.id }, 'comment');
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase.from('feed_comments').delete().eq('id', commentId);
  if (error) throw new Error(error.message);
}
