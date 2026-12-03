import { supabase } from '@/lib/supabase';

const BUCKET = 'feed-photos';

export function feedPhotoUrl(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function uploadFeedPhoto(userId: string, file: File): Promise<string> {
  const ext = file.type === 'video/mp4'
    ? 'mp4'
    : file.type === 'video/webm'
      ? 'webm'
      : file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
  });
  if (error) throw new Error(error.message);
  return path;
}

export async function removeFeedPhotos(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await supabase.storage.from(BUCKET).remove(paths);
}
