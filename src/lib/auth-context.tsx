import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/types/profile';
import { AuthContext } from '@/lib/auth-context-value';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      return hash.includes('type=recovery') || search.includes('type=recovery');
    }
    return false;
  });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const syncSession = async () => {
      try {
        if (typeof window !== 'undefined') {
          const searchParams = new URLSearchParams(window.location.search);
          const code = searchParams.get('code');
          if (code) {
            const { data } = await supabase.auth.exchangeCodeForSession(code);
            if (isMounted && data?.session) {
              setSession(data.session);
            }
          }
        }

        const { data } = await supabase.auth.getSession();
        if (isMounted) {
          setSession(data?.session ?? null);
        }
      } catch (err) {
        console.warn('Nu s-a putut încărca sesiunea Supabase:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void syncSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(next);
      if (!next) {
        setProfile(null);
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (cancelled) return;

        if (error) {
          console.warn('Nu s-a putut încărca profilul:', error.message);
          setProfile(null);
          return;
        }

        if (data) {
          setProfile(data as Profile);
          return;
        }

        // If no profile row yet, restore from user metadata or localStorage
        let pendingPayload: Record<string, unknown> | null = null;
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem('blue_card_pending_profile');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed?.email === session.user.email && parsed?.payload) {
                pendingPayload = parsed.payload;
              }
            }
          } catch {
            // storage error
          }
        }

        if (!pendingPayload && session.user.user_metadata?.full_name) {
          pendingPayload = Object.fromEntries(
            Object.entries(session.user.user_metadata).filter(
              ([key]) => key !== 'privacy_policy_version' && key !== 'profile_promotion_version',
            ),
          );
        }

        if (pendingPayload) {
          const toInsert = {
            ...pendingPayload,
            user_id: session.user.id,
            profile_completed: true,
          };
          const { data: inserted, error: insertError } = await supabase
            .from('profiles')
            .upsert(toInsert)
            .select('*')
            .maybeSingle();

          if (!cancelled) {
            if (insertError || !inserted) {
              console.warn('Nu s-a putut crea profilul:', insertError?.message ?? 'Nu a fost returnat profilul salvat.');
              setProfile(null);
              return;
            }
            setProfile(inserted as Profile);
            try {
              localStorage.removeItem('blue_card_pending_profile');
            } catch {
              // ignore
            }
          }
        } else if (!cancelled) {
          setProfile(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.warn('Nu s-a putut încărca profilul:', err);
          setProfile(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const signOut = async (scope: 'global' | 'local' | 'others' = 'global') => {
    await supabase.auth.signOut({ scope });
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (error) {
      console.warn('Nu s-a putut reîmprospăta profilul:', error.message);
      return;
    }
    if (data) setProfile(data as Profile);
  }, [session?.user]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        isPasswordRecovery,
        setIsPasswordRecovery,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
