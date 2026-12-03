
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  GraduationCap,
  Hammer,
  Store,
  LogIn,
  MessageSquarePlus,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/lib/use-auth';
import { fetchFeedPosts, fetchMarketProducts } from '@/lib/feed';
import { FEED_CATEGORY_LABELS, type FeedCategory, type FeedPostWithAuthor } from '@/types/feed';
import { formatPrice, PRODUCT_CATEGORY_LABELS, type MarketplaceProduct, type SellerSummary } from '@/types/marketplace';

interface SpotlightData {
  market: { product: MarketplaceProduct; seller: SellerSummary | undefined } | null;
  posts: Record<FeedCategory, FeedPostWithAuthor | null>;
}

const EMPTY_DATA: SpotlightData = {
  market: null,
  posts: { community: null, company: null, job: null, course: null, completed_work: null },
};

const dateFormatter = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' });
const timesFont = { fontFamily: '"Times New Roman", Times, serif' };

export default function CommunitySpotlight() {
  const { user } = useAuth();
  const [data, setData] = useState<SpotlightData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [market, company, job, course, completedWork] = await Promise.all([
          fetchMarketProducts(1),
          fetchFeedPosts('company', 1),
          fetchFeedPosts('job', 1),
          fetchFeedPosts('course', 1),
          fetchFeedPosts('completed_work', 1),
        ]);
        if (cancelled) return;
        const product = market.products[0];
        setData({
          market: product ? { product, seller: market.sellers.get(product.seller_id) } : null,
          posts: {
            community: null,
            company: company[0] ?? null,
            job: job[0] ?? null,
            course: course[0] ?? null,
            completed_work: completedWork[0] ?? null,
          },
        });
        setLoadError(false);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  return (
    <section id="comunitate" className="scroll-mt-20 bg-[#F0F2F5] py-20 border-t border-gray-200">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        {/* Header stil Facebook News Feed */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div style={timesFont}>
            <p className="flex items-center gap-2 text-[#1877F2] font-bold text-sm uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4" />
              Comunitatea Blue Card
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl font-light text-[#050505] leading-tight">
              Noutăți și Oportunități
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={user ? '/feed' : '/cont?mode=signin&redirect=/feed'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1877F2] hover:bg-[#166fe5] px-6 py-2.5 text-sm font-light text-white shadow-sm transition-all"
              style={timesFont}
            >
              {user ? <MessageSquarePlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              {user ? 'Publică în Feed' : 'Conectează-te'}
            </a>
            <a
              href="/feed"
              className="inline-flex items-center gap-1.5 text-sm font-light text-[#65676B] hover:underline"
              style={timesFont}
            >
              Vezi tot feed-ul
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        {loadError && (
          <div className="mb-8 rounded-lg bg-white p-4 text-sm text-red-500 shadow-sm border-l-4 border-red-500">
            Eroare la încărcarea datelor din comunitate.
          </div>
        )}

        {/* Grid de Carduri Sociale */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">

          {/* Card Marketplace */}
          <SpotlightBox
            loading={loading}
            icon={<Store className="h-4 w-4 text-orange-500" />}
            label="Marketplace"
            href="/marketplace"
            isEmpty={!data.market}
          >
            {data.market && (
              <div style={timesFont}>
                <h3 className="font-bold text-[#050505] line-clamp-1">{data.market.product.title}</h3>
                <p className="mt-1 text-xl font-light text-[#1877F2]">{formatPrice(data.market.product.price)}</p>
                <p className="mt-2 text-xs text-[#65676B] italic">
                  {data.market.product.city ? `${data.market.product.city} · ` : ''}
                  {data.market.product.category && data.market.product.category in PRODUCT_CATEGORY_LABELS
                    ? PRODUCT_CATEGORY_LABELS[data.market.product.category]
                    : 'Diverse'}
                </p>
              </div>
            )}
          </SpotlightBox>

          {/* Carduri Feed Categorii */}
          {(['company', 'job', 'course', 'completed_work'] as const).map((category) => {
            const post = data.posts[category];
            const icons = {
              company: <Building2 className="h-4 w-4 text-blue-500" />,
              job: <Briefcase className="h-4 w-4 text-emerald-500" />,
              course: <GraduationCap className="h-4 w-4 text-purple-500" />,
              completed_work: <Hammer className="h-4 w-4 text-amber-500" />
            };

            return (
              <SpotlightBox
                key={category}
                loading={loading}
                icon={icons[category]}
                label={FEED_CATEGORY_LABELS[category]}
                href="/feed"
                isEmpty={!post}
              >
                {post && (
                  <div style={timesFont}>
                    <h3 className="font-bold text-[#050505] line-clamp-1">{post.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm font-light text-[#65676B] leading-snug">
                      {post.body}
                    </p>
                    <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between text-[10px] text-gray-400 italic">
                      <span>{post.author_name}</span>
                      <span>{dateFormatter.format(new Date(post.created_at))}</span>
                    </div>
                  </div>
                )}
              </SpotlightBox>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface SpotlightBoxProps {
  loading: boolean;
  icon: React.ReactNode;
  label: string;
  href: string;
  isEmpty: boolean;
  children: React.ReactNode;
}

function SpotlightBox({ loading, icon, label, href, isEmpty, children }: SpotlightBoxProps) {
  return (
    <motion.a
      whileHover={{ y: -4 }}
      href={href}
      className="group flex min-h-[240px] flex-col rounded-xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.1)] border border-gray-200 transition-all hover:shadow-md"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-600 uppercase tracking-tighter">
          {icon}
          {label}
        </span>
        {/* Indicator "Live" stil Facebook */}
        {!isEmpty && !loading && (
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        )}
      </div>

      <div className="flex-1">
        {loading ? (
          <div className="space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-full animate-pulse rounded bg-gray-50" />
          </div>
        ) : isEmpty ? (
          <p className="text-sm text-gray-400 italic" style={timesFont}>Momentan nu sunt noutăți aici.</p>
        ) : (
          children
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-50 pt-3">
        <span className="text-xs font-bold text-[#1877F2] group-hover:underline" style={timesFont}>
          Vezi detalii
        </span>
        <ArrowRight className="h-3 w-3 text-[#1877F2] transition-transform group-hover:translate-x-1" />
      </div>
    </motion.a>
  );
}