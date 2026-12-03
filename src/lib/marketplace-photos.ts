import { supabase } from '@/lib/supabase';

const BUCKET = 'marketplace-photos';
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export function listingPhotoUrl(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export function validatePhotoFile(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'Fișierul trebuie să fie o imagine.';
  if (file.size > MAX_PHOTO_BYTES) return 'Fiecare poză poate avea maximum 8 MB.';
  return null;
}

export async function uploadListingPhoto(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
  });
  if (error) throw new Error(error.message);
  return path;
}

export async function removeListingPhotos(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await supabase.storage.from(BUCKET).remove(paths);
}
