import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Store, AlertCircle, LogIn, CreditCard } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useMarketplaceAccess } from '@/lib/use-marketplace-access';
import type { MarketplaceProduct, SellerSummary } from '@/types/marketplace';
import ProductCard from '@/components/marketplace/ProductCard';
import CreateProductModal from '@/components/marketplace/CreateProductModal';
import MarketplaceFilterBar from '@/components/marketplace/MarketplaceFilterBar';
import DemoMarketplaceShowcase from '@/components/marketplace/DemoMarketplaceShowcase';
import { EMPTY_FILTERS, listCities, parsePriceInput, type MarketplaceFilters } from '@/lib/marketplace-filters';
import BrandLogo from '@/components/layout/BrandLogo';
import { requestAccount } from '@/lib/auth-required';

export default function MarketplacePage() {
  const accessState = useMarketplaceAccess();
  const access = accessState.status;
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [sellers, setSellers] = useState<Record<string, SellerSummary>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [creating, setCreating] = useState(false);
  const [filters, setFilters] = useState<MarketplaceFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 30;
  const cities = useMemo(() => listCities(products), [products]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      let query = supabase
        .from('marketplace_products')
        .select('*', { count: 'exact' });
      const minPrice = parsePriceInput(filters.minPrice);
      const maxPrice = parsePriceInput(filters.maxPrice);
      if (minPrice !== null) query = query.gte('price', minPrice);
      if (maxPrice !== null) query = query.lte('price', maxPrice);
      if (filters.city) query = query.eq('city', filters.city);
      if (filters.category) query = query.eq('category', filters.category);
      const { data, count, error } = await query
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (error || !data) {
        setLoadError('Anunțurile nu au putut fi încărcate. Verifică conexiunea Supabase.');
        setLoading(false);
        return;
      }

      const sellerIds = [...new Set(data.map((p) => p.seller_id))];
      const sellerMap: Record<string, SellerSummary> = {};
      if (sellerIds.length > 0) {
        const { data: sellerData } = await supabase
          .from('public_profiles')
          .select('user_id, full_name, slug')
          .in('user_id', sellerIds);
        for (const s of sellerData ?? []) sellerMap[s.user_id] = s as SellerSummary;
      }

      setProducts(data as MarketplaceProduct[]);
      setTotal(count ?? 0);
      setSellers(sellerMap);
    } catch {
      setLoadError('Nu s-a putut stabili conexiunea cu Supabase.');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    setPage(0);
  }, [filters]);

  useEffect(() => {
    if (access === 'allowed' && new URLSearchParams(window.location.search).get('create') === '1') {
      setCreating(true);
      window.history.replaceState({}, '', '/marketplace');
    }
  }, [access]);

  const publishButton = (() => {
    if (access === 'allowed') {
      return (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-gold-500/20 transition-all hover:-translate-y-0.5 hover:bg-gold-400"
        >
          <Plus className="h-4 w-4" />
          {accessState.marketplaceAccess ? 'Publică un anunț' : 'Publică anunțul gratuit'}
        </button>
      );
    }
    if (access === 'checking') {
      return <Loader2 className="h-5 w-5 animate-spin text-slate-400" />;
    }
    if (access === 'denied') {
      return (
        <a
          href="/solicita?plan=marketplace"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-brand-800"
        >
          <CreditCard className="h-4 w-4" />
          Activează publicarea — 20 lei/lună
        </a>
      );
    }
    if (access === 'error') {
      return (
        <div className="max-w-sm text-sm text-red-700">
          <p className="inline-flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Nu am putut verifica permisiunea de publicare.
          </p>
          {accessState.errorMessage && (
            <p className="mt-1 break-words text-xs">
              {accessState.errorMessage}
              {accessState.errorMessage.includes('marketplace_free_listing_claims') &&
                ' Aplică migrarea 20261109002000_allow_one_free_marketplace_listing.sql în Supabase.'}
            </p>
          )}
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => requestAccount('publica un anunț în Marketplace')}
        className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-brand-800 hover:shadow-lg"
      >
        <LogIn className="h-4 w-4" />
        Publică un anunț
      </button>
    );
  })();

  return (
    <div className="min-h-screen bg-fb-bg font-sans text-fb-text-main antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <BrandLogo className="text-slate-900" />
          <a href="/" className="text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800">
            Înapoi la site
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end sm:gap-6">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-brand-700">
              <Store className="h-4 w-4" />
              Marketplace Blue Card • Producători Români
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-[1.2] text-fb-text-main sm:text-4xl">
              Materiale la preț de fabrică & servicii verificate
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-normal text-fb-text-sec sm:text-base">
              Materiale de construcții direct de la producători români, echipamente și servicii asigurate de <strong>elita muncitorilor selectați riguros</strong> și <strong>elita firmelor românești</strong>. Fără adaosuri intermediare.
            </p>
            {accessState.freeListingAvailable && (
              <p className="mt-2 text-sm font-medium text-emerald-700">
                Profilurile active pot publica gratuit un anunț; publicările următoare necesită abonament.
              </p>
            )}
            <a
              href="/exemple-profile"
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-900"
            >
              Vezi profile și anunțuri demonstrative
            </a>
          </div>
          <div className="flex min-h-[48px] w-full items-center sm:w-auto">{publishButton}</div>
        </div>

        <DemoMarketplaceShowcase />

        <div className="mt-10">
          {loading && (
            <div className="flex items-center justify-center gap-3 rounded-lg bg-fb-card p-12 text-[15px] text-fb-text-sec shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
              Se încarcă anunțurile...
            </div>
          )}

          {!loading && loadError && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {!loading && !loadError && products.length === 0 && total === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Store className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-600">Nu există încă anunțuri publicate.</p>
            </div>
          )}

          {!loading && !loadError && (products.length > 0 || filters !== EMPTY_FILTERS) && (
            <div className="space-y-8">
              <MarketplaceFilterBar
                filters={filters}
                cities={cities}
                resultCount={total}
                totalCount={total}
                onChange={setFilters}
              />
              {products.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <p className="text-sm text-slate-600">Niciun anunț nu corespunde filtrelor selectate.</p>
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="mt-4 text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Resetează filtrele
                  </button>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      seller={sellers[product.seller_id]}
                    />
                  ))}
                </div>
              )}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(0, value - 1))}
                  disabled={page === 0 || loading}
                  className="rounded-md bg-fb-button-secondary px-4 py-2 font-semibold text-fb-text-main disabled:opacity-50"
                >
                  Înapoi
                </button>
                <span className="text-sm text-fb-text-sec">
                  Pagina {page + 1} din {Math.max(1, Math.ceil(total / PAGE_SIZE))}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => value + 1)}
                  disabled={(page + 1) * PAGE_SIZE >= total || loading}
                  className="rounded-md bg-fb-button-secondary px-4 py-2 font-semibold text-fb-text-main disabled:opacity-50"
                >
                  Următoarea
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {creating && (
        <CreateProductModal
          listingType={accessState.accountCategory === 'company' ? 'company_showcase' : 'individual_sale'}
          isFreeListing={!accessState.marketplaceAccess}
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            void loadProducts();
            accessState.refresh();
          }}
        />
      )}
    </div>
  );
}
