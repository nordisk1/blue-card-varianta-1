import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/use-auth';
import { supabase } from '@/lib/supabase';

export type MarketplaceAccess = 'guest' | 'checking' | 'allowed' | 'denied' | 'error';
export type MarketplaceAccountCategory = 'individual' | 'company';

export interface MarketplaceAccessState {
  status: MarketplaceAccess;
  accountCategory: MarketplaceAccountCategory | null;
  marketplaceAccess: boolean;
  freeListingAvailable: boolean;
  errorMessage?: string;
  refresh: () => void;
}

export function useMarketplaceAccess(): MarketplaceAccessState {
  const { user, loading } = useAuth();
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [access, setAccess] = useState<MarketplaceAccessState>({
    status: 'checking',
    accountCategory: null,
    marketplaceAccess: false,
    freeListingAvailable: false,
    refresh: () => setRefreshVersion((version) => version + 1),
  });

  useEffect(() => {
    if (loading) {
      setAccess((current) => ({
        ...current,
        status: 'checking',
        accountCategory: null,
        marketplaceAccess: false,
        freeListingAvailable: false,
        errorMessage: undefined,
      }));
      return;
    }
    if (!user) {
      setAccess((current) => ({
        ...current,
        status: 'guest',
        accountCategory: null,
        marketplaceAccess: false,
        freeListingAvailable: false,
        errorMessage: undefined,
      }));
      return;
    }

    let cancelled = false;
    setAccess((current) => ({
      ...current,
      status: 'checking',
      accountCategory: null,
      marketplaceAccess: false,
      freeListingAvailable: false,
      errorMessage: undefined,
    }));
    const checkAccess = async () => {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('account_category, account_status, marketplace_access')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profileError) {
        if (!cancelled) {
          setAccess((current) => ({
            ...current,
            status: 'error',
            accountCategory: null,
            marketplaceAccess: false,
            freeListingAvailable: false,
            errorMessage: profileError.message,
          }));
        }
        return;
      }
      if (!profile || profile.account_status !== 'active') {
        if (!cancelled) {
          setAccess((current) => ({
            ...current,
            status: 'denied',
            accountCategory: profile?.account_category === 'company' ? 'company' : 'individual',
            marketplaceAccess: false,
            freeListingAvailable: false,
            errorMessage: undefined,
          }));
        }
        return;
      }

      const accountCategory: MarketplaceAccountCategory =
        profile.account_category === 'company' ? 'company' : 'individual';
      const { data: freeListingClaim, error: claimError } = await supabase
        .from('marketplace_free_listing_claims')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (claimError) {
        if (!cancelled) {
          setAccess((current) => ({
            ...current,
            status: 'error',
            accountCategory,
            marketplaceAccess: false,
            freeListingAvailable: false,
            errorMessage: claimError.message,
          }));
        }
        return;
      }

      const marketplaceAccess = profile.marketplace_access === true;
      const freeListingAvailable = !marketplaceAccess && !freeListingClaim;
      if (!cancelled) {
        setAccess({
          status: marketplaceAccess || freeListingAvailable ? 'allowed' : 'denied',
          accountCategory,
          marketplaceAccess,
          freeListingAvailable,
          errorMessage: undefined,
          refresh: () => setRefreshVersion((version) => version + 1),
        });
      }
    };

    void checkAccess().catch((err: unknown) => {
      if (!cancelled) {
        setAccess((current) => ({
          ...current,
          status: 'error',
          accountCategory: null,
          marketplaceAccess: false,
          freeListingAvailable: false,
          errorMessage: err instanceof Error ? err.message : 'Eroare necunoscută la verificarea accesului.',
        }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user, loading, refreshVersion]);

  return access;
}
