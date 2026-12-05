import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowUp, Loader2, MessageSquarePlus, Newspaper, LogIn } from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import { usePublishAccess } from '@/lib/use-publish-access';
import { useMarketplaceAccess } from '@/lib/use-marketplace-access';
import {
  buildFeedItems,
  deleteFeedPost,
  fetchFeedPosts,
  fetchMarketProducts,
  interleavePromotedFeedItems,
} from '@/lib/feed';
import { EMPTY_ENGAGEMENT, applyLikeChange, fetchEngagement, setLiked, type Engagement, type LikeTarget } from '@/lib/likes';
import { type FeedFilter, type FeedItem, type FeedPostWithAuthor } from '@/types/feed';
import type { MarketplaceProduct, SellerSummary } from '@/types/marketplace';
import BrandLogo from '@/components/layout/BrandLogo';
import FeedCard from '@/components/feed/FeedCard';
import DemoFeedPosts from '@/components/feed/DemoFeedPosts';
import { BlueCardHighlightsSidebar, FeedNavigationSidebar } from '@/components/feed/FeedSidebars';
import CreatePostModal from '@/components/feed/CreatePostModal';
import CreateProductModal from '@/components/marketplace/CreateProductModal';
import CommentsModal from '@/components/feed/CommentsModal';
import type { CommentTarget } from '@/lib/comments';
import { requestAccount } from '@/lib/auth-required';
import { useTranslation } from 'react-i18next';
import { countries, getViewingCountry, type CountryCode } from '@/lib/country';
import { translateContent } from '@/lib/content-translation';

const FILTERS: { value: FeedFilter; label: string; membersOnly?: boolean }[] = [
  { value: 'all', label: 'Toate' },
  { value: 'market', label: 'Marketplace' },
  { value: 'company', label: 'Firme' },
  { value: 'job', label: 'Locuri de muncă' },
  { value: 'course', label: 'Cursuri' },
  { value: 'completed_work', label: 'Lucrări efectuate' },
  { value: 'liked', label: 'Apreciate de mine', membersOnly: true },
];

