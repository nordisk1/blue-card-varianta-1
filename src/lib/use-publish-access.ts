import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';
import type { FeedCategory } from '@/types/feed';

export type PublishAccess = 'guest' | 'checking' | 'allowed' | 'denied' | 'error';

export function usePublishAccess(category: FeedCategory | null = null): PublishAccess {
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

    setAccess('checking');
    let cancelled = false;
    Promise.all([
      supabase.from('blue_card_members').select('user_id').eq('user_id', user.id).maybeSingle(),
      supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle(),
      supabase
        .from('profiles')
        .select('account_category, company_type, account_status')
        .eq('user_id', user.id)
        .maybeSingle(),
    ])
      .then(([membership, admin, profile]) => {
        if (cancelled) return;
        if (membership.error || admin.error || profile.error) {
          setAccess('error');
          return;
        }
        const accountCanPublish =
          profile.data?.account_status === 'active';
        const courseProviderCanPublish =
          category === 'course' &&
          profile.data?.account_category === 'company' &&
          profile.data.company_type === 'course_provider' &&
          accountCanPublish;
        setAccess(membership.data || admin.data || accountCanPublish || courseProviderCanPublish ? 'allowed' : 'denied');
      })
      .catch(() => {
        if (!cancelled) setAccess('error');
      });

    return () => {
      cancelled = true;
    };
  }, [user, loading, category]);

  return access;
}
