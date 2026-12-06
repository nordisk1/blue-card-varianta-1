import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/use-auth';

export type PublishAccess = 'guest' | 'checking' | 'allowed' | 'denied' | 'error';

export function usePublishAccess(): PublishAccess {
  const { user, loading } = useAuth();
  const [access, setAccess] = useState<PublishAccess>('checking');

  useEffect(() => {
    if (loading) {
      setAccess('checking');
      return;
    }
    if (!user) {
      setAccess('guest');
      return;
    }

    setAccess('allowed');
  }, [user, loading]);

  return access;
}