export default function FeedPage() {
  const { user, profile } = useAuth();
  const { i18n } = useTranslation();
  const [viewingCountry, setViewingCountry] = useState<CountryCode>(
    () => getViewingCountry(profile?.country_code, i18n.resolvedLanguage ?? 'ro'),
  );
  const [showAllCountries, setShowAllCountries] = useState(false);
  const currentLanguage = (i18n.resolvedLanguage ?? 'ro').split('-')[0];
  const languageCountry: Record<string, CountryCode> = {
    ro: 'RO',
    en: 'EN',
    fr: 'FR',
    de: 'DE',
    es: 'ES',
  };
  const languageRegion = languageCountry[currentLanguage] ?? 'RO';
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const feedColumnRef = useRef<HTMLElement>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const marketplaceAccess = useMarketplaceAccess();
  const [posts, setPosts] = useState<FeedPostWithAuthor[]>([]);
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [sellers, setSellers] = useState<Map<string, SellerSummary>>(new Map());
  const [loading, setLoading] = useState(true);
  const [feedShuffleSeed, setFeedShuffleSeed] = useState(() => Math.random());
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [filter, setFilter] = useState<FeedFilter>(() => {
    const requested = new URLSearchParams(window.location.search).get('filter');
    return FILTERS.some((option) => option.value === requested)
      ? (requested as FeedFilter)
      : 'all';
  });
  const publishCategory =
    filter === 'company' || filter === 'job' || filter === 'course' || filter === 'completed_work'
      ? filter
      : null;
  const access = usePublishAccess(publishCategory);
  const [creating, setCreating] = useState(false);
  const [creatingMarketListing, setCreatingMarketListing] = useState(false);
  const [discussion, setDiscussion] = useState<{ target: CommentTarget; title: string } | null>(null);
  const [engagement, setEngagement] = useState<Engagement>(EMPTY_ENGAGEMENT);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [postRows, market] = await Promise.all([
        fetchFeedPosts(null),
        fetchMarketProducts(),
      ]);
      const targetLanguage = i18n.resolvedLanguage?.split('-')[0] ?? 'ro';
      const translations = await translateContent([
        ...postRows.flatMap((post) => [
          { key: `post-title-${post.id}`, text: post.title, from: post.source_language ?? 'ro' },
          { key: `post-body-${post.id}`, text: post.body, from: post.source_language ?? 'ro' },
        ]),
        ...market.products.flatMap((product) => [
          { key: `product-title-${product.id}`, text: product.title, from: product.source_language ?? 'ro' },
          { key: `product-description-${product.id}`, text: product.description, from: product.source_language ?? 'ro' },
        ]),
      ], targetLanguage);
      setPosts(postRows.map((post) => ({
        ...post,
        translated_title: translations.get(`post-title-${post.id}`) ?? post.title,
        translated_body: translations.get(`post-body-${post.id}`) ?? post.body,
      })));
      setProducts(market.products.map((product) => ({
        ...product,
        translated_title: translations.get(`product-title-${product.id}`) ?? product.title,
        translated_description: translations.get(`product-description-${product.id}`) ?? product.description,
      })));
      setSellers(market.sellers);
      setFeedShuffleSeed(Math.random());
    } catch {
      setLoadError('Feedul nu a putut fi încărcat. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  }, [i18n.resolvedLanguage]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    setViewingCountry(getViewingCountry(profile?.country_code, i18n.resolvedLanguage ?? 'ro'));
  }, [profile?.country_code, i18n.resolvedLanguage]);

  useEffect(() => {
    const updateCountry = (event: Event) => setViewingCountry((event as CustomEvent<CountryCode>).detail);
    window.addEventListener('bluecard:country-changed', updateCountry);
    return () => window.removeEventListener('bluecard:country-changed', updateCountry);
  }, []);

  const items: FeedItem[] = useMemo(() => {
    const built = buildFeedItems(posts, products, sellers, filter === 'liked' ? 'all' : filter);
    const languageFiltered = showAllCountries
      ? built
      : built.filter((item) => {
          const sourceLanguage = item.kind === 'post'
            ? item.post.source_language
            : item.product.source_language;
          const countryCode = item.kind === 'post'
            ? item.post.country_code
            : item.product.country_code;
          const isGlobal = !countryCode || String(countryCode) === 'GLOBAL' || !sourceLanguage;
          return isGlobal || sourceLanguage === currentLanguage || countryCode === languageRegion;
        });
    const filtered = filter !== 'liked' ? languageFiltered : languageFiltered.filter((item) =>
      item.kind === 'post'
        ? engagement.posts.get(item.post.id)?.liked
        : engagement.products.get(item.product.id)?.liked,
    );
    return filter === 'all' || filter === 'liked'
      ? interleavePromotedFeedItems(filtered, feedShuffleSeed)
      : filtered;
  }, [posts, products, sellers, filter, engagement, feedShuffleSeed, showAllCountries, currentLanguage, languageRegion]);

  const blueCardItems = useMemo(
    () =>
      buildFeedItems(posts, products, sellers, 'all').filter((item) =>
        item.kind === 'post'
          ? item.post.author_blue_card_active
          : item.seller?.blue_card_active === true,
      ),
    [posts, products, sellers],
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    leftColumnRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    feedColumnRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    rightColumnRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    let cancelled = false;
    fetchEngagement(
      posts.map((p) => p.id),
      products.map((p) => p.id),
      [...posts.map((p) => p.author_id), ...products.map((p) => p.seller_id)],
      user?.id ?? null,
    )
      .then((data) => {
        if (!cancelled) setEngagement(data);
      })
      .catch(() => {
        if (!cancelled) setActionError('Aprecierile nu au putut fi încărcate.');
      });
    return () => {
      cancelled = true;
    };
  }, [posts, products, user?.id]);

  const handleToggleLike = (target: LikeTarget) => {
    if (!user) {
      requestAccount('aprecia o postare sau un anunț');
      return;
    }
    const map = target.kind === 'post' ? engagement.posts : engagement.products;
    const wasLiked = map.get(target.id)?.liked ?? false;
    setActionError('');
    setEngagement((prev) => applyLikeChange(prev, target, !wasLiked));
    setLiked(target, !wasLiked, user.id).catch(() => {
      setEngagement((prev) => applyLikeChange(prev, target, wasLiked));
      setActionError('Aprecierea nu a putut fi salvată. Încearcă din nou.');
    });
  };

  const handleDelete = async (post: FeedPostWithAuthor) => {
    setActionError('');
    try {
      await deleteFeedPost(post);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch {
      setActionError('Postarea nu a putut fi ștearsă. Încearcă din nou.');
    }
  };

  const handleOpenComments = (target: CommentTarget, title: string) => {
    setDiscussion({ target, title });
  };

  const publishControl = (() => {
    if (filter === 'market') {
      if (marketplaceAccess.status === 'allowed') {
        return (
          <button
            type="button"
            onClick={() => setCreatingMarketListing(true)}
            className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-gold-500/20 transition-all hover:-translate-y-0.5 hover:bg-gold-400"
          >
            <MessageSquarePlus className="h-4 w-4" />
            Publică un anunț Marketplace
          </button>
        );
      }
      if (marketplaceAccess.status === 'checking') {
        return <Loader2 className="h-5 w-5 animate-spin text-slate-400" />;
      }
      if (marketplaceAccess.status === 'error') {
        return (
          <p className="inline-flex max-w-xs items-center gap-2 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Nu am putut verifica permisiunea de publicare în Marketplace.
          </p>
        );
      }
      if (marketplaceAccess.status === 'denied') {
        return (
          <p className="max-w-xs text-right text-sm leading-relaxed text-slate-600">
            Pentru publicarea în Marketplace ai nevoie de un abonament Marketplace activ; Blue Card poate fi asociat oricărui tip de cont.
          </p>
        );
      }
        return (
        <button
          type="button"
          onClick={() => requestAccount('publica un anunț în Marketplace')}
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-brand-800 hover:shadow-lg"
        >
          <LogIn className="h-4 w-4" />
          Conectează-te pentru a publica un anunț
        </button>
      );
    }

    if (access === 'allowed') {
      return (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-gold-500/20 transition-all hover:-translate-y-0.5 hover:bg-gold-400"
        >
          <MessageSquarePlus className="h-4 w-4" />
          {filter === 'company' ? 'Publică o prezentare de firmă'
            : filter === 'job' ? 'Publică un loc de muncă'
              : filter === 'course' ? 'Publică un curs'
                : filter === 'completed_work' ? 'Postează o lucrare efectuată'
                  : 'Creează o postare'}
        </button>
      );
    }
    if (access === 'checking') return <Loader2 className="h-5 w-5 animate-spin text-slate-400" />;
    if (access === 'denied') {
      return (
        <p className="max-w-xs text-right text-sm leading-relaxed text-slate-600">
          Publicarea postărilor este disponibilă membrilor Blue Card.
        </p>
      );
    }
    if (access === 'error') {
      return (
        <p className="inline-flex max-w-xs items-center gap-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          Nu am putut verifica permisiunea de publicare.
        </p>
      );
    }
    return (
      <button
        type="button"
        onClick={() => requestAccount('publica în comunitate')}
        className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-brand-800 hover:shadow-lg"
      >
        <LogIn className="h-4 w-4" />
        Conectează-te cu un cont de membru pentru a publica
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

      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:h-[calc(100dvh-4.0625rem)] lg:overflow-hidden lg:px-8 lg:py-4">
        <div className="grid items-start gap-5 lg:h-full lg:min-h-0 lg:grid-cols-12 lg:grid-rows-1 lg:gap-6">
          <div ref={leftColumnRef} className="lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:pr-1">
            <FeedNavigationSidebar />
          </div>

          <section
            aria-label="Fluxul comunității"
            ref={feedColumnRef}
            className="min-w-0 lg:col-span-6 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:pr-1"
          >
            <div className="rounded-lg bg-fb-card p-4 shadow-sm sm:p-4">
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-fb-text-sec">
                <Newspaper className="h-4 w-4" />
                Comunitate Blue Card
              </p>
              <h1 className="mt-2 text-[20px] font-bold leading-tight text-fb-text-main sm:text-2xl">Fluxul comunității</h1>
              <p className="mt-2 text-[15px] leading-normal text-fb-text-sec">
                Postări, lucrări și anunțuri din comunitate, într-un flux vertical optimizat pentru derulare.
              </p>
              <div className="mt-4">{publishControl}</div>
            </div>

            <div role="group" aria-label="Filtrează feedul" className="mt-3 flex flex-wrap gap-2 rounded-lg bg-fb-card p-2 shadow-sm">
              {FILTERS.filter((option) => !option.membersOnly || user).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  aria-pressed={filter === option.value}
                  className={`rounded-md px-3.5 py-2 text-[15px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-fb-blue ${
                    filter === option.value
                      ? 'bg-fb-blue text-white'
                      : 'bg-fb-button-secondary text-fb-text-main hover:bg-[#D8DADF]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowAllCountries((value) => !value)}
                aria-pressed={showAllCountries}
                className={`rounded-md px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                  showAllCountries
                    ? 'bg-fb-blue text-white'
                    : 'bg-fb-button-secondary text-fb-text-main hover:bg-[#D8DADF]'
                }`}
              >
                {showAllCountries
                  ? 'Toate țările sunt vizibile'
                  : `Vreau să văd tot · ${countries[viewingCountry].name}`}
              </button>
            </div>

            {actionError && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="mt-4 space-y-4">
              {loading && (
                <div className="flex items-center justify-center gap-3 rounded-lg bg-fb-card p-10 text-[15px] text-fb-text-sec shadow-sm">
                  <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
                  Se încarcă feedul...
                </div>
              )}

              {!loading && loadError && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                  <span>{loadError}</span>
                </div>
              )}

              {!loading && !loadError && items.length === 0 && (
                <div className="rounded-lg bg-fb-card p-8 text-center shadow-sm">
                  <p className="text-[15px] text-fb-text-sec">
                    {filter === 'liked'
                      ? 'Nu ai apreciat încă nicio postare sau anunț.'
                      : 'Nu există încă postări în această categorie. Publicarea în feed este gratuită pentru conturile active.'}
                  </p>
                </div>
              )}

                {!loading && !loadError && items.map((item) => (
                <FeedCard
                  key={item.key}
                  item={item}
                  currentUserId={user?.id ?? null}
                  engagement={engagement}
                  onDelete={handleDelete}
                  onToggleLike={handleToggleLike}
                  onOpenComments={handleOpenComments}
                />
              ))}
            </div>

            <DemoFeedPosts />
          </section>

          <div ref={rightColumnRef} className="lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:pr-1">
            <BlueCardHighlightsSidebar items={blueCardItems} />
          </div>
        </div>
      </main>

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Înapoi sus"
        title="Înapoi sus"
        className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-fb-blue text-white shadow-lg transition hover:bg-[#166FE5] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 sm:bottom-6 sm:right-6"
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>

      {discussion && (
        <CommentsModal
          target={discussion.target}
          title={discussion.title}
          currentUserId={user?.id ?? null}
          onClose={() => setDiscussion(null)}
        />
      )}

      {creating && (
        <CreatePostModal
          key={filter}
          initialCategory={
            filter === 'company' || filter === 'job' || filter === 'course' || filter === 'completed_work'
              ? filter
              : null
          }
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            void loadFeed();
          }}
        />
      )}
      {creatingMarketListing && (
        <CreateProductModal
          listingType={marketplaceAccess.accountCategory === 'company' ? 'company_showcase' : 'individual_sale'}
          isFreeListing={!marketplaceAccess.marketplaceAccess}
          onClose={() => setCreatingMarketListing(false)}
          onCreated={() => {
            setCreatingMarketListing(false);
            void loadFeed();
            marketplaceAccess.refresh();
          }}
        />
      )}
    </div>
  );
}
