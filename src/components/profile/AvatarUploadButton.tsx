import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { uploadProfileAvatar, validateAvatarFile } from '@/lib/profile-avatar';
import FormError from '@/components/admin/FormError';

interface AvatarUploadButtonProps {
  userId: string;
  variant: 'light' | 'dark';
  onUploaded: (avatarUrl: string) => void;
  buttonLabel?: string;
}

const variantClass = {
  light: 'border-slate-300 text-slate-800 hover:border-brand-700 hover:text-brand-700',
  dark: 'border-white/30 text-white hover:bg-white/10',
};

export default function AvatarUploadButton({ userId, variant, onUploaded, buttonLabel }: AvatarUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setError('');
    try {
      const avatarUrl = await uploadProfileAvatar(userId, file);
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('user_id', userId)
        .select('user_id');
      if (updateError) throw new Error(updateError.message);
      if (!data || data.length === 0) throw new Error('Profilul nu a fost actualizat.');
      onUploaded(avatarUrl);
    } catch {
      setError('Poza nu a putut fi încărcată. Încearcă din nou.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${variantClass[variant]}`}
      >
        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        {uploading ? 'Se încarcă...' : buttonLabel ?? 'Schimbă poza de profil'}
      </button>
      {error && <FormError message={error} />}
    </div>
  );
}
