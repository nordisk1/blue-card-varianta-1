import { supabase } from '@/lib/supabase';

const BUCKET = 'profile-avatars';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Poza trebuie să fie în format JPG, PNG sau WebP.';
  if (file.size > MAX_AVATAR_BYTES) return 'Poza de profil poate avea maximum 2 MB.';
  return null;
}

export async function uploadProfileAvatar(userId: string, file: File): Promise<string> {
  const path = `${userId}/avatar`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: true,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}
