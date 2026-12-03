import { useParams } from 'react-router-dom';
import PublicProfilePage from '@/components/profile/PublicProfilePage';

export default function PublicProfile() {
  const { username } = useParams<{ username: string }>();
  return <PublicProfilePage slug={username || ''} />;
}
