import { UserRound } from 'lucide-react';

interface ProfileAvatarProps {
  avatarUrl: string | null;
  name: string;
  size: 'md' | 'lg';
}

const sizeClass = {
  md: 'h-20 w-20 rounded-2xl',
  lg: 'h-16 w-16 rounded-2xl',
};

export default function ProfileAvatar({ avatarUrl, name, size }: ProfileAvatarProps) {
  const frame = `${sizeClass[size]} flex-shrink-0 overflow-hidden ring-2 ring-white/20`;

  if (avatarUrl) {
    return <img src={avatarUrl} alt={`Poza de profil: ${name}`} className={`${frame} object-cover`} />;
  }

  return (
    <span className={`${frame} flex items-center justify-center bg-slate-100`}>
      <UserRound className="h-1/2 w-1/2 text-slate-400" />
    </span>
  );
}
