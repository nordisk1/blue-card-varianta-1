import { supabase } from '@/lib/supabase';
import { fetchAuthors } from '@/lib/feed';
import type { FeedComment } from '@/lib/comments';
import type { FeedPost, FeedPostWithAuthor } from '@/types/feed';

export type ReportReason = 'spam' | 'inappropriate' | 'scam' | 'other';

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: 'Spam',
  inappropriate: 'Conținut nepotrivit',
  scam: 'Înșelătorie',
  other: 'Altceva',
};

export interface ReportTarget {
  kind: 'post' | 'comment';
  id: string;
}

export type CreateReportResult = 'created' | 'duplicate';

export async function createReport(
  target: ReportTarget,
  reporterId: string,
  reason: ReportReason,
  details: string,
): Promise<CreateReportResult> {
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: reporterId,
    post_id: target.kind === 'post' ? target.id : null,
    comment_id: target.kind === 'comment' ? target.id : null,
    reason,
    details: details.trim() || null,
  });
  if (error) {
    if (error.code === '23505') return 'duplicate';
    throw new Error(error.message);
  }
  return 'created';
}

export type ModerationTarget =
  | { kind: 'post'; post: FeedPostWithAuthor }
  | { kind: 'comment'; comment: FeedComment };

export interface ModerationReport {
  id: string;
  reason: ReportReason;
  details: string | null;
  created_at: string;
  reporter_name: string;
  target: ModerationTarget;
}

interface ReportRow {
  id: string;
  reporter_id: string;
  post_id: string | null;
  comment_id: string | null;
  reason: ReportReason;
  details: string | null;
  created_at: string;
}

const MODERATION_LIMIT = 50;

export async function fetchOpenReports(): Promise<ModerationReport[]> {
  const { data, error } = await supabase
    .from('content_reports')
    .select('id, reporter_id, post_id, comment_id, reason, details, created_at')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(MODERATION_LIMIT);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as ReportRow[];
  const postIds = rows.flatMap((r) => (r.post_id ? [r.post_id] : []));
  const commentIds = rows.flatMap((r) => (r.comment_id ? [r.comment_id] : []));

  const [postsRes, commentsRes] = await Promise.all([
    postIds.length
      ? supabase.from('feed_posts').select('id, author_id, category, title, body, photos, created_at').in('id', postIds)
      : Promise.resolve({ data: [], error: null }),
    commentIds.length
      ? supabase.from('feed_comments').select('id, author_id, body, created_at').in('id', commentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (postsRes.error) throw new Error(postsRes.error.message);
  if (commentsRes.error) throw new Error(commentsRes.error.message);

  const posts = (postsRes.data ?? []) as FeedPost[];
  const comments = commentsRes.data ?? [];
  const authorIds = [
    ...rows.map((r) => r.reporter_id),
    ...posts.map((p) => p.author_id),
    ...comments.map((c) => c.author_id),
  ];
  const authors = await fetchAuthors([...new Set(authorIds)]);

  const postById = new Map(posts.map((p) => [p.id, p]));
  const commentById = new Map(comments.map((c) => [c.id, c]));

  const reports: ModerationReport[] = [];
  for (const row of rows) {
    const reporter = authors.get(row.reporter_id);
    const base = {
      id: row.id,
      reason: row.reason,
      details: row.details,
      created_at: row.created_at,
      reporter_name: reporter?.full_name ?? 'Membru Blue Card',
    };

    if (row.post_id) {
      const post = postById.get(row.post_id);
      if (!post) continue;
      const author = authors.get(post.author_id);
      reports.push({
        ...base,
        target: {
          kind: 'post',
          post: {
            ...post,
            author_name: author?.full_name ?? 'Membru Blue Card',
            author_slug: author?.slug ?? null,
            author_company_type: author?.company_type ?? null,
            author_blue_card_active: author?.blue_card_active ?? false,
          },
        },
      });
    } else if (row.comment_id) {
      const comment = commentById.get(row.comment_id);
      if (!comment) continue;
      const author = authors.get(comment.author_id);
      reports.push({
        ...base,
        target: {
          kind: 'comment',
          comment: {
            ...comment,
            author_name: author?.full_name ?? 'Membru Blue Card',
            author_slug: author?.slug ?? null,
          },
        },
      });
    }
  }
  return reports;
}

export async function dismissReport(reportId: string): Promise<void> {
  const { error } = await supabase
    .from('content_reports')
    .update({ status: 'dismissed', resolved_at: new Date().toISOString() })
    .eq('id', reportId);
  if (error) throw new Error(error.message);
}
